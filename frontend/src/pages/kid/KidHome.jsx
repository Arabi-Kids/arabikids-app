// Kid home in Design B (bubbly toy box). Route: /play
// Uses letters, completed items and stars (child_rewards). Tapping the stars opens the sticker book.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CharacterAvatar from '../../components/characters/CharacterAvatar.jsx';
import { StarIcon, SpeakerIcon, PlayIcon, NoteIcon, FriendsIcon, GearIcon } from '../../components/kid/KidIcons.jsx';
import useLetterStages from '../../hooks/useLetterStages.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { stageOfLetter, stageOpen } from '../../lib/letterStages.js';
import { primaryGlyph } from '../../lib/contentHelpers.js';
import { withAudioVersion } from '../../lib/content.js';
import { speakInLanguage } from '../../lib/speech.js';
import { playTap } from '../../lib/sounds.js';
import { buildFeed, ageInYears } from '../../lib/kidFeed.js';
import { getMissed } from '../../lib/missedLetters.js';
import { getRewards, STARS_PER_PACK } from '../../lib/rewards.js';
import { ISLAM_STAGES, ISLAM_ART } from './KidIslam.jsx';
import AnimalArt from '../../components/animals/AnimalArt.jsx';
import '../../styles/toybox.css';

const COPY = {
  en: { play: 'Play', sing: 'Sing', together: 'Together', learn: 'Islam', quran: "Qur'an", soon: 'Soon', playWith: 'Play with Hudi', today: "Today's games", hi: (n) => (n ? `Salaam ${n}! Let's play!` : "Salaam! Let's play!"), letter: (n) => `Letter ${n}`, song: 'Song', stars: (n) => `${n} of 5 stars`, grown: 'Grown-ups', book: 'My stickers' },
  ms: { play: 'Main', sing: 'Nyanyi', together: 'Bersama', learn: 'Islam', quran: 'Al-Quran', soon: 'Nanti', playWith: 'Main dengan Hudi', today: 'Permainan hari ini', hi: (n) => (n ? `Salam ${n}! Jom main!` : 'Salam! Jom main!'), letter: (n) => `Huruf ${n}`, song: 'Lagu', stars: (n) => `${n} daripada 5 bintang`, grown: 'Orang dewasa', book: 'Pelekat saya' },
  ar: { play: 'العب', sing: 'غنِّ', together: 'معًا', learn: 'الإسلام', quran: 'القرآن', soon: 'قريبًا', playWith: 'العب مع هُدهُد', today: 'ألعاب اليوم', hi: (n) => (n ? `السلام عليكم يا ${n}! هيا نلعب!` : 'السلام عليكم! هيا نلعب!'), letter: (n) => `الحرف ${n}`, song: 'أنشودة', stars: (n) => `${n} من 5 نجوم`, grown: 'للكبار', book: 'ملصقاتي' },
};
const FEED = {
  en: { practice: 'Practice', new: 'New', replay: { find: 'Find', trace: 'Trace', vowels: 'Sounds' }, song: 'Song', islam: 'Wudu & prayer', min: (m) => `${m} min` },
  ms: { practice: 'Latihan', new: 'Baharu', replay: { find: 'Cari', trace: 'Surih', vowels: 'Bunyi' }, song: 'Lagu', islam: 'Wuduk & solat', min: (m) => `${m} min` },
  ar: { practice: 'تدريب', new: 'جديد', replay: { find: 'ابحث', trace: 'ارسم', vowels: 'الحركات' }, song: 'أنشودة', islam: 'الوضوء والصلاة', min: (m) => `${m} د` },
};
const FEED_COLORS = { practice: 'var(--tb-orange)', new: 'var(--tb-pink)', replay: 'var(--tb-sky)', song: 'var(--tb-purple)', islam: 'var(--tb-green)' };
const FEED_MIN = { practice: 1, new: 8, replay: 1, song: 2, islam: 3 };

// Recorded label clips (Hudi's voice) in public/audio/lesson/home.<key>.<lang>.mp3;
// falls back to the device voice if a clip is missing or can't play.
let labelAudio = null;
function sayLabel(clip, text, lang, { onStart, onEnd } = {}) {
  if (!clip) return speakInLanguage(text, lang, { onStart, onEnd });
  try { labelAudio?.pause(); window.speechSynthesis?.cancel(); } catch { /* ignore */ }
  const a = new Audio(withAudioVersion(`/audio/lesson/home.${clip}.${lang}.mp3`));
  labelAudio = a;
  let fellBack = false;
  const fallback = () => { if (fellBack) return; fellBack = true; speakInLanguage(text, lang, { onStart, onEnd }); };
  a.onplaying = () => onStart?.();
  a.onended = () => onEnd?.();
  a.onerror = fallback;
  a.play().catch(fallback);
  return true;
}

function Hear({ text, lang, clip }) {
  const [on, setOn] = useState(false);
  return (
    <button
      type="button"
      className={`tb-hear${on ? ' is-on' : ''}`}
      aria-label={text}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        sayLabel(clip, text, lang, { onStart: () => setOn(true), onEnd: () => setOn(false) });
      }}
    >
      <SpeakerIcon />
    </button>
  );
}

