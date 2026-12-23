-- The foolproof start (src/lib/opening.js): the host's one-time QR code, players joining from
-- the TV, a crew photo before the mascot, and the winning team picking the next stop.

-- The computer shows a code that works once. The game only holds its fingerprint (live is
-- public), and whoever uses it first gets the game master key.
create function public.ftt_host_claim(p_code text, p_ticket text) returns text
language plpgsql security definer set search_path = ''
as $$
declare g public.ftt_games;
begin
  select * into g from public.ftt_games where code = upper(p_code) for update;
  if not found or length(coalesce(p_ticket, '')) < 16
     or g.live -> 'opening' ->> 'pass' is distinct from encode(sha256(convert_to(p_ticket, 'UTF8')), 'hex') then return null; end if;
  update public.ftt_games
     set live = jsonb_set(g.live, '{opening}', ((g.live -> 'opening') - 'pass') || jsonb_build_object('stage', 'mirror', 'at', public.ftt_now_ms())),
         updated_at = now()
   where code = g.code;
  return g.host_key;
end $$;

-- A player tapped their name, or said it was the wrong one (p_here false).
create function public.ftt_join(p_code text, p_player text, p_here boolean default true) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.ftt_games
     set live = jsonb_set(live, '{joined}', case when p_here then jsonb_build_object(p_player, public.ftt_now_ms()) || coalesce(live -> 'joined', '{}')
                                                 else coalesce(live -> 'joined', '{}') - p_player end),
         updated_at = now()
   where code = upper(p_code) and live is not null
     and exists (select 1 from jsonb_array_elements(doc -> 'players') p where p ->> 'id' = p_player);
  return found;
end $$;

-- Only the team whose turn it is (live.chooser), and only a stop that's in tonight's game.
create function public.ftt_pick(p_code text, p_team text, p_stop text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.ftt_games
     set live = live || jsonb_build_object('pick', p_stop, 'pickAt', public.ftt_now_ms()), updated_at = now()
   where code = upper(p_code) and live ->> 'chooser' = p_team
     and doc -> 'deck' @> jsonb_build_array(jsonb_build_object('stop', p_stop));
  return found;
end $$;

-- A crew can now send its photo first. They're aboard once they have both a photo and a name,
-- which is the same moment as before for a crew that names itself first. Two crews can't have
-- the same name.
drop function public.ftt_board(text, text, text, text, boolean);
create function public.ftt_board(p_code text, p_team text, p_photo text default null, p_name text default null, p_aboard boolean default false, p_mascot text default null) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare g public.ftt_games; cur jsonb; nm text;
begin
  select * into g from public.ftt_games where code = upper(p_code) for update;
  if not found or g.live is null then return false; end if;
  if not exists (select 1 from jsonb_array_elements(coalesce(g.doc -> 'teams', '[]')) t where t ->> 'id' = p_team) then return false; end if;
  if p_photo is not null and (length(p_photo) > 500 or p_photo !~ '^https://') then return false; end if;
  nm := nullif(btrim(left(coalesce(p_name, ''), 30)), '');
  if exists (select 1 from jsonb_each(coalesce(g.live -> 'boarded', '{}')) b(id, v)
             where id <> p_team and (lower(v ->> 'name') = lower(nm) or v ->> 'mascot' = p_mascot)) then return false; end if;
  cur := coalesce(g.live -> 'boarded' -> p_team, '{}'::jsonb);
  if p_photo is not null then cur := cur || jsonb_build_object('photo', p_photo); end if;
  if nm is not null then cur := cur || jsonb_build_object('name', nm); end if;
  if p_mascot is not null then cur := cur || jsonb_build_object('mascot', left(p_mascot, 20)); end if;
  if cur -> 'at' is null and ((cur ? 'photo' and cur ? 'name') or coalesce(p_aboard, false)) then
    cur := cur || jsonb_build_object('at', public.ftt_now_ms());
  end if;
  update public.ftt_games
     set live = jsonb_set(g.live, '{boarded}', coalesce(g.live -> 'boarded', '{}') || jsonb_build_object(p_team, cur)),
         updated_at = now()
   where code = g.code;
  return true;
end $$;

revoke execute on function public.ftt_host_claim(text, text), public.ftt_join(text, text, boolean), public.ftt_pick(text, text, text), public.ftt_board(text, text, text, text, boolean, text) from public;
grant execute on function public.ftt_host_claim(text, text), public.ftt_join(text, text, boolean), public.ftt_pick(text, text, text), public.ftt_board(text, text, text, text, boolean, text) to anon, authenticated;
