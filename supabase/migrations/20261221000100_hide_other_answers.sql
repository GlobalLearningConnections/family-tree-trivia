-- Before a question is revealed, a phone only sees its own team's answer.
-- Other teams show as "answered" / "locked" without the value.
create function public.ftt_public_live(l jsonb, p_team text) returns jsonb language sql stable set search_path = ''
as $$
  select case when l is null or not (l ? 'answers') then l else
    jsonb_set(l, '{answers}', coalesce((
      select jsonb_object_agg(qid, case when coalesce((l -> 'revealed' ->> qid)::boolean, false) then teams else coalesce((
        select jsonb_object_agg(t, case when t = p_team then a else a - 'value' - 'clue' end)
        from jsonb_each(teams) as x(t, a)), '{}') end)
      from jsonb_each(l -> 'answers') as y(qid, teams)), '{}'))
  end
$$;

drop function public.ftt_load(text, text);
create function public.ftt_load(p_code text, p_key text default null, p_team text default null) returns jsonb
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
    'version', g.version, 'host', h, 'now', public.ftt_now_ms());
end $$;

revoke execute on function public.ftt_public_live(jsonb, text) from public, anon, authenticated;
revoke execute on function public.ftt_load(text, text, text) from public;
grant execute on function public.ftt_load(text, text, text) to anon, authenticated;
