-- The host can use the computer and a phone as remotes in the same game (src/lib/night.js).

-- Moves the night on, but only from the screen the remote was looking at. If the other remote
-- pressed first, this changes nothing, so two presses can't skip a screen or undo one.
create function public.ftt_live_if(p_code text, p_key text, p_step int, p_stage text, p_patch jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.ftt_games
     set live = live || p_patch, updated_at = now()
   where code = upper(p_code) and host_key = p_key and live is not null
     and coalesce((live ->> 'step')::int, 0) = p_step
     and coalesce(live -> 'opening' ->> 'stage', '') = coalesce(p_stage, '');
  return found;
end $$;

-- The one-time code now also works for a phone that joins later (live.also): it gets the remote
-- too, and the game stays exactly where it is. That code lasts three minutes.
create or replace function public.ftt_host_claim(p_code text, p_ticket text) returns text
language plpgsql security definer set search_path = ''
as $$
declare g public.ftt_games; f text;
begin
  select * into g from public.ftt_games where code = upper(p_code) for update;
  if not found or length(coalesce(p_ticket, '')) < 16 then return null; end if;
  f := encode(sha256(convert_to(p_ticket, 'UTF8')), 'hex');
  if g.live -> 'also' ->> 'pass' = f and (g.live -> 'also' ->> 'at')::numeric > public.ftt_now_ms() - 180000 then
    update public.ftt_games set live = g.live - 'also', updated_at = now() where code = g.code;
    return g.host_key;
  end if;
  if g.live -> 'opening' ->> 'pass' is distinct from f then return null; end if;
  update public.ftt_games
     set live = jsonb_set(g.live, '{opening}', ((g.live -> 'opening') - 'pass') || jsonb_build_object('stage', 'mirror', 'at', public.ftt_now_ms())),
         updated_at = now()
   where code = g.code;
  return g.host_key;
end $$;

revoke execute on function public.ftt_live_if(text, text, int, text, jsonb), public.ftt_host_claim(text, text) from public;
grant execute on function public.ftt_live_if(text, text, int, text, jsonb), public.ftt_host_claim(text, text) to anon, authenticated;
