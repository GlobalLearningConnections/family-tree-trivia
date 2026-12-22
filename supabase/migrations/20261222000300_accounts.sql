-- Logins. An account keeps a list of the villages (families or groups) it runs, with the
-- same host key the game master link uses, so any device that logs in can open them.
-- Nothing about playing needs a login: invite links, phones and the TV work as before.
create table public.ftt_owners (
  user_id uuid not null references auth.users (id) on delete cascade,
  code text not null references public.ftt_games (code) on delete cascade,
  added_at timestamptz not null default now(),
  opened_at timestamptz not null default now(),
  primary key (user_id, code)
);
create index ftt_owners_code_idx on public.ftt_owners (code);
alter table public.ftt_owners enable row level security;
revoke all on public.ftt_owners from anon, authenticated;

-- Save a village to the account. Only someone holding its host key can.
create function public.ftt_claim(p_code text, p_key text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then return false; end if;
  if not exists (select 1 from public.ftt_games where code = p_code and host_key = p_key) then return false; end if;
  insert into public.ftt_owners (user_id, code) values (auth.uid(), p_code)
  on conflict (user_id, code) do nothing;
  return true;
end $$;

-- The account's villages, the one opened last first.
create function public.ftt_my_villages() returns jsonb
language sql security definer stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'code', g.code, 'key', g.host_key,
      'family', g.doc -> 'game' ->> 'family', 'date', g.doc -> 'game' ->> 'date',
      'people', jsonb_array_length(coalesce(g.doc -> 'players', '[]'))) order by o.opened_at desc, g.code), '[]')
  from public.ftt_owners o join public.ftt_games g on g.code = o.code
  where o.user_id = (select auth.uid())
$$;

create function public.ftt_opened(p_code text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.ftt_owners set opened_at = clock_timestamp() where user_id = auth.uid() and code = p_code;
  return found;
end $$;

-- Called only by the "signup" server function: a brake on somebody making logins in bulk.
create function public.ftt_signup_ok() returns boolean
language sql security definer stable set search_path = ''
as $$ select count(*) < 20 from auth.users where created_at > now() - interval '1 hour' $$;

revoke execute on function public.ftt_claim(text, text), public.ftt_my_villages(), public.ftt_opened(text), public.ftt_signup_ok() from public, anon, authenticated;
grant execute on function public.ftt_claim(text, text), public.ftt_my_villages(), public.ftt_opened(text) to authenticated;
grant execute on function public.ftt_signup_ok() to service_role;
