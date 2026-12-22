-- A whole family may sign up on the same evening.
create or replace function public.ftt_signup_ok() returns boolean
language sql security definer stable set search_path = ''
as $$ select count(*) < 100 from auth.users where created_at > now() - interval '1 hour' $$;
