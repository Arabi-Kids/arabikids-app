-- Stars for the Qur'an and the Arabic course (owner go-ahead 2026-12-19).
-- No new tables or columns. Adds:
--   give_star(child)                 internal: +1 star, opens the next sticker
--                                    pack every 5 stars (same rule as
--                                    complete_activity)
--   complete_progress(child, kind, id, score)
--                                    kind 'quran' -> child_quran_progress
--                                    kind 'lesson' -> child_lesson_progress
--                                    saves the completion; first time = star
-- Plus a one-off backfill: stars for Qur'an units and lessons finished before
-- this, and any sticker packs those stars have already earned.

create or replace function public.give_star(p_child uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_stars int;
  v_packs int;
  v_pack public.sticker_packs;
begin
  insert into child_rewards (child_id, stars) values (p_child, 1)
  on conflict (child_id) do update set stars = child_rewards.stars + 1, updated_at = now()
  returning stars, packs_unlocked into v_stars, v_packs;

  if v_stars / 5 > v_packs then
    select * into v_pack from sticker_packs order by order_index offset v_packs limit 1;
    if found then
      update child_rewards set packs_unlocked = packs_unlocked + 1 where child_id = p_child;
      insert into sticker_book (child_id, sticker_id)
        select p_child, unnest(v_pack.sticker_ids) on conflict do nothing;
      return jsonb_build_object('star', true, 'stars', v_stars, 'pack', v_pack.id, 'stickers', v_pack.sticker_ids);
    end if;
  end if;
  return jsonb_build_object('star', true, 'stars', v_stars);
end $$;

-- Only callable from inside other functions, never straight from the app.
revoke all on function public.give_star(uuid) from public, anon, authenticated;

create or replace function public.complete_progress(p_child uuid, p_kind text, p_ref int, p_score int default 100)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_first boolean;
begin
  if not owns_child(p_child) then raise exception 'not your child'; end if;

  if p_kind = 'quran' then
    if not exists (select 1 from quran_units where id = p_ref and (is_free or is_entitled())) then
      raise exception 'locked';
    end if;
    insert into child_quran_progress (child_id, quran_unit_id, score, completed_at, attempts, last_attempt_at)
    values (p_child, p_ref, p_score, now(), 1, now())
    on conflict (child_id, quran_unit_id) do update
      set attempts = child_quran_progress.attempts + 1,
          last_attempt_at = now(),
          score = greatest(child_quran_progress.score, excluded.score),
          completed_at = coalesce(child_quran_progress.completed_at, now())
    returning (xmax = 0) into v_first;
  elsif p_kind = 'lesson' then
    if not exists (select 1 from lessons where id = p_ref and (is_free or is_entitled())) then
      raise exception 'locked';
    end if;
    insert into child_lesson_progress (child_id, lesson_id, score, completed_at, attempts, last_attempt_at)
    values (p_child, p_ref, p_score, now(), 1, now())
    on conflict (child_id, lesson_id) do update
      set attempts = child_lesson_progress.attempts + 1,
          last_attempt_at = now(),
          score = greatest(coalesce(child_lesson_progress.score, 0), excluded.score),
          completed_at = coalesce(child_lesson_progress.completed_at, now())
    returning (xmax = 0) into v_first;
  else
    raise exception 'unknown kind %', p_kind;
  end if;

  if not v_first then return jsonb_build_object('star', false); end if;
  return give_star(p_child);
end $$;

revoke all on function public.complete_progress(uuid, text, int, int) from public, anon;
grant execute on function public.complete_progress(uuid, text, int, int) to authenticated;

-- ---------- one-off backfill (run once) ----------
with done as (
  select child_id, count(*) n from (
    select child_id from child_quran_progress where completed_at is not null
    union all
    select child_id from child_lesson_progress where completed_at is not null
  ) x group by child_id
)
insert into child_rewards (child_id, stars)
select child_id, n from done
on conflict (child_id) do update set stars = child_rewards.stars + excluded.stars, updated_at = now();

-- Open every pack the stars have already earned.
with owed as (
  select r.child_id, p.sticker_ids
  from child_rewards r
  join lateral (
    select sticker_ids from sticker_packs order by order_index
    offset r.packs_unlocked limit greatest(r.stars / 5 - r.packs_unlocked, 0)
  ) p on true
)
insert into sticker_book (child_id, sticker_id)
select child_id, unnest(sticker_ids) from owed
on conflict do nothing;

update child_rewards
set packs_unlocked = greatest(packs_unlocked, least(stars / 5, (select count(*) from sticker_packs)::int)),
    updated_at = now();
