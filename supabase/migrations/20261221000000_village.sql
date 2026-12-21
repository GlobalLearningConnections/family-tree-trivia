-- Family Christmas Village: one row per game.
-- doc  = setup (game, players, links, subs, teams, deck)
-- live = game-night state (step, answers, votes, bets, ...)
-- No table access for anyone: every read and write goes through the functions below,
-- which check the host key or the player's invite token and hide private details.

create table public.ftt_games (
  code text primary key check (code ~ '^[A-Z0-9]{5}$'),
  host_key text not null check (length(host_key) >= 16),
  doc jsonb not null,
  live jsonb,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ftt_games enable row level security;
revoke all on public.ftt_games from anon, authenticated;

create index ftt_games_players_idx on public.ftt_games using gin ((doc -> 'players') jsonb_path_ops);

create function public.ftt_now_ms() returns bigint language sql stable set search_path = ''
as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;

create function public.ftt_uid(n int default 8) returns text language sql volatile set search_path = ''
as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random() * 31)::int, 1), '')
  from generate_series(1, n)
$$;

-- What anyone with the game code may see: no contact details, no invite tokens,
-- no host key, no sent-in facts, and no answers until they're revealed.
create function public.ftt_public_doc(d jsonb, l jsonb) returns jsonb language sql stable set search_path = ''
as $$
  select d - 'subs'
    || jsonb_build_object('game', (d -> 'game') - 'hostKey')
    || jsonb_build_object('players', coalesce((
         select jsonb_agg((p - 'token' - 'phone' - 'email')
           || jsonb_build_object('profile', coalesce(p -> 'profile', '{}') - 'photo' - 'babyPhoto'))
         from jsonb_array_elements(coalesce(d -> 'players', '[]')) p), '[]'))
    || case when d ? 'deck' then jsonb_build_object('deck', coalesce((
         select jsonb_agg(case when coalesce((l -> 'revealed' ->> (q ->> 'id'))::boolean, false) then q else q - 'answer' end)
         from jsonb_array_elements(d -> 'deck') q), '[]')) else '{}' end
$$;

