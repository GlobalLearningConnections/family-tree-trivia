-- "In memory of": someone the family has lost is marked memorial: true on their player.
-- Anyone with an invite can share memories about them. Each person sees and edits
-- only the memories they wrote themselves. The memorial person's own page, which a
-- game master opens, sees all of them, as before.

create or replace function public.ftt_memorial(d jsonb) returns text[] language sql stable set search_path = ''
as $$
  select coalesce(array_agg(p ->> 'id'), '{}')
  from jsonb_array_elements(coalesce(d -> 'players', '[]')) p
  where coalesce((p ->> 'memorial')::boolean, false)
$$;

create or replace function public.ftt_by_token(p_token text) returns jsonb
language plpgsql security definer stable set search_path = ''
as $$
declare g public.ftt_games; me jsonb; ok text[]; mem text[];
begin
  if length(coalesce(p_token, '')) < 10 then return null; end if;
  select * into g from public.ftt_games where doc -> 'players' @> jsonb_build_array(jsonb_build_object('token', p_token));
  if not found then return null; end if;
  select p into me from jsonb_array_elements(g.doc -> 'players') p where p ->> 'token' = p_token;
  ok := public.ftt_allowed(g.doc, me ->> 'id');
  mem := public.ftt_memorial(g.doc);
  return jsonb_build_object(
    'game', (g.doc -> 'game') - 'hostKey',
    'me', me,
    'players', coalesce((select jsonb_agg(case when p ->> 'id' = any(ok) then p - 'token' else p - 'token' - 'phone' - 'email' end)
                         from jsonb_array_elements(g.doc -> 'players') p), '[]'),
    'links', coalesce(g.doc -> 'links', '[]'),
    'subs', coalesce((select jsonb_agg(s) from jsonb_array_elements(coalesce(g.doc -> 'subs', '[]')) s
                      where s ->> 'about' = any(ok) or (s ->> 'about' = any(mem) and s ->> 'by' = me ->> 'id')), '[]'),
    'now', public.ftt_now_ms());
end $$;

create or replace function public.ftt_me_sub(p_token text, p_sub jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare g public.ftt_games; me text; ok text[]; mem text[]; s jsonb; subs jsonb;
begin
  select * into g from public.ftt_games where doc -> 'players' @> jsonb_build_array(jsonb_build_object('token', p_token)) for update;
  if not found then return false; end if;
  select p ->> 'id' into me from jsonb_array_elements(g.doc -> 'players') p where p ->> 'token' = p_token;
  ok := public.ftt_allowed(g.doc, me);
  mem := public.ftt_memorial(g.doc);
  if not ((p_sub ->> 'about') = any(ok) or (p_sub ->> 'about') = any(mem)) then return false; end if;
  subs := coalesce(g.doc -> 'subs', '[]');
  if p_sub ? 'id' and exists (select 1 from jsonb_array_elements(subs) x where x ->> 'id' = p_sub ->> 'id') then
    if not exists (select 1 from jsonb_array_elements(subs) x where x ->> 'id' = p_sub ->> 'id'
                   and (x ->> 'about' = any(ok) or (x ->> 'about' = any(mem) and x ->> 'by' = me))) then return false; end if;
    subs := (select jsonb_agg(case when x ->> 'id' = p_sub ->> 'id' then x || (p_sub - 'status' - 'by' - 'at' - 'about') else x end order by n)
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

create or replace function public.ftt_me_remove_sub(p_token text, p_id text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare g public.ftt_games; me text; ok text[]; mem text[];
begin
  select * into g from public.ftt_games where doc -> 'players' @> jsonb_build_array(jsonb_build_object('token', p_token)) for update;
  if not found then return false; end if;
  select p ->> 'id' into me from jsonb_array_elements(g.doc -> 'players') p where p ->> 'token' = p_token;
  ok := public.ftt_allowed(g.doc, me);
  mem := public.ftt_memorial(g.doc);
  update public.ftt_games set
    doc = jsonb_set(doc, '{subs}', coalesce((select jsonb_agg(x order by n) from jsonb_array_elements(coalesce(doc -> 'subs', '[]')) with ordinality as t(x, n)
                                             where not (x ->> 'id' = p_id and (x ->> 'about' = any(ok) or (x ->> 'about' = any(mem) and x ->> 'by' = me)))), '[]')),
    version = version + 1, updated_at = now()
  where code = g.code;
  return true;
end $$;

revoke execute on function public.ftt_memorial(jsonb) from public, anon, authenticated;
grant execute on function public.ftt_by_token(text), public.ftt_me_sub(text, jsonb), public.ftt_me_remove_sub(text, text) to anon, authenticated;
