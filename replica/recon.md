# Recon map: Lingokids (iOS / Android, web Parents Area)

Scope: the learning core loop only: how content is organized (age bands, topics, sections, worlds), activity types, stars/stickers rewards, adaptive feed, kid profiles, and the Parents Area (gate, screen time, progress, downloads, subscription).
For: ArabiKids. An original Arabic-language + Islamic studies app for ages 2 to 8. We take the structure and UX patterns only: no Lingokids characters, art, sounds, songs, videos, text, names or exact screen designs.
Date: 2026-12-13

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | marketing site | https://lingokids.com/ | ages 2-8, no ads, kidSAFE, 3 languages, worlds |
| 2 | content hub | https://lingokids.com/our-content | age bands, topics, 4 sections, worlds |
| 3 | features / plans / FAQ | https://lingokids.com/why-lingokids | stars and stickers, adaptive feed, Basic vs Plus, prices, platforms |
| 4 | Parents Area page | https://lingokids.com/why-lingokids/parents-area/ | gate, screen time, Progress Center, profiles, downloads |
| 5 | help center | https://help.lingokids.com/hc/en-us | GAP: blocked (403) to automated reading |
| 6 | App Store / Google Play | (listing URLs tried returned 404) | GAP: need the current store links |
| 7 | the user's own account | n/a | not used. Lingokids' terms were not checked; work from public sources only |

No screenshots taken. Screens below are inferred from public page descriptions, so confidence is medium at best.

## Core loop

A child opens a personalized feed (picked by age, level and what they like), plays a short activity (game, show, song or lesson), earns a star; 5 stars unlock a sticker pack. Parents pay to remove the daily activity cap and unlock the full library, offline, screen-time limits and progress reports.

## How content is organized (the part you asked about)

- Age bands: Toddler 2-3, Preschool 3-5, Early elementary 5-8. Each kid profile has a birthdate and a level; changing them changes the feed.
- Topics (13): animals, colors, daily routines, dinosaurs, family, feelings, food, music, nature, numbers, shapes, vehicles, weather.
- Four sections: Play (games), Watch/Theater (shows and songs), Play Together (2-player), Lessons (short lessons).
- Worlds: themed collections built around recurring characters. Some are licensed (Plus only).
- Browse by topic, by content type, or by age. 4,000+ activities.
- Not found publicly: a levelled curriculum, units or a scope-and-sequence. The "path" is an adaptive feed, not a fixed map.

### ArabiKids mapping (original content)

| Lingokids pattern | ArabiKids version |
| --- | --- |
| Age bands 2-3 / 3-5 / 5-8 | same bands; already have kids section + "Older kids & adults" |
| Topics | Arabic letters, vowels (harakat), first words, numbers in Arabic, colours, family, food, animals, daily duas, wudu & salah steps, short surahs, prophets' stories, Islamic manners (adab), Ramadan & Eid |
| Play / Watch / Play Together / Lessons | Games / Watch & Sing (nasheeds, stories) / Play Together / Lessons (existing 4 letter stages fit here) |
| Worlds around characters | worlds around our own characters (Hudi + new original ones): e.g. Letters World, Quran Garden, Masjid World, Prophets' Stories |
| Stars -> sticker packs | already have stickers; add 1 star per activity, 5 stars = sticker pack |
| Adaptive feed by age + level | feed by age + stage passed + favourite topics |
| Languages EN / ES / PT | interface in English, Malay, Arabic (already have voice clips in all 3) |

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Welcome | first launch | start free or sign in | hero, CTA buttons | default |
| S02 | Parent sign-up / subscribe | app or web | create parent account | form, plan picker | default, error |
| S03 | Kid profile setup | after sign-up | name, birthdate, avatar, level | avatar picker, date input | empty, filled |
| S04 | Kid home feed | default after profile | personalized activity rows | activity cards, section tabs, star counter | filled, empty (guess) |
| S05 | Play (games) | tab | browse games | card grid, topic filter | filled |
| S06 | Game player | tap a game card | the activity | game canvas, back, star award | playing, done |
| S07 | Watch / Theater | tab | shows and songs | video cards | filled, switched off by parent |
| S08 | Video player | tap a video | watch | player controls | playing, offline |
| S09 | Play Together | tab | 2-player games | card grid | filled, switched off |
| S10 | Lessons list | tab | short lessons | lesson cards | filled, switched off |
| S11 | Lesson player | tap a lesson | guided lesson | steps, audio | in progress, done |
| S12 | Worlds | home / content hub | collections by character | world tiles, lock badges | locked (Plus), open |
| S13 | Reward popup | after an activity | star earned, sticker pack at 5 | star animation, sticker reveal | star, pack unlocked |
| S14 | Sticker album | from home (guess) | collected stickers | sticker grid | empty, partial, full |
| S15 | Favorites | heart on a card | saved activities | card list | empty, filled (Plus) |
| S16 | Daily limit / paywall | Basic user hits cap | upsell Plus | message, gated CTA | shown after cap |
| S17 | Parental gate | any parent / payment link | stop kids | enter birth year | default, wrong answer |
| S18 | Parents Area home | via gate | hub for settings | menu list | default |
| S19 | Screen-time limits | Parents Area | daily limit per kid and per section | time picker, toggles | Plus only |
| S20 | Section switches | Parents Area | turn off Theater / Lessons / Play Together | toggles | default |
| S21 | Progress Center | Parents Area | completed, top subjects, top skills | stats, lists | locked until 5 activities, filled |
| S22 | Kid profiles | Parents Area | add / edit up to 4 kids | profile list, form | 1 (Basic), up to 4 (Plus) |
| S23 | My Downloads | Parents Area | offline content | list, delete | empty, filled (Plus) |
| S24 | Subscription | Parents Area | renewal date, upgrade, cancel | plan card | Basic, Plus, trial |
| S25 | Time's up | screen-time limit reached | stop the child | message | shown at limit |

