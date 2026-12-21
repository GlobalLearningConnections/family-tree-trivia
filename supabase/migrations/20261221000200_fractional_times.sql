-- Timer ends can arrive with a fraction of a millisecond; compare them as numbers.
create or replace function public.ftt_answer(p_code text, p_qid text, p_team text, p_value jsonb, p_extra jsonb default '{}') returns boolean
language plpgsql security definer set search_path = ''
as $$
declare l jsonb; cur jsonb;
begin
  select live into l from public.ftt_games where code = p_code for update;
  if l is null or l ->> 'q' is distinct from p_qid then return false; end if;
  if l ->> 'pausedLeft' is null and (l ->> 'endsAt') is not null and public.ftt_now_ms() > (l ->> 'endsAt')::numeric + 1500 then return false; end if;
  cur := coalesce(l -> 'answers' -> p_qid -> p_team, '{}');
  if coalesce((cur ->> 'locked')::boolean, false) then return false; end if;
  cur := cur || jsonb_build_object('value', p_value, 'at', public.ftt_now_ms()) || (coalesce(p_extra, '{}') - 'at' - 'value');
  update public.ftt_games
     set live = jsonb_set(l, '{answers}', coalesce(l -> 'answers', '{}') || jsonb_build_object(p_qid, coalesce(l -> 'answers' -> p_qid, '{}') || jsonb_build_object(p_team, cur))),
         updated_at = now()
   where code = p_code;
  return true;
end $$;

create or replace function public.ftt_vote(p_code text, p_qid text, p_player text, p_option text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare l jsonb;
begin
  select live into l from public.ftt_games where code = p_code for update;
  if l is null or l ->> 'q' is distinct from p_qid then return false; end if;
  if l ->> 'pausedLeft' is null and (l ->> 'endsAt') is not null and public.ftt_now_ms() > (l ->> 'endsAt')::numeric + 1500 then return false; end if;
  update public.ftt_games
     set live = jsonb_set(l, '{votes}', coalesce(l -> 'votes', '{}') || jsonb_build_object(p_qid, coalesce(l -> 'votes' -> p_qid, '{}') || jsonb_build_object(p_player, p_option))),
         updated_at = now()
   where code = p_code;
  return true;
end $$;
