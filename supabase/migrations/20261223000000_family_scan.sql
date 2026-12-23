-- The family QR code: scan it, type the family password, tap your name. No login needed.
-- Each pick makes a long random key that stays on that phone. As with logins, the person's
-- invite token never leaves the database, so a game master can undo a wrong pick at once.

-- One row for each name picked by QR code. An empty key means a game master undid the
-- pick, so the next phone may have the name, even if there are answers already.
create table public.ftt_scans (
  code text not null references public.ftt_games (code) on delete cascade,
  player_id text not null,
  key text unique,
  picked_at timestamptz not null default now(),
  primary key (code, player_id)
);
create table public.ftt_scan_tries (
  code text not null references public.ftt_games (code) on delete cascade,
  at timestamptz not null default now()
);
create index ftt_scan_tries_idx on public.ftt_scan_tries (code, at);
alter table public.ftt_scans enable row level security;
alter table public.ftt_scan_tries enable row level security;
revoke all on public.ftt_scans, public.ftt_scan_tries from anon, authenticated;

-- Whose name can still be tapped: not picked by another phone or login, and not somebody
-- who already sent answers from their own invite link.
create function public.ftt_scan_taken(d jsonb, p_code text, p_player text, p_keys text[]) returns boolean
language sql stable set search_path = ''
as $$
  select exists (select 1 from public.ftt_members m where m.code = p_code and m.player_id = p_player)
    or exists (select 1 from public.ftt_scans s where s.code = p_code and s.player_id = p_player and s.key is not null and not s.key = any(coalesce(p_keys, '{}')))
    or (not exists (select 1 from public.ftt_scans s where s.code = p_code and s.player_id = p_player)
        and exists (select 1 from jsonb_array_elements(coalesce(d -> 'subs', '[]')) x where x ->> 'by' = p_player))
$$;

-- Checks the password for the family this QR code belongs to: { code } or { error }.
-- Sixty wrong guesses for the whole family, then a wait.
create function public.ftt_scan_check(p_ref text, p_pass text) returns jsonb
language plpgsql set search_path = ''
as $$
declare c text; h text;
begin
  select g.code, f.hash into c, h from public.ftt_family_pass f join public.ftt_games g on g.code = f.code
   where public.ftt_family_ref(g.code, g.host_key) = p_ref for update of f;
  if c is null then return jsonb_build_object('error', 'gone'); end if;
  if (select count(*) from public.ftt_scan_tries where code = c and at > now() - interval '15 minutes') >= 60 then
    return jsonb_build_object('error', 'wait');
  end if;
  if extensions.crypt(public.ftt_pass_tidy(p_pass), h) <> h then
    delete from public.ftt_scan_tries where code = c and at < now() - interval '1 day';
    insert into public.ftt_scan_tries (code) values (c);
    return jsonb_build_object('error', 'wrong');
  end if;
  return jsonb_build_object('code', c);
end $$;

-- Before the password: the family's name and nothing else.
create function public.ftt_scan_hello(p_ref text) returns text
language sql security definer stable set search_path = ''
as $$
  select g.doc -> 'game' ->> 'family' from public.ftt_family_pass f join public.ftt_games g on g.code = f.code
  where public.ftt_family_ref(g.code, g.host_key) = p_ref
$$;

-- After it: everyone's names, never their answers. p_keys are the picks this phone has.
create function public.ftt_scan_open(p_ref text, p_pass text, p_keys text[] default '{}') returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare r jsonb; d jsonb;
begin
  r := public.ftt_scan_check(p_ref, p_pass);
  if r ? 'error' then return r; end if;
  select doc into d from public.ftt_games where code = r ->> 'code';
  return jsonb_build_object('people', coalesce((
    select jsonb_agg(jsonb_build_object('id', p ->> 'id', 'name', p ->> 'name',
        'taken', public.ftt_scan_taken(d, r ->> 'code', p ->> 'id', p_keys)) order by lower(p ->> 'name'))
    from jsonb_array_elements(d -> 'players') p
    where trim(coalesce(p ->> 'name', '')) <> '' and not coalesce((p ->> 'memorial')::boolean, false)), '[]'));
end $$;

create function public.ftt_scan_pick(p_ref text, p_pass text, p_player text, p_keys text[] default '{}') returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare r jsonb; d jsonb; c text; k text;
begin
  r := public.ftt_scan_check(p_ref, p_pass);
  if r ? 'error' then return r; end if;
  c := r ->> 'code';
  select doc into d from public.ftt_games where code = c;
  if not exists (select 1 from jsonb_array_elements(d -> 'players') p where p ->> 'id' = p_player and not coalesce((p ->> 'memorial')::boolean, false)) then
    return jsonb_build_object('error', 'gone');
  end if;
  if public.ftt_scan_taken(d, c, p_player, p_keys) then return jsonb_build_object('error', 'taken'); end if;
  -- This phone picked the name before: the same page again.
  select key into k from public.ftt_scans where code = c and player_id = p_player and key = any(coalesce(p_keys, '{}'));
  if k is null then
    insert into public.ftt_scans (code, player_id, key) values (c, p_player, encode(extensions.gen_random_bytes(18), 'hex'))
    on conflict (code, player_id) do update set key = excluded.key, picked_at = now() where public.ftt_scans.key is null
    returning key into k;
  end if;
  if k is null then return jsonb_build_object('error', 'taken'); end if;
  return jsonb_build_object('key', k, 'code', c);
end $$;

