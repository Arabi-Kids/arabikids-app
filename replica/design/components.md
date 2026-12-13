# Components: ArabiKids play-and-learn

Tokens: `replica/design/tokens.json` -> `frontend/src/styles/tokens.css` (`--ak-*`). The app has no Tailwind; components use the CSS variables directly.
Built and previewed at `/dev/playlearn/:screen` (dev only): `frontend/src/dev/PlayLearnPreview.jsx`, `frontend/src/dev/playlearn.css`.
Assets: ArabiKids' own characters (Hudi, Amir, Nur via `CharacterAvatar`), Arabic letters as card art, hand-drawn line icons. Nothing from Lingokids.
Contrast: 26 pairs, 0 AA failures. Fix carried over: gold buttons now use dark text (white on gold was 2.68:1 on the live site).

```
Button (.pl-btn)
  variants  reward (gold, kid primary), accent (blue), ghost
  sizes     parent 48px, kid 64px
  states    default, active (lip shadow flattens), focus-visible (3px accent ring), disabled, loading
  tokens    reward / on-reward, accent / on-accent, radius pill, lip-reward / lip-accent
  a11y      real <button> or <a>; label stays while loading
  used on   S04, S13, S16, S17

Section tab (.pl-tab)
  variants  Games, Watch & Sing, Together, Lessons
  states    selected (accent + lip), unselected, hidden by parent (not rendered)
  tokens    surface, border, accent; tap 72px tall
  a11y      role=tablist / tab, aria-selected, icon + text (pre-readers scan icons)
  used on   S04

Activity card (.pl-card)
  variants  game, video, song, lesson, two_player (chip text)
  states    default, done (green tick), locked (dark veil + lock), focus-visible
  tokens    world colour as art background, surface, shadow card, radius lg
  a11y      whole card is one button; lock and done have text labels
  used on   S04, S05, S07, S09, S10, S12

Star meter (.pl-stars)
  states    0-4 stars, pack ready
  tokens    reward-light fill, reward-strong outline, border-input for empty
  a11y      role=status, "3 of 5 stars" in text, not colour only
  used on   S04, S13

Reward modal (.pl-overlay + .pl-modal)
  variants  star only, sticker pack unlocked
  states    pop-in (motion pop 700ms), reduced-motion: no bounce
  tokens    shadow pop, radius kid
  a11y      role=dialog aria-modal, focus moves to the button, Escape closes
  used on   S13

Sticker (.pl-sticker)
  states    collected (world colour + letter), empty (dashed "?")
  used on   S13, S14

World tile (.pl-world)
  variants  letters, quran, masjid, prophets, adab (colour + ink pairs)
  states    open, locked (Plus badge), progress 0-100%
  a11y      button; progress has aria-label
  used on   S12

Kid bottom nav (.pl-nav)
  items     Home, Worlds, Stickers (grown-ups button sits top right, behind the gate)
  a11y      nav aria-label, aria-current on active
  used on   S04, S12, S14

Parental gate (.pl-entry + .pl-keypad)
  states    empty, typing, wrong year (shake + message), passed
  a11y      buttons with labels, Delete key labelled
  used on   S17

Parent panels (.pl-panel, .pl-stat, .pl-bar, .pl-menu, .pl-choice, .pl-toggle)
  states    toggle on/off (role=switch), choice pressed, locked (Basic)
  used on   S18, S19, S20, S21, S22, S24
```
