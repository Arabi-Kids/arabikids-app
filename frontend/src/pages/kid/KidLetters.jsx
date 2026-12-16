// Letters in Design B (bubbly toy box). Route: /play/letters
// The 4 letter stages as candy "trays" of letter bubbles. Same rules as the
// classic hub: stage opens when the previous test is passed; paid letters need a plan.
import { Link } from 'react-router-dom';
import CharacterAvatar from '../../components/characters/CharacterAvatar.jsx';
import { StarIcon, LockIcon, SpeakerIcon } from '../../components/kid/KidIcons.jsx';
import useLetterStages from '../../hooks/useLetterStages.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { LETTER_STAGES, stageLetterRows, stageOpen } from '../../lib/letterStages.js';
import { primaryGlyph } from '../../lib/contentHelpers.js';
import { speakInLanguage } from '../../lib/speech.js';
import { playTap } from '../../lib/sounds.js';
import '../../styles/toybox.css';

const STAGE_COLORS = [
  { c: 'var(--tb-pink)', d: 'var(--tb-pink-d)' },
  { c: 'var(--tb-teal)', d: 'var(--tb-teal-d)' },
  { c: 'var(--tb-violet)', d: 'var(--tb-violet-d)' },
  { c: 'var(--tb-gold)', d: 'var(--tb-gold-d)' },
];
const COPY = {
  en: { title: 'Letters', back: 'Back', test: 'Play the test!', passed: 'Passed!', hi: "Tap a letter to play with Hudi!", locked: (n) => `Pass test ${n} first`, plan: 'Grown-ups: get a plan', stage: (n) => `Stage ${n}` },
  ms: { title: 'Huruf', back: 'Kembali', test: 'Main ujian!', passed: 'Lulus!', hi: 'Tekan satu huruf untuk main dengan Hudi!', locked: (n) => `Lulus ujian ${n} dahulu`, plan: 'Orang dewasa: dapatkan pelan', stage: (n) => `Peringkat ${n}` },
  ar: { title: 'الحروف', back: 'رجوع', test: 'العب الاختبار!', passed: 'نجحت!', hi: 'اضغط على حرف لتلعب مع هُدهُد!', locked: (n) => `انجح في اختبار ${n} أولًا`, plan: 'للكبار: اشترك', stage: (n) => `المرحلة ${n}` },
};

export default function KidLetters() {
  const { language, t } = useLanguage();
  const c = COPY[language] ?? COPY.en;
  const names = t('interactive.letters.stages.names') ?? {};
  const { isPaid, isAdmin } = useAuth();
  const { index, completed, passed, loading } = useLetterStages();
  const entitled = isPaid() || isAdmin();
  const done = new Set(completed);

  if (loading) return <div className="tb"><div className="tb-loading">…</div></div>;

  return (
    <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <div className="tb-top">
        <Link to="/play" className="tb-round tb-press" aria-label={c.back}>
          <svg viewBox="0 0 24 24" aria-hidden="true" style={language === 'ar' ? { transform: 'scaleX(-1)' } : undefined}>
            <path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <h1 className="tb-title">{c.title}</h1>
        <button type="button" className="tb-round tb-press" aria-label={c.hi} onClick={() => speakInLanguage(c.hi, language)}>
          <SpeakerIcon />
        </button>
      </div>

      <div className="tb-guide">
        <CharacterAvatar id="hudi" state="point" size={92} />
        <p className="tb-bubbletalk">{c.hi}</p>
      </div>

      {LETTER_STAGES.map((stage, i) => {
        const letters = stageLetterRows(index, stage);
        const open = stageOpen(stage.n, passed, isAdmin());
        const isPassed = passed.includes(stage.n);
        const doneHere = letters.filter((l) => done.has(l.id)).length;
        const allDone = letters.length > 0 && doneHere === letters.length;
        const pct = letters.length ? (doneHere / letters.length) * 100 : 0;
        const col = STAGE_COLORS[i % 4];
        return (
          <section key={stage.n} className={`tb-tray${open ? '' : ' is-locked'}`} style={{ '--c': col.c, '--d': col.d }}>
            <header className="tb-tray-head">
              <span className="tb-tray-no">{stage.n}</span>
              <span className="tb-tray-name">{names[stage.n] ?? c.stage(stage.n)}</span>
              {isPassed && <span className="tb-chip"><StarIcon on className="tb-chip-star" />{c.passed}</span>}
            </header>
            <div className="tb-meter" aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
            <div className="tb-letters" dir="rtl">
              {letters.map((l) => {
                const canPlay = open && (l.isFree || entitled);
                return (
                  <Link
                    key={l.id}
                    to={canPlay ? `/lessons/letters/${l.orderIndex}` : open ? '/pricing' : '#'}
                    onClick={(e) => (canPlay ? playTap() : !open && e.preventDefault())}
                    className={`tb-letter tb-press${done.has(l.id) ? ' is-done' : ''}`}
                    aria-label={`${l.sublabel ?? ''} ${l.orderIndex}`}
                    aria-disabled={!canPlay || undefined}
                  >
                    <span lang="ar">{primaryGlyph(l.data?.letter ?? l.label ?? '')}</span>
                    {done.has(l.id) && <StarIcon on className="tb-tick" />}
                    {!canPlay && <span className="tb-lockbadge"><LockIcon /></span>}
                  </Link>
                );
              })}
            </div>
            {!open && <p className="tb-tray-note">{c.locked(stage.n - 1)}</p>}
            {open && !entitled && letters.length > 0 && letters.every((l) => !l.isFree) && <Link to="/pricing" className="tb-tray-note">{c.plan}</Link>}
            {open && allDone && !isPassed && (
              <Link to={`/lessons/letters/stage/${stage.n}/test`} className="tb-test tb-press" onClick={playTap}>{c.test}</Link>
            )}
          </section>
        );
      })}
    </div>
  );
}
