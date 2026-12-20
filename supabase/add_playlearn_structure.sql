-- Play-and-learn structure (from replica/architecture.md).
-- Adds worlds, topics, activity metadata, stars -> sticker packs, favourites,
-- per-child parent settings (screen time, section switches) and a free daily cap.
-- Extends existing tables; safe to re-run. NOT yet applied to the database.

-- 1. Catalogue ---------------------------------------------------------------
create table if not exists public.worlds (
  id text primary key,                                   -- 'letters', 'quran-garden', 'masjid', 'prophets'
  name text not null,
  name_i18n jsonb not null default '{}'::jsonb,          -- {"ms": "...", "ar": "..."}
  character_id text references public.characters(id) on delete set null,
  order_index int not null default 0,
  is_free boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_worlds_order on public.worlds(order_index);

create table if not exists public.topics (
  id text primary key,                                   -- 'letters', 'duas', 'salah', 'surahs', 'adab'...
  name text not null,
  name_i18n jsonb not null default '{}'::jsonb,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.content_items
  add column if not exists activity_type text
    check (activity_type in ('game', 'video', 'song', 'lesson', 'two_player', 'printable')),
  add column if not exists topic_id text references public.topics(id) on delete set null,
  add column if not exists world_id text references public.worlds(id) on delete set null,
  add column if not exists min_age int not null default 2 check (min_age between 2 and 12),
  add column if not exists max_age int not null default 8 check (max_age between 2 and 12),
  add column if not exists skill_tags text[] not null default '{}',
  add column if not exists duration_seconds int check (duration_seconds is null or duration_seconds > 0);
create index if not exists idx_content_items_feed on public.content_items(activity_type, min_age, max_age)
  where review_status = 'approved';
create index if not exists idx_content_items_topic on public.content_items(topic_id);
create index if not exists idx_content_items_world on public.content_items(world_id);

-- 2. Child profile additions -------------------------------------------------
alter table public.child_profiles
  add column if not exists avatar_id text,
  add column if not exists level smallint not null default 1 check (level between 1 and 3);

-- Parent's time zone, so "today" (daily cap, screen time) is the family's day.
alter table public.users
  add column if not exists timezone text not null default 'UTC';

-- 3. Rewards: 1 star per first completion, every 5 stars opens the next pack -
create table if not exists public.sticker_packs (
  id text primary key,
  name text not null,
  order_index int not null unique,
  sticker_ids text[] not null check (cardinality(sticker_ids) > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.child_rewards (
  child_id uuid primary key references public.child_profiles(id) on delete cascade,
  stars int not null default 0 check (stars >= 0),
  packs_unlocked int not null default 0 check (packs_unlocked >= 0),
  updated_at timestamptz not null default now()
);

-- 4. Favourites (paid) -------------------------------------------------------
create table if not exists public.child_favorites (
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  item_id text not null references public.content_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (child_id, item_id)
);
create index if not exists idx_child_favorites_item on public.child_favorites(item_id);

-- 5. Parent controls per child ----------------------------------------------
create table if not exists public.child_settings (
  child_id uuid primary key references public.child_profiles(id) on delete cascade,
  daily_minutes int check (daily_minutes is null or daily_minutes between 5 and 240),  -- null = no limit
  limited_types text[] not null default '{video,song,lesson,two_player}',             -- games stay open
  hidden_types text[] not null default '{}',                                            -- section switches
  updated_at timestamptz not null default now()
);

-- 6. Daily usage: free cap + screen time ------------------------------------
create table if not exists public.child_daily_usage (
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  day date not null,                                      -- in the parent's time zone
  activities_started int not null default 0 check (activities_started >= 0),
  seconds_used int not null default 0 check (seconds_used >= 0),
  primary key (child_id, day)
);

-- 7. Access rules (RLS, same helpers as the rest of the schema) ------------
alter table public.worlds enable row level security;
alter table public.topics enable row level security;
alter table public.sticker_packs enable row level security;
alter table public.child_rewards enable row level security;
alter table public.child_favorites enable row level security;
alter table public.child_settings enable row level security;
alter table public.child_daily_usage enable row level security;

drop policy if exists "worlds_read" on public.worlds;
create policy "worlds_read" on public.worlds for select using (true);
drop policy if exists "topics_read" on public.topics;
create policy "topics_read" on public.topics for select using (true);
drop policy if exists "sticker_packs_read" on public.sticker_packs;
create policy "sticker_packs_read" on public.sticker_packs for select using (true);

-- Rewards and usage are written only by the functions below (security definer).
drop policy if exists "child_rewards_select" on public.child_rewards;
create policy "child_rewards_select" on public.child_rewards for select
  using (public.owns_child(child_id) or public.is_admin());
drop policy if exists "child_daily_usage_select" on public.child_daily_usage;
create policy "child_daily_usage_select" on public.child_daily_usage for select
  using (public.owns_child(child_id) or public.is_admin());

drop policy if exists "child_favorites_select" on public.child_favorites;
create policy "child_favorites_select" on public.child_favorites for select
  using (public.owns_child(child_id));
drop policy if exists "child_favorites_insert" on public.child_favorites;
create policy "child_favorites_insert" on public.child_favorites for insert
  with check (public.owns_child(child_id) and public.is_entitled());
drop policy if exists "child_favorites_delete" on public.child_favorites;
create policy "child_favorites_delete" on public.child_favorites for delete
  using (public.owns_child(child_id));

drop policy if exists "child_settings_select" on public.child_settings;
create policy "child_settings_select" on public.child_settings for select
  using (public.owns_child(child_id));
drop policy if exists "child_settings_upsert" on public.child_settings;
create policy "child_settings_upsert" on public.child_settings for insert
  with check (public.owns_child(child_id));
drop policy if exists "child_settings_update" on public.child_settings;
create policy "child_settings_update" on public.child_settings for update
  using (public.owns_child(child_id)) with check (public.owns_child(child_id));

-- 8. Functions: one place for the cap, the star and the sticker pack ------
create or replace function public.child_today(p_child uuid) returns date
language sql stable security definer set search_path = public as $$
  select (now() at time zone coalesce(u.timezone, 'UTC'))::date
  from child_profiles c join users u on u.id = c.parent_id where c.id = p_child
$$;

-- Called when a child opens an activity. Free families get FREE_DAILY_CAP a day.
create or replace function public.start_activity(p_child uuid, p_item text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  free_daily_cap constant int := 5;
  v_day date := child_today(p_child);
  v_free boolean;
  v_used int;
begin
  if not owns_child(p_child) then raise exception 'not your child'; end if;
  select is_free into v_free from content_items where id = p_item;
  if v_free is null then raise exception 'no such activity'; end if;

  if is_entitled() then
    insert into child_daily_usage (child_id, day, activities_started) values (p_child, v_day, 1)
    on conflict (child_id, day) do update set activities_started = child_daily_usage.activities_started + 1;
    return jsonb_build_object('allowed', true);
  end if;

  if not v_free then return jsonb_build_object('allowed', false, 'reason', 'locked'); end if;

  -- Atomic: two tabs cannot both take the last free slot.
  insert into child_daily_usage (child_id, day, activities_started) values (p_child, v_day, 1)
  on conflict (child_id, day) do update set activities_started = child_daily_usage.activities_started + 1
    where child_daily_usage.activities_started < free_daily_cap
  returning activities_started into v_used;
  if v_used is null then return jsonb_build_object('allowed', false, 'reason', 'daily_cap'); end if;
  return jsonb_build_object('allowed', true, 'left_today', free_daily_cap - v_used);
end $$;

-- Called when a child finishes an activity. Star only on the first completion,
-- so a retry or a double-submit never gives two stars.
create or replace function public.complete_activity(p_child uuid, p_item text, p_score int default 100)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_first boolean;
  v_stars int;
  v_packs int;
  v_pack public.sticker_packs;
begin
  if not owns_child(p_child) then raise exception 'not your child'; end if;
  if not exists (select 1 from content_items where id = p_item and (is_free or is_entitled())) then
    raise exception 'activity locked';
  end if;

  insert into child_content_progress (child_id, item_id, score, completed_at, attempts, last_attempt_at)
  values (p_child, p_item, p_score, now(), 1, now())
  on conflict (child_id, item_id) do update
    set attempts = child_content_progress.attempts + 1,
        last_attempt_at = now(),
        score = greatest(child_content_progress.score, excluded.score),
        completed_at = coalesce(child_content_progress.completed_at, now())
  returning (xmax = 0) into v_first;

  if not v_first then return jsonb_build_object('star', false); end if;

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

-- Screen time: the app sends a heartbeat every 30s while a limited activity is open.
create or replace function public.add_screen_time(p_child uuid, p_seconds int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_day date := child_today(p_child);
  v_used int;
  v_limit int;
begin
  if not owns_child(p_child) then raise exception 'not your child'; end if;
  insert into child_daily_usage (child_id, day, seconds_used) values (p_child, v_day, least(greatest(p_seconds, 0), 60))
  on conflict (child_id, day) do update set seconds_used = child_daily_usage.seconds_used + least(greatest(p_seconds, 0), 60)
  returning seconds_used into v_used;
  select daily_minutes into v_limit from child_settings where child_id = p_child;
  return jsonb_build_object('seconds_used', v_used,
    'time_up', v_limit is not null and v_used >= v_limit * 60);
end $$;

-- Progress Center: what the parent sees.
create or replace view public.child_progress_summary with (security_invoker = true) as
select p.child_id,
       c.topic_id,
       count(*) filter (where p.completed_at is not null) as completed,
       max(p.completed_at) as last_completed_at
from public.child_content_progress p
join public.content_items c on c.id = p.item_id
group by p.child_id, c.topic_id;

grant execute on function public.start_activity(uuid, text) to authenticated;
grant execute on function public.complete_activity(uuid, text, int) to authenticated;
grant execute on function public.add_screen_time(uuid, int) to authenticated;
