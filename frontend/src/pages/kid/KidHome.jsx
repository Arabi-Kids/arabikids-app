// Kid home in Design B (bubbly toy box). Route: /play
// Uses today's data: letters, completed items and stickers. Stars are counted from
// completed activities until the play-and-learn migration adds real star rows.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CharacterAvatar from '../../components/characters/CharacterAvatar.jsx';
import { StarIcon, SpeakerIcon, PlayIcon, NoteIcon, FriendsIcon, GearIcon, LockIcon } from '../../components/kid/KidIcons.jsx';
import useLetterStages from '../../hooks/useLetterStages.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { stageOfLetter, stageOpen } from '../../lib/letterStages.js';
import { primaryGlyph } from '../../lib/contentHelpers.js';
import { speakInLanguage } from '../../lib/speech.js';
import { playTap } from '../../lib/sounds.js';
import '../../styles/toybox.css';

const COPY = {
  en: { play: 'Play', sing: 'Sing', together: 'Together', learn: 'Learn', soon: 'Soon', playWith: 'Play with Hudi', today: "Today's games", hi: (n) => (n ? `Salaam ${n}! Let's play!` : "Salaam! Let's play!"), letter: (n) => `Letter ${n}`, song: 'Song', stars: (n) => `${n} of 5 stars`, grown: 'Grown-ups' },
  ms: { play: 'Main', sing: 'Nyanyi', together: 'Bersama', learn: 'Belajar', soon: 'Nanti', playWith: 'Main dengan Hudi', today: 'Permainan hari ini', hi: (n) => (n ? `Salam ${n}! Jom main!` : 'Salam! Jom main!'), letter: (n) => `Huruf ${n}`, song: 'Lagu', stars: (n) => `${n} daripada 5 bintang`, grown: 'Orang dewasa' },
  ar: { play: 'العب', sing: 'غنِّ', together: 'معًا', learn: 'تعلَّم', soon: 'قريبًا', playWith: 'العب مع هُدهُد', today: 'ألعاب اليوم', hi: (n) => (n ? `السلام عليكم يا ${n}! هيا نلعب!` : 'السلام عليكم! هيا نلعب!'), letter: (n) => `الحرف ${n}`, song: 'أنشودة', stars: (n) => `${n} من 5 نجوم`, grown: 'للكبار' },
};
const BUBBLE_COLORS = ['var(--tb-orange)', 'var(--tb-sky)', 'var(--tb-green)', 'var(--tb-purple)'];

function Hear({ text, lang }) {
  const [on, setOn] = useState(false);
  return (
    <button
      type="button"
      className={`tb-hear${on ? ' is-on' : ''}`}
      aria-label={text}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        speakInLanguage(text, lang, { onStart: () => setOn(true), onEnd: () => setOn(false) });
      }}
    >
      <SpeakerIcon />
    </button>
  );
}

export default function KidHome() {
  const { language } = useLanguage();
  const c = COPY[language] ?? COPY.en;
  const { isPaid, isAdmin } = useAuth();
  const { index, completed, passed, loading, activeChild } = useLetterStages();
  const entitled = isPaid() || isAdmin();

  const letters = useMemo(() => [...index].sort((a, b) => a.orderIndex - b.orderIndex), [index]);
  const done = useMemo(() => new Set(completed), [completed]);
  const canOpen = (l) => (l.isFree || entitled) && stageOpen(stageOfLetter(l.orderIndex).n, passed, isAdmin());

  // Next letter to play: first unfinished one the child may open, else the first letter.
  const next = letters.find((l) => !done.has(l.id) && canOpen(l)) ?? letters[0];
  // Today's games: 3 letters from the next one on, plus its song.
  const start = next ? letters.indexOf(next) : 0;
  const todays = letters.slice(Math.max(0, start - 1), Math.max(0, start - 1) + 3);

  const stars = completed.length % 5;
  const avatarId = activeChild?.demonstrator ?? 'hudi';
  const name = activeChild?.name?.split(' ')[0];

  const tiles = [
    { key: 'play', label: c.play, to: '/lessons/letters', c: 'var(--tb-pink)', d: 'var(--tb-pink-d)', glyph: <span lang="ar">ب</span> },
    { key: 'sing', label: c.sing, to: next ? `/lessons/letters/${next.orderIndex}` : '/lessons/letters', c: 'var(--tb-gold)', d: 'var(--tb-gold-d)', glyph: <NoteIcon className="" /> },
    { key: 'together', label: c.together, to: null, c: 'var(--tb-teal)', d: 'var(--tb-teal-d)', glyph: <FriendsIcon /> },
    { key: 'learn', label: c.learn, to: '/lessons/practical', c: 'var(--tb-violet)', d: 'var(--tb-violet-d)', glyph: <span lang="ar">أ</span> },
  ];

  if (loading) return <div className="tb"><div className="tb-loading">…</div></div>;

  return (
    <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <div className="tb-top">
        <Link to="/account" className="tb-me tb-press" aria-label={name ?? 'Me'}>
          <CharacterAvatar id={avatarId} size={56} />
        </Link>
        <div className="tb-stars tb-press" role="status" aria-label={c.stars(stars)}>
          {[0, 1, 2, 3, 4].map((i) => <StarIcon key={i} on={i < stars} />)}
        </div>
        <Link to="/progress" className="tb-round tb-press" aria-label={c.grown}><GearIcon /></Link>
      </div>

      <div className="tb-hero">
        <button type="button" onClick={() => speakInLanguage(c.hi(name), language)} aria-label={c.hi(name)} style={{ background: 'none', border: 0, padding: 0 }}>
          <CharacterAvatar id="hudi" state="cheer" size={124} />
        </button>
        <Link to={next ? `/lessons/letters/${next.orderIndex}` : '/lessons/letters'} className="tb-play" onClick={playTap}>
          <span className="tb-play-dot"><PlayIcon /></span>
          <span>{c.playWith}{next && <small>{next.sublabel ?? c.letter(next.orderIndex)}</small>}</span>
        </Link>
      </div>

      <div className="tb-tiles">
        {tiles.map((t) => {
          const body = (
            <>
              <Hear text={t.label} lang={language} />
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
      <div className="tb-row">
        {todays.map((l, i) => {
          const open = canOpen(l);
          return (
            <div key={l.id}>
              <Link
                to={open ? `/lessons/letters/${l.orderIndex}` : '/pricing'}
                className="tb-bubble tb-press"
                style={{ '--c': BUBBLE_COLORS[i % 4] }}
                aria-label={`${c.letter(l.orderIndex)} ${l.sublabel ?? ''}`}
              >
                <span lang="ar">{primaryGlyph(l.label ?? '')}</span>
                {done.has(l.id) && <StarIcon on className="tb-tick" />}
                {!open && <span className="tb-lockbadge"><LockIcon /></span>}
              </Link>
              <span className="tb-cap">{l.sublabel ?? c.letter(l.orderIndex)}</span>
            </div>
          );
        })}
        {next && (
          <div>
            <Link to={`/lessons/letters/${next.orderIndex}`} className="tb-bubble tb-press" style={{ '--c': BUBBLE_COLORS[3] }} aria-label={`${c.song} ${next.sublabel ?? ''}`}>
              <NoteIcon />
            </Link>
            <span className="tb-cap">{c.song}</span>
          </div>
        )}
      </div>
    </div>
  );
}
