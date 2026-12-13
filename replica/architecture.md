# Architecture: ArabiKids play-and-learn (Lingokids-style structure, original Arabic + Islamic content)

Built on the existing ArabiKids stack. Nothing is replaced.

## Stack

| layer | choice | why |
| --- | --- | --- |
| web | React 18 + Vite PWA (existing `frontend/`) | already live; installable on phones, so no app-store build needed yet |
| database | Supabase Postgres (existing) | content, progress and stickers already live here |
| auth | Supabase Auth (existing) | parents already sign in with it |
| payments | Stripe Checkout + Billing (existing `stripe-webhook`) | monthly/annual and standard/family tiers already exist |
| email | Enginemailer (existing) | already sends welcome and reminder emails |
| jobs | Cloudflare Worker `arabikids-scheduled` (existing cron) | already runs streak reminders |
| files | Supabase Storage / existing `audio_assets` | voice clips already stored |
| hosting | Cloudflare Pages + Pages Functions (existing) | already live |
| mobile | later: wrap the PWA (Capacitor) only if store presence is needed | avoids a second codebase now |

## Schema

New tables: 7 (`worlds`, `topics`, `sticker_packs`, `child_rewards`, `child_favorites`, `child_settings`, `child_daily_usage`). Changed: `content_items` (+ activity type, topic, world, age range, skill tags, length), `child_profiles` (+ avatar, level), `users` (+ timezone). Plus 1 view (`child_progress_summary`) and 4 functions.

Access rules: Postgres row level security, using the existing `owns_child()`, `is_entitled()`, `is_admin()` helpers. Stars, sticker packs and daily usage are written only through `security definer` functions, so a child or parent cannot give themselves stars from the browser.

File: `supabase/add_playlearn_structure.sql`. Tested on a local Postgres 16 copy of `schema.sql` + `add_interactive_upgrade.sql`: applies cleanly, re-runs safely, and the rules below behave as expected. **Not yet applied to the live database.**

| rule | where | tested |
| --- | --- | --- |
| free families: 5 activities a day, paid items locked | `start_activity()` | yes: 6th start refused, locked item refused |
| 1 star per first completion, never twice | `complete_activity()` | yes: repeat gives no star |
| every 5 stars opens the next sticker pack | `complete_activity()` | yes: 5th star gave pack 1 |
| locked activity cannot be completed | `complete_activity()` | yes |
| daily screen-time limit per child | `add_screen_time()` + `child_settings` | yes: time_up at limit |
| a parent can only touch their own child | `owns_child()` in every function | yes |
| "today" is the family's day, not UTC | `child_today()` + `users.timezone` | logic only |

## API

Most reads are direct Supabase queries under RLS. Writes that matter go through the functions (Supabase RPC).

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| select `content_items` (+ worlds, topics) | home feed, sections, worlds | parent session | child age, level, types not hidden | activity cards | F02 |
| rpc `start_activity` | checks daily cap / lock, counts usage | owner of child | child_id, item_id | allowed, reason, left_today | F02 |
| rpc `complete_activity` | saves progress, star, sticker pack | owner of child | child_id, item_id, score | star, stars, pack, stickers | F02 |
| rpc `add_screen_time` | heartbeat every 30s on limited types | owner of child | child_id, seconds (max 60) | seconds_used, time_up | F02, F04 |
| select `sticker_book`, `sticker_packs` | sticker album | owner | child_id | stickers | F02 |
| insert/delete `child_favorites` | heart an activity (paid) | owner + entitled | child_id, item_id | - | F02 |
| upsert `child_settings` | screen time + section switches | owner | child_id, minutes, types | - | F04 |
| select `child_progress_summary` | Progress Center | owner | child_id | completed per topic | F03 |
| insert/update `child_profiles` | add child (avatar, DOB, level) | parent | name, dob, avatar | profile | F01, F06 |
| existing Stripe Checkout + `POST /api/stripe-webhook` | upgrade, 7-day trial | parent | plan | subscription | F05 |

Webhooks in: Stripe (existing; already idempotent via `stripe_last_event_at`).
Webhooks out: none.
Jobs: existing streak reminders (daily). Optional later: weekly progress email to parents (Worker cron, Monday).

## The parts that bite

- Time zones: the daily cap and screen time reset at the family's midnight. Set `users.timezone` from the browser at login; defaults to UTC.
- Idempotency: double taps or retries never give two stars (first-completion check). Stripe webhook already guards repeats.
- Races: two tabs racing for the last free activity: handled by a single conditional upsert.
- Screen time honesty: a heartbeat can be skipped by closing the app; acceptable for a kids app. Each heartbeat is capped at 60s so it can't be inflated.
- Offline: the PWA can cache downloaded activities, but progress made offline must queue and sync later. Kept as a could-have.
- Content volume: the real bottleneck. Every topic x age band needs original games, videos and songs, plus native-speaker checks (Arabic, Malay).
- Kids' privacy (COPPA / Malaysia PDPA): no ads, no chat, no external links, parental gate before payment and settings. Deleting a parent deletes children and all progress (cascade already in place).

## Build order

1. **Vertical slice** (1-2 weeks): one world ("Letters World" with Hudi), the existing letter games tagged with `activity_type` / `topic_id`, a kid home feed (S04), play (S06), star + sticker-pack popup (S13), sticker album (S14). Tables: worlds, topics, sticker_packs, child_rewards. RPCs: start_activity, complete_activity.
2. **Must-haves**: avatar + level on profile setup (S03), four section tabs (S05, S07, S10), video/song player (S08), lesson player reusing letter stages (S11), parental gate (S17) + parent hub (S18), daily free cap + paywall (S16).
3. **Should-haves**: worlds page (S12) with Quran Garden, Masjid World (Amir / Nur: wudu, salah, duas), Prophets' Stories; Progress Center (S21); screen time (S19, S25); section switches (S20); up to 4 profiles on family tier (S22); favourites (S15).
4. **Could-haves**: two-player games (S09), offline downloads (S23), weekly parent email.
5. **Fixes from replica-entrepreneur**: once it has read Lingokids' reviews.
