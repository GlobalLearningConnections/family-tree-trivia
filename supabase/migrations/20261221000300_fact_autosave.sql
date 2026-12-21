-- Facts autosave as they're typed: the phone picks the fact's id up front, so the
-- first save adds it and later saves update it.
create or replace function public.ftt_me_sub(p_token text, p_sub jsonb) returns boolean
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
  if p_sub ? 'id' and exists (select 1 from jsonb_array_elements(subs) x where x ->> 'id' = p_sub ->> 'id') then
    if not exists (select 1 from jsonb_array_elements(subs) x where x ->> 'id' = p_sub ->> 'id' and x ->> 'about' = any(ok)) then return false; end if;
    subs := (select jsonb_agg(case when x ->> 'id' = p_sub ->> 'id' then x || (p_sub - 'status' - 'by' - 'at') else x end order by n)
             from jsonb_array_elements(subs) with ordinality as t(x, n));
  else
    if p_sub ? 'id' and (p_sub ->> 'id') !~ '^[a-z0-9]{6,24}$' then return false; end if;
    s := jsonb_build_object('id', coalesce(p_sub ->> 'id', public.ftt_uid(8)), 'at', public.ftt_now_ms(), 'status', 'new', 'by', me)
         || (p_sub - 'id' - 'at' - 'status' - 'by');
    subs := subs || jsonb_build_array(s);
  end if;
  update public.ftt_games set doc = jsonb_set(doc, '{subs}', subs), version = version + 1, updated_at = now() where code = g.code;
  return true;
end $$;
