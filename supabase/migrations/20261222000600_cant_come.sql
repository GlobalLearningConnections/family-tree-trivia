-- "Can't come": a person (or a parent, for a little kid) says so on their own page.
-- They leave their team, which remembers their place in case they can come after all.
-- The same rules as seat() in src/lib/ops.js, which game masters' changes go through.
create function public.ftt_seat(d jsonb, p_player text, p_away boolean) returns jsonb
language plpgsql immutable set search_path = ''
as $$
declare p jsonb; spot jsonb; teams jsonb; cur jsonb;
begin
  select x into p from jsonb_array_elements(d -> 'players') x where x ->> 'id' = p_player;
  if p is null then return d; end if;
  spot := p -> 'spot';
  teams := case when jsonb_typeof(d -> 'teams') = 'array' then d -> 'teams' end;
  select t into cur from jsonb_array_elements(teams) t where t -> 'members' ? p_player limit 1;
  if p_away then
    if cur is not null then
      spot := jsonb_build_object('team', cur -> 'id', 'captain', coalesce(cur ->> 'captain' = p_player, false));
    end if;
    teams := (select jsonb_agg(case when t -> 'members' ? p_player or t ->> 'captain' = p_player
        then t || jsonb_build_object('members', (t -> 'members') - p_player, 'fixed', coalesce(t -> 'fixed', '[]') - p_player,
          'captain', case when t ->> 'captain' = p_player then 'null'::jsonb else coalesce(t -> 'captain', 'null') end)
        else t end order by n) from jsonb_array_elements(teams) with ordinality as x(t, n));
  else
    if spot is not null and cur is null and coalesce(p ->> 'role', '') <> 'gm' and not coalesce((p ->> 'memorial')::boolean, false) then
      teams := (select jsonb_agg(case when t -> 'id' = spot -> 'team'
          then t || jsonb_build_object('members', (t -> 'members') || to_jsonb(p_player),
            'captain', case when t ->> 'captain' is null and (spot ->> 'captain')::boolean then to_jsonb(p_player) else coalesce(t -> 'captain', 'null') end)
          else t end order by n) from jsonb_array_elements(teams) with ordinality as x(t, n));
    end if;
    spot := null;
  end if;
  d := jsonb_set(d, '{players}', (select jsonb_agg(case when x ->> 'id' = p_player
      then (x - 'spot') || jsonb_build_object('away', p_away) || case when spot is null then '{}' else jsonb_build_object('spot', spot) end
      else x end order by n) from jsonb_array_elements(d -> 'players') with ordinality as y(x, n)));
  return case when teams is null then d else jsonb_set(d, '{teams}', teams) end;
end $$;
revoke execute on function public.ftt_seat(jsonb, text, boolean) from public, anon, authenticated;

create or replace function public.ftt_me_profile(p_token text, p_player text, p_patch jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare g public.ftt_games; me text; clean jsonb; d jsonb;
begin
  select * into g from public.ftt_games where doc -> 'players' @> jsonb_build_array(jsonb_build_object('token', p_token)) for update;
  if not found then return false; end if;
  select p ->> 'id' into me from jsonb_array_elements(g.doc -> 'players') p where p ->> 'token' = p_token;
  if not (p_player = any(public.ftt_allowed(g.doc, me))) then return false; end if;
  clean := jsonb_strip_nulls(jsonb_build_object('name', p_patch -> 'name', 'age', p_patch -> 'age', 'birthday', p_patch -> 'birthday', 'phone', p_patch -> 'phone', 'email', p_patch -> 'email'));
  d := jsonb_set(g.doc, '{players}', (
      select jsonb_agg(case when p ->> 'id' = p_player
        then p || clean || jsonb_build_object('profile', coalesce(p -> 'profile', '{}') || coalesce(p_patch -> 'profile', '{}'))
        else p end order by n)
      from jsonb_array_elements(g.doc -> 'players') with ordinality as t(p, n)));
  if jsonb_typeof(p_patch -> 'away') = 'boolean' then d := public.ftt_seat(d, p_player, (p_patch ->> 'away')::boolean); end if;
  update public.ftt_games set doc = d, version = version + 1, updated_at = now() where code = g.code;
  return true;
end $$;
