-- Family members with a login of their own: find the family by last name or game code,
-- type the family password a game master chose, pick your name, fill in your profile.
-- Invite links are untouched. The functions here look up the person's invite token inside
-- the database and use the same functions as invite links; the token never leaves it, so
-- undoing a wrong pick works at once and nobody's invite link has to change.

-- A family can be found only once it has a password. Only a hash is kept.
create table public.ftt_family_pass (
  code text primary key references public.ftt_games (code) on delete cascade,
  hash text not null,
  set_at timestamptz not null default now()
);
create table public.ftt_members (
  user_id uuid not null references auth.users (id) on delete cascade,
  code text not null references public.ftt_games (code) on delete cascade,
  player_id text,
  joined_at timestamptz not null default now(),
  primary key (user_id, code),
  unique (code, player_id)
);
-- Wrong guesses at a family password.
create table public.ftt_family_tries (
  user_id uuid not null references auth.users (id) on delete cascade,
  code text not null references public.ftt_games (code) on delete cascade,
  at timestamptz not null default now()
);
create index ftt_family_tries_idx on public.ftt_family_tries (code, at);
create index ftt_family_tries_user_idx on public.ftt_family_tries (user_id);
alter table public.ftt_family_pass enable row level security;
alter table public.ftt_members enable row level security;
alter table public.ftt_family_tries enable row level security;
revoke all on public.ftt_family_pass, public.ftt_members, public.ftt_family_tries from anon, authenticated;

-- Phones like to add capitals and spaces, so those don't count.
create function public.ftt_pass_tidy(p text) returns text language sql immutable set search_path = ''
as $$ select lower(regexp_replace(coalesce(p, ''), '\s+', '', 'g')) $$;
-- Stands for a family in search results. The game code opens the list of names on the
-- play page, so it isn't given out before the password.
create function public.ftt_family_ref(p_code text, p_key text) returns text language sql immutable set search_path = ''
as $$ select left(encode(sha256(convert_to(p_code || ':' || p_key, 'UTF8')), 'hex'), 24) $$;

-- `who` is a name people chose for themselves: something to show, never to trust.
-- Game masters (host key) -----------------------------------------------------------
create function public.ftt_family_set(p_code text, p_key text, p_pass text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.ftt_games where code = p_code and host_key = p_key) then return false; end if;
  if length(public.ftt_pass_tidy(p_pass)) not between 6 and 60 then return false; end if;
  insert into public.ftt_family_pass (code, hash) values (p_code, extensions.crypt(public.ftt_pass_tidy(p_pass), extensions.gen_salt('bf', 8)))
  on conflict (code) do update set hash = excluded.hash, set_at = now();
  delete from public.ftt_family_tries where code = p_code;
  return true;
end $$;

create function public.ftt_family_admin(p_code text, p_key text) returns jsonb
language sql security definer stable set search_path = ''
as $$
  select jsonb_build_object(
    'set', exists (select 1 from public.ftt_family_pass f where f.code = g.code),
    'members', coalesce((select jsonb_agg(jsonb_build_object('user', m.user_id, 'who', coalesce(nullif(u.raw_user_meta_data ->> 'name', ''), u.email), 'player', m.player_id) order by m.joined_at)
                         from public.ftt_members m join auth.users u on u.id = m.user_id where m.code = g.code), '[]'))
  from public.ftt_games g where g.code = p_code and g.host_key = p_key
$$;

create function public.ftt_family_free(p_code text, p_key text, p_user uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.ftt_games where code = p_code and host_key = p_key) then return false; end if;
  delete from public.ftt_members where code = p_code and user_id = p_user;
  return found;
end $$;

-- Family members (logged in) --------------------------------------------------------
-- By the whole last name or the game code. Gives the family's name and nothing else.
create function public.ftt_family_find(p_text text) returns jsonb
language sql security definer stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('ref', public.ftt_family_ref(x.code, x.host_key), 'family', x.family)), '[]')
  from (
    select g.code, g.host_key, g.doc -> 'game' ->> 'family' as family
    from public.ftt_family_pass f join public.ftt_games g on g.code = f.code
    where auth.uid() is not null and length(trim(p_text)) >= 2
      and (g.code = upper(trim(p_text)) or lower(trim(g.doc -> 'game' ->> 'family')) = lower(trim(p_text)))
    order by f.set_at desc limit 10) x
$$;