export default function KidHome() {
  const { language, t } = useLanguage();
  const islamNames = t('interactive.practical.stageNames') ?? {};
  const c = COPY[language] ?? COPY.en;
  const { isPaid, isAdmin } = useAuth();
  const { index, completed, passed, loading, activeChild } = useLetterStages();
  const entitled = isPaid() || isAdmin();

  const letters = useMemo(() => [...index].sort((a, b) => a.orderIndex - b.orderIndex), [index]);
  const done = useMemo(() => new Set(completed), [completed]);
  const canOpen = (l) => (l.isFree || entitled) && stageOpen(stageOfLetter(l.orderIndex).n, passed, isAdmin());

  // Next letter to play: first unfinished one the child may open, else the first letter.
  const next = letters.find((l) => !done.has(l.id) && canOpen(l)) ?? letters[0];
  // Today's feed: short activities picked for this child (missed, new, replays, song, Islamic life).
  const f = FEED[language] ?? FEED.en;
  const feed = useMemo(
    () => buildFeed({ letters, done, canOpen, missed: getMissed(activeChild?.id), age: ageInYears(activeChild?.dateOfBirth), childId: activeChild?.id, islamStages: entitled ? ISLAM_STAGES : [1] }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [letters, done, passed, activeChild?.id, entitled]
  );

  // Stars come from child_rewards; until they load (or for a guest) count finished letters.
  const [rewardStars, setRewardStars] = useState(null);
  useEffect(() => {
    let live = true;
    getRewards(activeChild?.id).then((r) => live && setRewardStars(r.stars)).catch(() => {});
    return () => { live = false; };
  }, [activeChild?.id]);
  const stars = (rewardStars ?? completed.length) % STARS_PER_PACK;
  const avatarId = activeChild?.demonstrator ?? 'hudi';
  const name = activeChild?.name?.split(' ')[0];

  const tiles = [
    { key: 'play', label: c.play, to: '/play/letters', c: 'var(--tb-pink)', d: 'var(--tb-pink-d)', glyph: <span lang="ar">ب</span> },
    { key: 'sing', label: c.sing, to: next ? `/play/letters/${next.orderIndex}?stop=sing` : '/play/letters', c: 'var(--tb-gold)', d: 'var(--tb-gold-d)', glyph: <NoteIcon className="" /> },
    { key: 'together', label: c.together, to: '/play/together', c: 'var(--tb-teal)', d: 'var(--tb-teal-d)', glyph: <FriendsIcon /> },
    { key: 'learn', label: c.learn, to: '/play/islam', c: 'var(--tb-violet)', d: 'var(--tb-violet-d)', glyph: <AnimalArt name="mosque" size={74} /> },
    { key: 'quran', label: c.quran, to: '/play/quran', c: 'var(--tb-green)', d: '#4c9a2a', glyph: <span lang="ar">ق</span> },
  ];

  if (loading) return <div className="tb"><div className="tb-loading">…</div></div>;

  return (
    <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <div className="tb-top">
        <Link to="/account" className="tb-me tb-press" aria-label={name ?? 'Me'}>
          <CharacterAvatar id={avatarId} size={56} />
        </Link>
        <Link to="/play/stickers" className="tb-stars tb-press" aria-label={`${c.stars(stars)} · ${c.book}`} onClick={playTap}>
          {[0, 1, 2, 3, 4].map((i) => <StarIcon key={i} on={i < stars} />)}
        </Link>
        <Link to="/progress" className="tb-round tb-press" aria-label={c.grown}><GearIcon /></Link>
      </div>

      <div className="tb-hero">
        <button type="button" onClick={() => speakInLanguage(c.hi(name), language)} aria-label={c.hi(name)} style={{ background: 'none', border: 0, padding: 0 }}>
          <CharacterAvatar id="hudi" state="cheer" size={124} />
        </button>
        <Link to={next ? `/play/letters/${next.orderIndex}` : '/play/letters'} className="tb-play" onClick={playTap}>
          <span className="tb-play-dot"><PlayIcon /></span>
          <span>{c.playWith}{next && <small>{next.sublabel ?? c.letter(next.orderIndex)}</small>}</span>
        </Link>
      </div>

      <div className="tb-tiles">
        {tiles.map((t) => {
          const body = (
            <>
              <Hear text={t.label} lang={language} clip={t.key} />
              {!t.to && <span className="tb-soon">{c.soon}</span>}
              <span className="tb-glyph">{t.glyph}</span>
              <span className="tb-label">{t.label}</span>
            </>
          );
          const style = { '--c': t.c, '--d': t.d };
          return t.to ? (
            <Link key={t.key} to={t.to} className="tb-tile tb-press" style={style} onClick={playTap}>{body}</Link>
          ) : (
            <div key={t.key} className="tb-tile is-soon" style={style} aria-disabled="true">{body}</div>
          );
        })}
      </div>

      <h2 className="tb-h">{c.today}</h2>
      <div className="tb-feed">
        {feed.map((card) => {
          const label =
            card.kind === 'replay' ? f.replay[card.stop] : card.kind === 'new' || card.kind === 'practice' ? card.letter.sublabel ?? c.letter(card.letter.orderIndex) : card.kind === 'islam' ? islamNames[card.stage] ?? f.islam : f[card.kind];
          const badge = card.kind === 'practice' ? f.practice : card.kind === 'new' ? f.new : null;
          return (
            <Link key={card.key} to={card.to} className="tb-fcard tb-press" style={{ '--c': FEED_COLORS[card.kind] }} onClick={playTap}>
              {badge && <span className="tb-fbadge">{badge}</span>}
              <span className="tb-fart">
                {card.kind === 'song' ? <NoteIcon /> : card.kind === 'islam' ? <AnimalArt name={ISLAM_ART[card.stage]} size={62} /> : <span lang="ar">{primaryGlyph(card.letter.label ?? '')}</span>}
              </span>
              <span className="tb-flabel">{label}</span>
              <span className="tb-fmin">{f.min(FEED_MIN[card.kind])}</span>
              {card.kind === 'replay' && done.has(card.letter.id) && <StarIcon on className="tb-tick" />}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
