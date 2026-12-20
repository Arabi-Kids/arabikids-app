# Status

Last updated: 2026-12-20

## Done recently
- 2026-12-20: merged everything to main ([PR 1](https://github.com/Arabi-Kids/arabikids-app/pull/1)); Cloudflare Pages deployed; checked live at https://arabikids.online (new vowel clips served).
- Voices started (Gemini free plan): new short vowel sounds (fatha/kasra/damma) for all 28 letters = 84 clips, made with `gemini-3.8-flash-tts`, voice Kore. Trick to save the free limit: one request reads 4 letters (12 sounds) with pauses, then `split.py` cuts it on the silences (7 requests in total). Clips + scripts in `replica/voice-samples/gemini-vowels/`. 2026-12-20: owner approved all; Ya kasra/damma (L28) remade (owner picked take 1 of each); all 84 now IN THE APP at `frontend/public/audio/lesson/Lnn.{fatha,kasra,damma}.ar.mp3` (old Chatterbox clips replaced; `audio_assets` table not changed). Listening page for the owner (old vs new, mark wrong ones): https://claude.ai/artifact/Da1VjHXSRnB5fmKrnT2BNM . Notes: newer TTS models read any instructions aloud, so send only the Arabic; Gemini's own transcription can't reliably check single syllables, so a person must listen. More TTS models now exist on the free plan (3.8-flash-tts, 3.8-flash-lite-tts, 3.1-flash-tts-preview, 2.5-flash/pro-preview-tts), each with its own daily limit.
- Stars for the Qur'an and the Arabic course (owner OK 2026-12-19). New live DB functions `complete_progress(child, 'quran'|'lesson', id)` + internal `give_star` (`supabase/add_progress_stars.sql`, applied to live, tested first in a rolled-back run). No new tables. First time a child finishes a Qur'an unit or a course lesson = 1 star; every 5 stars opens a sticker pack, same as letters. Qur'an win screen shows the star / pack reveal; the calm course shows a small "+1 star" line. One-off backfill: stars for 43 earlier Qur'an/lesson completions and opened the packs already earned (now 50 stars, 5 packs across 11 children). App falls back to the old save if the function is missing. Screenshots 43-44.
- Islamic topics in Design B: hub `/play/islam` (10 picture cards, stage 1 free) and `/play/islam/:n` (same wudu/prayer/du'a/adhkar flows inside the toy-box frame). Finishing a topic = 1 star (counts toward packs) + the old stickers. Kid home "Learn" tile is now "Islam"; the daily feed's Islam card rotates topics. Old `/lessons/practical...` and `/lessons/letters...` links now redirect to the new screens (printables stay). Screenshots 32-35.
- Qur'an in Design B: `/play/quran` (surah trays of ayah bubbles + whole-surah check + word of the day) and `/play/quran/:n` (tap the new ayah to hear the reciter, recite earlier ayahs, "I said it!"). Kid home has a Qur'an tile. Old `/lessons/quran...` links redirect. Stars for Qur'an added later (see above). Screenshots 36-40.
- New site looks (owner picked from mockups 2026-12-19): parent pages (home, pricing, login, signup, account, progress, about, etc.) use the "new" toy-box look for grown-ups: purple header, outlined cards, yellow buttons, Fredoka font. The Arabic course for older kids & adults (`/lessons/curriculum`, `/lessons/stage/...`, `/lessons/level/...`) uses the "calm" look: cream background, thinner lines. Same text and pages, only the look changed. Done in `frontend/src/styles/site.css` (re-points the old colour variables + restyles shared classes); `PublicSite.jsx` picks `site-new` or `site-calm` by route. Screenshots 41-42 (mockups: calm-examples, cmp-*). Lesson/checkpoint screens inside the course only checked lightly (they need a login), so look at them on the live site.
- Stars + sticker packs (live DB): finishing a whole letter in Design B gives a star the first time (`complete_activity` RPC); every 5 stars opens a pack with a tap-to-open reveal. 8 packs of 4 stickers drawn with our own animal art (`supabase/seed_sticker_packs.sql`, applied to live; also backfilled stars for 2 children from letters they had already finished). Sticker book at `/play/stickers` (tap the stars on kid home). Only Design B letters give stars for now; classic pages don't. Screenshots 27-30.
- Parents' report: "Play & Learn report" section at the top of `/progress` (stars, packs, letters 28, stage tests, days played this week, letters to practise, other topics, recently finished). Letters to practise are per device. Dev preview `/dev/play-report`. Screenshot 31.
- Play Together at `/play/together` (no DB): two children on one device take turns finding letters (8 turns), first-try = star for that player, both cheered at the end. Home "Together" tile is no longer "Soon". Screenshot: `replica/screens/build/26-together.png`.
- Fixes: missed letter only clears after a clean first-try find; feed Islam card opens the public practical hub (no login wall); practice cards show the letter name; Play Together scoreboard shrinks during play so all tiles fit on a phone.
- Lingokids-style daily feed on `/play` ("Today's games"): up to 6 short cards per child per day (`lib/kidFeed.js`): missed letters first (Practice), the next new letter, 1-stop replays of done letters (Find / Trace / Sounds; little ones under 4 get Trace/Find only, from date of birth), a letter song, and Wudu & prayer. Each card shows minutes. New one-stop mode `/play/letters/:n?stop=find|trace|vowels|sing...` gives a star without marking the whole letter done. Screenshot: `replica/screens/build/22-feed.png`.
- Stage test extras (no DB needed): mixed questions (Find the letter + new "Which picture starts with this letter?"), "Practise the missed letters" round (never scored, then full test again), missed letters remembered in this browser per child (`lib/missedLetters.js`, until the migration adds a table), stage songs played one after another on pass. Fixed: Find game tiles could reshuffle when the parent re-rendered (e.g. audio status change); now keyed on ids. Voice-based questions (hear & pick, pick the vowel) left out until the Gemini voices exist. Screenshot: `replica/screens/build/18-test-extras.png`.
- Design B stage test at `/play/letters/stage/:n/test`. Same rules as the classic test (Find each stage letter, first-try counts, 60% passes, stage sticker, next stage opens, certificate link). Result screen shows each letter with a star if found first try. "Play the test!" on the letters screen now opens it. Screenshot: `replica/screens/build/12-stage-test.png`.
- Stage extras done: mixed questions, practise missed letters, missed letters in the feed, stage songs, Play Together. Sticker packs + parents' report now done (see below).
- Design B letter screen now has the full syllabus of the classic lesson (nothing lost): Hello (Hudi intro), Meet, Sounds (fatha/kasra/damma), Chant, In words (start/middle/end), Sentence, Trace, Say (microphone), Find, Match (every 3rd letter), Sing, then the star. Stops with no content are skipped. Step dots + "Sounds 3/11" label. Older shared widgets restyled inside kid screens. Screenshots: `replica/screens/build/letter-full/` and `8-letter-all-stops.png`.
- Voices: decided to finish all screens first, then add voices at the end.
- Design B step 3: single-letter screen at `/play/letters/:no`. 4 stops one at a time (Meet: big letter + picture word with speakers; Trace; Find the letter game; Sing the letter song), step dots turn into stars, then a "You earned a star!" screen (saves the letter as done + sticker, same as the classic lesson) with Next letter / Play again. Home and letters screens now open it. The classic full lesson stays at `/lessons/letters/:no`. `FindLetterGame` got an optional `variant="toybox"` look. Screenshots: `replica/screens/build/3-7`.
- Design B step 2: letters screen at `/play/letters`. 4 coloured stage trays of letter tiles, progress bar, done stars, small lock badges on locked letters, "Play the test!" button when a stage is finished. The home "Play" tile now opens it. Screenshot: `replica/screens/build/2-kid-letters.png`.
- Design B build, step 1: real kid home at `/play` (full screen, no site menu). Uses real letters and progress: "Play with Hudi" opens the next unfinished letter, 4 big tiles (Play, Sing, Together = soon, Learn) with speaker buttons, "Today's games" bubbles with done stars and locks. Theme in `frontend/src/styles/toybox.css`. Stars are a stand-in (completed letters, 0-5) until the migration is applied. Screenshot: `replica/screens/build/1-kid-home.png`.
- 3 cartoon style options for the kid home (A storybook garden, B bubbly toy box, C adventure map) at `/dev/playlearn/opt-a|b|c`; screenshots in `replica/screens/options/`. Voice test: Gemini TTS read بَ بِ بُ correctly, current Azure voice dropped the short vowels; samples in `replica/voice-samples/`.
- Design for the play-and-learn screens: tokens (`replica/design/`, `frontend/src/styles/tokens.css`), component specs, and a dev-only preview at `/dev/playlearn/:screen`. Before/after screenshots in `replica/screens/`. Found: white text on gold buttons fails contrast on the live site (2.68:1).
- Architecture plan for the Lingokids-style structure: `replica/architecture.md` and migration `supabase/add_playlearn_structure.sql` (7 new tables, stars -> sticker packs, free daily cap, screen time). Tested on a local Postgres copy; APPLIED to live Supabase on 2026-12-18 (all 7 tables confirmed).
- Recon of Lingokids (structure only, public pages): `replica/recon.md` and `replica/features.csv`, mapped to Arabic + Islamic topics. Help center and store listings could not be read.
- Installed the Replica skill pack (11 skills, replica-recon to replica-deploy) into `.claude/skills`.
- Installed Corey Haines' 53 marketing skills into `.claude/skills` (includes product-marketing and marketing-council). Restart Claude Code to load them.
- Status tracking started. Nothing recorded yet.
- 180 Hudi voice clips added: find-the-letter game in English, Malay and Arabic, plus short vowel sounds for letters 1-3. Clip tails trimmed (65caccf).
- Interactive letters now run in 4 stages (letters 1-6, 7-14, 15-22, 23-28), each with exercises, a stage test (pass at 60%), printables and a certificate. The old course is now a separate "Older kids & adults" section (95e58d0).
- Admin push notifications now show how many devices were found and any error text (19c41a1). Pages was redeployed with the new VAPID private key (cd6b6e3).
- Hosting runs on Cloudflare Pages and Workers. The stray Worker `arabikids-app` is disconnected from GitHub but not deleted.

## In progress
- Design B build, bit by bit with screenshots. Done: kid home (`/play`), letters (`/play/letters`), one letter (`/play/letters/:no`). Next: apply DB migration (needs go-ahead) for sticker packs + parents' report; then Islamic topics in Design B. Voices last (Gemini free plan). Not linked from the site menu yet.
- Voices: Gemini free plan only (no billing). Make clips a little at a time, about 10 a day per model.
- Push notifications still reach 0 devices. Waiting for a test push and its "Push check:" line from the admin page.
- Stage flow is checked in preview only. Still to check on the live site with a signed-in child: pass the test, get the sticker, unlock the next stage, get the certificate.
- Waiting on Jimmy for an example kids app (name, link or screenshots) to model a similar section on. We will build our own version, not copy artwork or text.

## Next
- Next: the vertical slice (Letters World + stars + sticker packs).
- Decide the free daily cap (plan uses 5 activities a day).
- Delete the two "Test" announcement rows (ids 26 and 27) from the admin send history.
- Delete `PUSH-KEY-paste-then-delete.txt` from the project folder. It holds a private key and is not committed.
- Native speaker check of the new Arabic and Malay stage text.
- Decide whether children who have not passed Stage 1 should keep access to letters 7-28. They are locked for now.
- Paused: SEO phases 1 and 2. Needs the GA4 Measurement ID and Jimmy's go-ahead.

## Decisions
- Kid app style: Design B, bubbly toy box (`/dev/playlearn/opt-b`).
- Voices from Gemini TTS on the free plan, made in small daily batches. No paid billing.
- Letters are grouped into 4 stages. A stage test passes at 60%.
- Hosting moved from Netlify to Cloudflare Pages. Scheduled jobs run in the `arabikids-scheduled` Worker.
- Older kids and adults get their own calmer section, separate from the interactive kids section.
- We never copy another app's artwork, characters, sounds, text or exact designs.

## Agents
- (none) - all work this session done directly, no sub-agents.

Note: previews of letter screens need `frontend/src/dev/contentFixture.json` (gitignored). The real content pack is not in the repo; a 28-letter stand-in can be made for screenshots.