## Flows

```
F01 New family starts
    S01 -> S02 -> S03 -> S04
    happy path clicks: ~6 (guess)
    edge: no account (Basic), wrong birth year at gate

F02 Child plays and earns a reward (the core loop)
    S04 -> S06 (or S08 / S11) -> S13 -> S04
    happy path clicks: 2
    edge: 5th star unlocks a sticker pack, daily cap reached -> S16, screen time up -> S25

F03 Parent checks progress
    S04 -> S17 -> S18 -> S21
    edge: fewer than 5 activities (empty), Basic (locked)

F04 Parent sets screen time
    S17 -> S18 -> S19
    edge: Basic (locked), per-section limits

F05 Upgrade to paid
    S16 (or S24) -> S17 -> store purchase -> S04
    edge: 7-day free trial, cancel via store

F06 Add a second child
    S17 -> S18 -> S22 -> S03
    edge: Basic allows 1 profile only
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Activity card | game, video, lesson, 2-player | default, locked, downloaded, favorite | S04, S05, S07, S09, S10, S12 |
| Section tab bar | 4 sections | active, hidden by parent | S04 |
| Star counter | - | 0-4, pack ready | S04, S13 |
| Reward popup | star, sticker pack | animating, done | S13 |
| Sticker grid | - | empty, collected | S14 |
| World tile | open, locked | default, locked | S12 |
| Parental gate | birth year | default, wrong | S17 |
| Toggle / time picker | - | on, off, locked | S19, S20 |
| Profile avatar | - | selected | S03, S22 |
| Paywall sheet | daily cap, locked item | default | S16, S12 |

## Inferred data model

```
Parent        id, email, plan (basic | plus), trial_ends_at, renews_at
              evidence: S02, S24, plans page    confidence: high

KidProfile    id, parent_id, name, birthdate, level, avatar_id
              evidence: S03, S22, Parents Area page    confidence: high

Activity      id, type (game | video | song | lesson | two_player), topic, age_band,
              world_id, plus_only, downloadable
              evidence: content hub filters    confidence: medium

World         id, name, character, plus_only
              evidence: content hub    confidence: medium

Completion    id, kid_id, activity_id, completed_at, skill_tags
              evidence: stars per new activity, Progress Center    confidence: medium

StarBalance   kid_id, stars, packs_unlocked
              evidence: "5 stars unlock a sticker pack"    confidence: high

Sticker       id, pack_id ; KidSticker kid_id, sticker_id
              evidence: sticker packs    confidence: medium

Favorite      kid_id, activity_id    (Plus)    confidence: high
Download      kid_id/device, activity_id    (Plus)    confidence: medium
ScreenTimeRule kid_id, daily_minutes, sections[]    confidence: high
SectionSwitch kid_id, section, enabled    confidence: high
DailyCap      kid_id, used_today, resets_at    (Basic)    confidence: high
```

Relationships: Parent 1-n KidProfile (max 1 Basic, 4 Plus), World 1-n Activity, KidProfile 1-n Completion, KidProfile 1-n KidSticker, KidProfile 1-1 ScreenTimeRule.

## Feature matrix

See `features.csv`. Must: 13, should: 10, could: 5, skip: 4.

## Out of scope (cannot or should not be cloned)

- Their characters and worlds (Cowy, Elliot, Billy, Baby Bot, Lisa), all art, songs, shows and wording.
- Licensed worlds (Disney, Pixar, Star Wars, Marvel, Sonic, Pocoyó): partner deals.
- Their 4,000+ activity catalogue: we write our own Arabic / Islamic content.
- kidSAFE / COPPA certification: we must apply for our own if wanted.

## Gaps to fill

- Help center (blocked) and store listings (404): need the current App Store / Play links, or screenshots from your own phone, to confirm screens S04-S16.
- Exact in-app layout is unconfirmed; screens are inferred.

## Size

Screens 25, flows 6, entities 12. Hard parts: making enough original content (games, videos, nasheeds) per topic and age band; the adaptive feed; offline downloads and screen-time limits in a web app (PWA). Arabikids already has stages, games, tests, stickers and certificates, so this extends it. Size: L (a quarter), mostly content.
