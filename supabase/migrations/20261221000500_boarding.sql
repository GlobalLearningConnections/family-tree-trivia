-- A team captain boards the train at the station: their team photo and chosen name.
-- The first call sets the team's place in line; later calls can only add a photo or rename.
create or replace function public.ftt_board(p_code text, p_team text, p_photo text default null, p_name text default null) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare g public.ftt_games; cur jsonb; nm text;
begin
  select * into g from public.ftt_games where code = upper(p_code) for update;
  if not found or g.live is null then return false; end if;
  if not exists (select 1 from jsonb_array_elements(coalesce(g.doc -> 'teams', '[]')) t where t ->> 'id' = p_team) then return false; end if;
  if p_photo is not null and (length(p_photo) > 500 or p_photo !~ '^https://') then return false; end if;
  nm := nullif(btrim(left(coalesce(p_name, ''), 30)), '');
  cur := coalesce(g.live -> 'boarded' -> p_team, jsonb_build_object('at', public.ftt_now_ms()));
  if p_photo is not null then cur := cur || jsonb_build_object('photo', p_photo); end if;
  if nm is not null then cur := cur || jsonb_build_object('name', nm); end if;
  update public.ftt_games
     set live = jsonb_set(g.live, '{boarded}', coalesce(g.live -> 'boarded', '{}') || jsonb_build_object(p_team, cur)),
         updated_at = now()
   where code = g.code;
  return true;
end $$;

revoke execute on function public.ftt_board(text, text, text, text) from public;
grant execute on function public.ftt_board(text, text, text, text) to anon, authenticated;