create function public.ftt_create(p_code text, p_key text, p_doc jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.ftt_games (code, host_key, doc) values (p_code, p_key, p_doc - 'live');
  return true;
exception when unique_violation then
  return false;
end $$;

create function public.ftt_load(p_code text, p_key text default null) returns jsonb
language plpgsql security definer stable set search_path = ''
as $$
declare g public.ftt_games;
begin
  select * into g from public.ftt_games where code = upper(p_code);
  if not found then return null; end if;
  return jsonb_build_object(
    'doc', case when p_key is not null and p_key = g.host_key then g.doc else public.ftt_public_doc(g.doc, g.live) end,
    'live', g.live, 'version', g.version, 'host', p_key is not null and p_key = g.host_key,
    'now', public.ftt_now_ms());
end $$;

-- Host saves the whole setup. Fails (returns null) if someone else saved first.
create function public.ftt_save(p_code text, p_key text, p_doc jsonb, p_version int) returns int
language plpgsql security definer set search_path = ''
as $$
declare v int;
begin
  update public.ftt_games set doc = p_doc - 'live', version = version + 1, updated_at = now()
   where code = p_code and host_key = p_key and version = p_version
   returning version into v;
  return v;
end $$;

create function public.ftt_live_set(p_code text, p_key text, p_patch jsonb, p_reset boolean default false) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.ftt_games
     set live = case when p_reset then p_patch else coalesce(live, '{}') || p_patch end, updated_at = now()
   where code = p_code and host_key = p_key;
  return found;
end $$;

create function public.ftt_adjust(p_code text, p_key text, p_entry jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.ftt_games
     set live = jsonb_set(live, '{adjust}', coalesce(live -> 'adjust', '[]') || jsonb_build_array(p_entry || jsonb_build_object('at', public.ftt_now_ms()))),
         updated_at = now()
   where code = p_code and host_key = p_key and live is not null;
  return found;
end $$;

-- Phones: a team's answer, only for the question on screen, only while time is left,
-- and never after it's locked in.
create function public.ftt_answer(p_code text, p_qid text, p_team text, p_value jsonb, p_extra jsonb default '{}') returns boolean
language plpgsql security definer set search_path = ''
as $$
declare l jsonb; cur jsonb;
begin
  select live into l from public.ftt_games where code = p_code for update;
  if l is null or l ->> 'q' is distinct from p_qid then return false; end if;
  if l ->> 'pausedLeft' is null and (l ->> 'endsAt') is not null and public.ftt_now_ms() > (l ->> 'endsAt')::numeric + 1500 then return false; end if;
  cur := coalesce(l -> 'answers' -> p_qid -> p_team, '{}');
  if coalesce((cur ->> 'locked')::boolean, false) then return false; end if;
  cur := cur || jsonb_build_object('value', p_value, 'at', public.ftt_now_ms()) || (coalesce(p_extra, '{}') - 'at' - 'value');
  update public.ftt_games
     set live = jsonb_set(l, '{answers}', coalesce(l -> 'answers', '{}') || jsonb_build_object(p_qid, coalesce(l -> 'answers' -> p_qid, '{}') || jsonb_build_object(p_team, cur))),
         updated_at = now()
   where code = p_code;
  return true;
end $$;

create function public.ftt_vote(p_code text, p_qid text, p_player text, p_option text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare l jsonb;
begin
  select live into l from public.ftt_games where code = p_code for update;
  if l is null or l ->> 'q' is distinct from p_qid then return false; end if;
  if l ->> 'pausedLeft' is null and (l ->> 'endsAt') is not null and public.ftt_now_ms() > (l ->> 'endsAt')::numeric + 1500 then return false; end if;
  update public.ftt_games
     set live = jsonb_set(l, '{votes}', coalesce(l -> 'votes', '{}') || jsonb_build_object(p_qid, coalesce(l -> 'votes' -> p_qid, '{}') || jsonb_build_object(p_player, p_option))),
         updated_at = now()
   where code = p_code;
  return true;
end $$;

create function public.ftt_bet(p_code text, p_team text, p_n int) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.ftt_games
     set live = jsonb_set(live, '{bets}', coalesce(live -> 'bets', '{}') || jsonb_build_object(p_team, greatest(0, least(p_n, 100000)))),
         updated_at = now()
   where code = p_code and live is not null and not coalesce((live ->> 'betsClosed')::boolean, false);
  return found;
end $$;

-- Invite links. The people this token may fill in for: themselves, plus kids of
-- theirs or of their married or engaged partner.
create function public.ftt_allowed(d jsonb, me text) returns text[] language sql stable set search_path = ''
as $$
  with partners as (
    select case when l ->> 'a' = me then l ->> 'b' else l ->> 'a' end id
    from jsonb_array_elements(coalesce(d -> 'links', '[]')) l
    where l ->> 'type' in ('married', 'engaged') and me in (l ->> 'a', l ->> 'b')
  )
  select array_agg(distinct x) from (
    select me x
    union all
    select l ->> 'b' from jsonb_array_elements(coalesce(d -> 'links', '[]')) l
    where l ->> 'type' = 'parent' and (l ->> 'a' = me or l ->> 'a' in (select id from partners))
  ) s
$$;

create function public.ftt_by_token(p_token text) returns jsonb
language plpgsql security definer stable set search_path = ''
as $$
declare g public.ftt_games; me jsonb; ok text[];
begin
  if length(coalesce(p_token, '')) < 10 then return null; end if;
  select * into g from public.ftt_games where doc -> 'players' @> jsonb_build_array(jsonb_build_object('token', p_token));
  if not found then return null; end if;
  select p into me from jsonb_array_elements(g.doc -> 'players') p where p ->> 'token' = p_token;
  ok := public.ftt_allowed(g.doc, me ->> 'id');
  return jsonb_build_object(
    'game', (g.doc -> 'game') - 'hostKey',
    'me', me,
    'players', coalesce((select jsonb_agg(case when p ->> 'id' = any(ok) then p - 'token' else p - 'token' - 'phone' - 'email' end)
                         from jsonb_array_elements(g.doc -> 'players') p), '[]'),
    'links', coalesce(g.doc -> 'links', '[]'),
    'subs', coalesce((select jsonb_agg(s) from jsonb_array_elements(coalesce(g.doc -> 'subs', '[]')) s where s ->> 'about' = any(ok)), '[]'),
    'now', public.ftt_now_ms());
end $$;

create function public.ftt_me_profile(p_token text, p_player text, p_patch jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare g public.ftt_games; me text; clean jsonb;
begin
  select * into g from public.ftt_games where doc -> 'players' @> jsonb_build_array(jsonb_build_object('token', p_token)) for update;
  if not found then return false; end if;
  select p ->> 'id' into me from jsonb_array_elements(g.doc -> 'players') p where p ->> 'token' = p_token;
  if not (p_player = any(public.ftt_allowed(g.doc, me))) then return false; end if;
  clean := jsonb_strip_nulls(jsonb_build_object('name', p_patch -> 'name', 'age', p_patch -> 'age', 'birthday', p_patch -> 'birthday', 'phone', p_patch -> 'phone', 'email', p_patch -> 'email'));
  update public.ftt_games set
    doc = jsonb_set(doc, '{players}', (
      select jsonb_agg(case when p ->> 'id' = p_player
        then p || clean || jsonb_build_object('profile', coalesce(p -> 'profile', '{}') || coalesce(p_patch -> 'profile', '{}'))
        else p end order by n)
      from jsonb_array_elements(doc -> 'players') with ordinality as t(p, n))),
    version = version + 1, updated_at = now()
  where code = g.code;
  return true;
end $$;

create function public.ftt_me_sub(p_token text, p_sub jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare g public.ftt_games; me text; ok text[]; s jsonb; subs jsonb;
begin
  select * into g from public.ftt_games where doc -> 'players' @> jsonb_build_array(jsonb_build_object('token', p_token)) for update;
  if not found then return false; end if;
  select p ->> 'id' into me from jsonb_array_elements(g.doc -> 'players') p where p ->> 'token' = p_token;
  ok := public.ftt_allowed(g.doc, me);
  if not ((p_sub ->> 'about') = any(ok)) then return false; end if;
  subs := coalesce(g.doc -> 'subs', '[]');
  if p_sub ? 'id' then
    if not exists (select 1 from jsonb_array_elements(subs) x where x ->> 'id' = p_sub ->> 'id' and x ->> 'about' = any(ok)) then return false; end if;
    subs := (select jsonb_agg(case when x ->> 'id' = p_sub ->> 'id' then x || (p_sub - 'status' - 'by') else x end order by n)
             from jsonb_array_elements(subs) with ordinality as t(x, n));
  else
    s := jsonb_build_object('id', public.ftt_uid(8), 'at', public.ftt_now_ms(), 'status', 'new', 'by', me)
         || (p_sub - 'id' - 'at' - 'status' - 'by');
    subs := subs || jsonb_build_array(s);
  end if;
  update public.ftt_games set doc = jsonb_set(doc, '{subs}', subs), version = version + 1, updated_at = now() where code = g.code;
  return true;
end $$;

create function public.ftt_me_remove_sub(p_token text, p_id text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare g public.ftt_games; me text; ok text[];
begin
  select * into g from public.ftt_games where doc -> 'players' @> jsonb_build_array(jsonb_build_object('token', p_token)) for update;
  if not found then return false; end if;
  select p ->> 'id' into me from jsonb_array_elements(g.doc -> 'players') p where p ->> 'token' = p_token;
  ok := public.ftt_allowed(g.doc, me);
  update public.ftt_games set
    doc = jsonb_set(doc, '{subs}', coalesce((select jsonb_agg(x order by n) from jsonb_array_elements(coalesce(doc -> 'subs', '[]')) with ordinality as t(x, n)
                                             where not (x ->> 'id' = p_id and x ->> 'about' = any(ok))), '[]')),
    version = version + 1, updated_at = now()
  where code = g.code;
  return true;
end $$;

-- Only the functions the app calls are reachable from the browser.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.ftt_create(text, text, jsonb), public.ftt_load(text, text), public.ftt_save(text, text, jsonb, int),
  public.ftt_live_set(text, text, jsonb, boolean), public.ftt_adjust(text, text, jsonb),
  public.ftt_answer(text, text, text, jsonb, jsonb), public.ftt_vote(text, text, text, text), public.ftt_bet(text, text, int),
  public.ftt_by_token(text), public.ftt_me_profile(text, text, jsonb), public.ftt_me_sub(text, jsonb), public.ftt_me_remove_sub(text, text)
to anon, authenticated;

-- Photos: small JPEGs, public to view, anyone with the app can add (not change or delete).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Add village photos" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] ~ '^[A-Z0-9]{5}$');
