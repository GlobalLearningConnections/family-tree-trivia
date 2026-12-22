-- Grandfather Joe's sound board. The game master's phone asks the TV to play a line.
-- `say` holds only the latest request, apart from `live`, so it works before the game
-- starts and never gets in the way of answers.
alter table public.ftt_games add column if not exists say jsonb;

create or replace function public.ftt_load(p_code text, p_key text default null, p_team text default null) returns jsonb
language plpgsql security definer stable set search_path = ''
as $$
declare g public.ftt_games; h boolean;
begin
  select * into g from public.ftt_games where code = upper(p_code);
  if not found then return null; end if;
  h := p_key is not null and p_key = g.host_key;
  return jsonb_build_object(
    'doc', case when h then g.doc else public.ftt_public_doc(g.doc, g.live) end,
    'live', case when h then g.live else public.ftt_public_live(g.live, p_team) end,
    'say', g.say,
    'version', g.version, 'host', h, 'now', public.ftt_now_ms());
end $$;

create or replace function public.ftt_say(p_code text, p_key text, p_say jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if p_say is null or length(p_say::text) > 4000 then return false; end if;
  update public.ftt_games set say = p_say || jsonb_build_object('at', public.ftt_now_ms())
   where code = p_code and host_key = p_key;
  return found;
end $$;
revoke execute on function public.ftt_say(text, text, jsonb) from public;
grant execute on function public.ftt_say(text, text, jsonb) to anon, authenticated;

-- Live speech costs credits, so only villages listed here can use it, each up to its
-- own limit. Anyone can make a village on the site; a new one has no allowance.
create table public.ftt_joe_budget (
  code text primary key references public.ftt_games (code) on delete cascade,
  credit_limit integer not null check (credit_limit >= 0),
  used integer not null default 0
);
-- Lines Joe has already recorded for a village, so a repeat costs nothing.
create table public.ftt_joe_clips (
  code text not null references public.ftt_games (code) on delete cascade,
  hash text not null,
  path text not null,
  credits integer not null,
  created_at timestamptz not null default now(),
  primary key (code, hash)
);
alter table public.ftt_joe_budget enable row level security;
alter table public.ftt_joe_clips enable row level security;
revoke all on public.ftt_joe_budget, public.ftt_joe_clips from anon, authenticated;

-- Called only by the "joe" server function. Checks the game master's key, then hands
-- back a saved clip or sets credits aside for a new one.
create function public.ftt_joe_start(p_code text, p_key text, p_hash text, p_est int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare b public.ftt_joe_budget; c text;
begin
  if not exists (select 1 from public.ftt_games where code = p_code and host_key = p_key) then
    return jsonb_build_object('error', 'not_host');
  end if;
  select * into b from public.ftt_joe_budget where code = p_code for update;
  if not found then return jsonb_build_object('error', 'not_allowed'); end if;
  if p_hash is null then return jsonb_build_object('used', b.used, 'limit', b.credit_limit); end if;
  select path into c from public.ftt_joe_clips where code = p_code and hash = p_hash;
  if c is not null then return jsonb_build_object('path', c, 'used', b.used, 'limit', b.credit_limit); end if;
  if p_est < 1 or b.used + p_est > b.credit_limit then
    return jsonb_build_object('error', 'limit', 'used', b.used, 'limit', b.credit_limit);
  end if;
  update public.ftt_joe_budget set used = used + p_est where code = p_code;
  return jsonb_build_object('used', b.used + p_est, 'limit', b.credit_limit);
end $$;

-- Swap the credits set aside for the real cost. No path means it failed: give them back.
create function public.ftt_joe_finish(p_code text, p_hash text, p_est int, p_credits int, p_path text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.ftt_joe_budget set used = greatest(0, used - p_est + p_credits) where code = p_code;
  if p_path is not null then
    insert into public.ftt_joe_clips (code, hash, path, credits) values (p_code, p_hash, p_path, p_credits)
    on conflict (code, hash) do nothing;
  end if;
end $$;
revoke execute on function public.ftt_joe_start(text, text, text, int), public.ftt_joe_finish(text, text, int, int, text) from public, anon, authenticated;
grant execute on function public.ftt_joe_start(text, text, text, int), public.ftt_joe_finish(text, text, int, int, text) to service_role;

-- Private: these clips can say family names. The TV gets a link that expires.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('joe', 'joe', false, 5242880, array['audio/mpeg'])
on conflict (id) do nothing;