-- The password opens the list of names. Six wrong guesses each, and sixty for the whole
-- family, then wait.
create function public.ftt_family_join(p_ref text, p_pass text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare c text; h text;
begin
  if auth.uid() is null then return jsonb_build_object('error', 'login'); end if;
  select g.code, f.hash into c, h from public.ftt_family_pass f join public.ftt_games g on g.code = f.code
   where public.ftt_family_ref(g.code, g.host_key) = p_ref for update of f;
  if c is null then return jsonb_build_object('error', 'gone'); end if;
  if (select count(*) from public.ftt_family_tries where code = c and user_id = auth.uid() and at > now() - interval '15 minutes') >= 6
     or (select count(*) from public.ftt_family_tries where code = c and at > now() - interval '15 minutes') >= 60 then
    return jsonb_build_object('error', 'wait');
  end if;
  if extensions.crypt(public.ftt_pass_tidy(p_pass), h) <> h then
    insert into public.ftt_family_tries (user_id, code) values (auth.uid(), c);
    return jsonb_build_object('error', 'wrong');
  end if;
  insert into public.ftt_members (user_id, code) values (auth.uid(), c) on conflict do nothing;
  return jsonb_build_object('code', c);
end $$;

create function public.ftt_my_families() returns jsonb
language sql security definer stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', g.code, 'family', g.doc -> 'game' ->> 'family',
      'player', p.p ->> 'id', 'name', p.p ->> 'name') order by m.joined_at), '[]')
  from public.ftt_members m join public.ftt_games g on g.code = m.code
  left join lateral (select p from jsonb_array_elements(g.doc -> 'players') p where p ->> 'id' = m.player_id limit 1) p on true
  where m.user_id = (select auth.uid())
$$;

create function public.ftt_family_people(p_code text) returns jsonb
language sql security definer stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p ->> 'id', 'name', p ->> 'name',
      'taken', exists (select 1 from public.ftt_members t where t.code = g.code and t.player_id = p ->> 'id' and t.user_id <> m.user_id))
      order by lower(p ->> 'name')), '[]')
  from public.ftt_members m join public.ftt_games g on g.code = m.code, jsonb_array_elements(g.doc -> 'players') p
  where m.user_id = (select auth.uid()) and m.code = p_code
    and trim(coalesce(p ->> 'name', '')) <> '' and not coalesce((p ->> 'memorial')::boolean, false)
$$;

-- One name each. A pick can't be swapped for another without a game master, so nobody can
-- go from name to name reading what each person sent in.
create function public.ftt_family_pick(p_code text, p_player text) returns text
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
  update public.ftt_members set player_id = p_player where user_id = auth.uid() and code = p_code;
  return 'ok';
exception when unique_violation then
  return 'taken';
end $$;

-- The same page an invite link opens, for the name this login picked.
create function public.ftt_my_token(p_code text) returns text
language sql security definer stable set search_path = ''
as $$
  select p ->> 'token' from public.ftt_members m join public.ftt_games g on g.code = m.code, jsonb_array_elements(g.doc -> 'players') p
  where m.user_id = (select auth.uid()) and m.code = p_code and p ->> 'id' = m.player_id
    and not coalesce((p ->> 'memorial')::boolean, false)
$$;
create function public.ftt_my_page(p_code text) returns jsonb
language sql security definer stable set search_path = ''
as $$ select r || jsonb_build_object('me', (r -> 'me') - 'token') from public.ftt_by_token(public.ftt_my_token(p_code)) r where r is not null $$;
create function public.ftt_my_profile(p_code text, p_player text, p_patch jsonb) returns boolean
language sql security definer set search_path = ''
as $$ select public.ftt_me_profile(public.ftt_my_token(p_code), p_player, p_patch) $$;
create function public.ftt_my_sub(p_code text, p_sub jsonb) returns boolean
language sql security definer set search_path = ''
as $$ select public.ftt_me_sub(public.ftt_my_token(p_code), p_sub) $$;
create function public.ftt_my_remove_sub(p_code text, p_id text) returns boolean
language sql security definer set search_path = ''
as $$ select public.ftt_me_remove_sub(public.ftt_my_token(p_code), p_id) $$;

revoke execute on function public.ftt_pass_tidy(text), public.ftt_family_ref(text, text), public.ftt_my_token(text),
  public.ftt_family_set(text, text, text), public.ftt_family_admin(text, text), public.ftt_family_free(text, text, uuid),
  public.ftt_family_find(text), public.ftt_family_join(text, text), public.ftt_my_families(), public.ftt_family_people(text), public.ftt_family_pick(text, text),
  public.ftt_my_page(text), public.ftt_my_profile(text, text, jsonb), public.ftt_my_sub(text, jsonb), public.ftt_my_remove_sub(text, text)
  from public, anon, authenticated;
grant execute on function public.ftt_family_set(text, text, text), public.ftt_family_admin(text, text), public.ftt_family_free(text, text, uuid) to anon, authenticated;
grant execute on function public.ftt_family_find(text), public.ftt_family_join(text, text), public.ftt_my_families(), public.ftt_family_people(text), public.ftt_family_pick(text, text),
  public.ftt_my_page(text), public.ftt_my_profile(text, text, jsonb), public.ftt_my_sub(text, jsonb), public.ftt_my_remove_sub(text, text) to authenticated;
