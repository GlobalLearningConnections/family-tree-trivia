-- Captains now pick a team name first and send the crew photo second. The photo (or a
-- game master boarding a stuck team) sets the team's place in line; a name alone doesn't.
drop function if exists public.ftt_board(text, text, text, text);
create or replace function public.ftt_board(p_code text, p_team text, p_photo text default null, p_name text default null, p_aboard boolean default false) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare g public.ftt_games; cur jsonb; nm text;
begin
  select * into g from public.ftt_games where code = upper(p_code) for update;
  if not found or g.live is null then return false; end if;
  if not exists (select 1 from jsonb_array_elements(coalesce(g.doc -> 'teams', '[]')) t where t ->> 'id' = p_team) then return false; end if;
  if p_photo is not null and (length(p_photo) > 500 or p_photo !~ '^https://') then return false; end if;
  nm := nullif(btrim(left(coalesce(p_name, ''), 30)), '');
  cur := coalesce(g.live -> 'boarded' -> p_team, '{}'::jsonb);
  if p_photo is not null then cur := cur || jsonb_build_object('photo', p_photo); end if;
  if nm is not null then cur := cur || jsonb_build_object('name', nm); end if;
  if cur -> 'at' is null and (p_photo is not null or coalesce(p_aboard, false)) then
    cur := cur || jsonb_build_object('at', public.ftt_now_ms());
  end if;
  update public.ftt_games
     set live = jsonb_set(g.live, '{boarded}', coalesce(g.live -> 'boarded', '{}') || jsonb_build_object(p_team, cur)),
         updated_at = now()
   where code = g.code;
  return true;
end $$;

revoke execute on function public.ftt_board(text, text, text, text, boolean) from public;
grant execute on function public.ftt_board(text, text, text, text, boolean) to anon, authenticated;