-- The same page an invite link opens, for the name this phone picked.
create function public.ftt_scan_token(p_scan text) returns text
language sql security definer stable set search_path = ''
as $$
  select p ->> 'token' from public.ftt_scans s join public.ftt_games g on g.code = s.code, jsonb_array_elements(g.doc -> 'players') p
  where s.key = p_scan and p ->> 'id' = s.player_id and not coalesce((p ->> 'memorial')::boolean, false)
$$;
create function public.ftt_scan_page(p_scan text) returns jsonb
language sql security definer stable set search_path = ''
as $$ select r || jsonb_build_object('me', (r -> 'me') - 'token') from public.ftt_by_token(public.ftt_scan_token(p_scan)) r where r is not null $$;
create function public.ftt_scan_profile(p_scan text, p_player text, p_patch jsonb) returns boolean
language sql security definer set search_path = ''
as $$ select public.ftt_me_profile(public.ftt_scan_token(p_scan), p_player, p_patch) $$;
create function public.ftt_scan_sub(p_scan text, p_sub jsonb) returns boolean
language sql security definer set search_path = ''
as $$ select public.ftt_me_sub(public.ftt_scan_token(p_scan), p_sub) $$;
create function public.ftt_scan_remove_sub(p_scan text, p_id text) returns boolean
language sql security definer set search_path = ''
as $$ select public.ftt_me_remove_sub(public.ftt_scan_token(p_scan), p_id) $$;

-- Game masters (host key): undo a pick, and see the code and who used it.
create function public.ftt_scan_free(p_code text, p_key text, p_player text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.ftt_games where code = p_code and host_key = p_key) then return false; end if;
  update public.ftt_scans set key = null where code = p_code and player_id = p_player;
  return found;
end $$;
create or replace function public.ftt_family_admin(p_code text, p_key text) returns jsonb
language sql security definer stable set search_path = ''
as $$
  select jsonb_build_object(
    'set', exists (select 1 from public.ftt_family_pass f where f.code = g.code),
    'ref', public.ftt_family_ref(g.code, g.host_key),
    'scans', coalesce((select jsonb_agg(s.player_id order by s.picked_at) from public.ftt_scans s where s.code = g.code and s.key is not null), '[]'),
    'members', coalesce((select jsonb_agg(jsonb_build_object('user', m.user_id, 'who', coalesce(nullif(u.raw_user_meta_data ->> 'name', ''), u.email), 'player', m.player_id) order by m.joined_at)
                         from public.ftt_members m join auth.users u on u.id = m.user_id where m.code = g.code), '[]'))
  from public.ftt_games g where g.code = p_code and g.host_key = p_key
$$;

-- A login can't pick a name that a phone already has.
create or replace function public.ftt_family_people(p_code text) returns jsonb
language sql security definer stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p ->> 'id', 'name', p ->> 'name',
      'taken', exists (select 1 from public.ftt_members t where t.code = g.code and t.player_id = p ->> 'id' and t.user_id <> m.user_id)
            or exists (select 1 from public.ftt_scans s where s.code = g.code and s.player_id = p ->> 'id' and s.key is not null))
      order by lower(p ->> 'name')), '[]')
  from public.ftt_members m join public.ftt_games g on g.code = m.code, jsonb_array_elements(g.doc -> 'players') p
  where m.user_id = (select auth.uid()) and m.code = p_code
    and trim(coalesce(p ->> 'name', '')) <> '' and not coalesce((p ->> 'memorial')::boolean, false)
$$;
create or replace function public.ftt_family_pick(p_code text, p_player text) returns text
language plpgsql security definer set search_path = ''
as $$
declare cur text; d jsonb;
begin
  select m.player_id, g.doc into cur, d from public.ftt_members m join public.ftt_games g on g.code = m.code
   where m.user_id = auth.uid() and m.code = p_code for update of m;
  if not found then return 'join'; end if;
  if not exists (select 1 from jsonb_array_elements(d -> 'players') p where p ->> 'id' = p_player and not coalesce((p ->> 'memorial')::boolean, false)) then return 'gone'; end if;
  if cur = p_player then return 'ok'; end if;
  if cur is not null and exists (select 1 from jsonb_array_elements(d -> 'players') p where p ->> 'id' = cur) then return 'picked'; end if;
  if exists (select 1 from public.ftt_scans s where s.code = p_code and s.player_id = p_player and s.key is not null) then return 'taken'; end if;
  update public.ftt_members set player_id = p_player where user_id = auth.uid() and code = p_code;
  return 'ok';
exception when unique_violation then
  return 'taken';
end $$;

revoke execute on function public.ftt_scan_taken(jsonb, text, text, text[]), public.ftt_scan_check(text, text), public.ftt_scan_token(text),
  public.ftt_scan_hello(text), public.ftt_scan_open(text, text, text[]), public.ftt_scan_pick(text, text, text, text[]),
  public.ftt_scan_page(text), public.ftt_scan_profile(text, text, jsonb), public.ftt_scan_sub(text, jsonb), public.ftt_scan_remove_sub(text, text),
  public.ftt_scan_free(text, text, text)
  from public, anon, authenticated;
grant execute on function public.ftt_scan_hello(text), public.ftt_scan_open(text, text, text[]), public.ftt_scan_pick(text, text, text, text[]),
  public.ftt_scan_page(text), public.ftt_scan_profile(text, text, jsonb), public.ftt_scan_sub(text, jsonb), public.ftt_scan_remove_sub(text, text),
  public.ftt_scan_free(text, text, text) to anon, authenticated;
