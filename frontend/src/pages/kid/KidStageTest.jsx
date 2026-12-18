// Stage test in Design B (bubbly toy box). Route: /play/letters/stage/:stageNo/test
// Same rules as the classic test (/lessons/letters/stage/:n/test): Hudi asks for each
// letter of the stage; a letter found on the first try counts; PASS_RATIO (60%) passes,
// which earns the stage sticker, opens the next stage and unlocks the certificate.
import { useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import CharacterAvatar from '../../components/characters/CharacterAvatar.jsx';
import AnimalArt, { hasArt } from '../../components/animals/AnimalArt.jsx';
import FindLetterGame from '../../components/FindLetterGame.jsx';
import Confetti from '../../components/Confetti.jsx';
import { StarIcon } from '../../components/kid/KidIcons.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useAudio from '../../hooks/useAudio.js';
import useLetterStages from '../../hooks/useLetterStages.js';
import { awardSticker } from '../../lib/content.js';
import { firstWord, findLetterTexts, FIND_OK_TEXT, shuffled } from '../../lib/contentHelpers.js';
import { interpolate as fill } from '../../lib/i18n/translations.js';
import { LETTER_STAGES, PASS_RATIO, letterItem, stageLetterRows, stageOpen, stageStickerId } from '../../lib/letterStages.js';
import { playCelebration, playTap } from '../../lib/sounds.js';
import '../../styles/toybox.css';

const BACK = { en: 'Back', ms: 'Kembali', ar: 'رجوع' };
const HEAR = { en: 'Hear Hudi again', ms: 'Dengar Hudi lagi', ar: 'اسمع هُدهُد مرة أخرى' };

export default function KidStageTest() {
  const { stageNo } = useParams();
  const { isAdmin } = useAuth();
  const { language, t } = useLanguage();
  const st = t('interactive.letters.stages');
  const audio = useAudio();
  const { rows, passed, setPassed, loading, activeChild } = useLetterStages();
  const stage = LETTER_STAGES.find((s) => s.n === Number(stageNo));
  const [attempt, setAttempt] = useState(0);
  const [idx, setIdx] = useState(0);
  const [roundDone, setRoundDone] = useState(false);
  const [results, setResults] = useState([]); // true = found on first try, per round
  const [result, setResult] = useState(null); // null | { ok, n, pass }
  const [error, setError] = useState('');
  const firstTryRef = useRef(0);

  const items = useMemo(() => (stage ? stageLetterRows(rows, stage).map((r) => letterItem(r, language)) : []), [rows, stage, language]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const order = useMemo(() => shuffled(items), [items, attempt]);

  const dir = language === 'ar' ? 'rtl' : 'ltr';
  if (!stage) return <Navigate to="/play/letters" replace />;
  if (loading) return <div className="tb"><div className="tb-loading">…</div></div>;
  if (!stageOpen(stage.n, passed, isAdmin()) || items.length < 3) return <Navigate to="/play/letters" replace />;

  const voiceLang = ['ms', 'ar'].includes(language) ? language : 'en';
  const current = order[idx];
  const last = idx === order.length - 1;

  async function finish() {
    const ok = firstTryRef.current;
    const n = order.length;
    const pass = ok / n >= PASS_RATIO;
    setResult({ ok, n, pass });
    if (!pass) return;
    playCelebration();
    if (!activeChild) return;
    try {
      await awardSticker(activeChild.id, stageStickerId(stage.n));
      setPassed((p) => (p.includes(stage.n) ? p : [...p, stage.n]));
    } catch (err) {
      setError(err.message);
    }
  }

  function next() {
    playTap();
    if (last) return finish();
    setIdx((i) => i + 1);
    setRoundDone(false);
  }

  function retry() {
    playTap();
    firstTryRef.current = 0;
    setResults([]);
    setIdx(0);
    setRoundDone(false);
    setResult(null);
    setAttempt((a) => a + 1);
  }

  const top = (
    <div className="tb-top">
      <Link to="/play/letters" className="tb-round tb-press" aria-label={BACK[language] ?? BACK.en}>
        <svg viewBox="0 0 24 24" aria-hidden="true" style={language === 'ar' ? { transform: 'scaleX(-1)' } : undefined}>
          <path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      <h1 className="tb-title">{fill(st.label, { n: stage.n })}</h1>
      <span style={{ width: 52 }} />
    </div>
  );

  if (result) {
    const lastStage = stage.n === LETTER_STAGES.length;
    return (
      <div className="tb" dir={dir}>
        <Confetti active={result.pass} />
        {top}
        <div className="tb-win">
          {result.pass && <StarIcon on className="tb-bigstar" />}
          <CharacterAvatar id="hudi" state={result.pass ? 'cheer' : 'think'} size={140} />
          <p className="tb-wintext">{result.pass ? fill(st.testPassTitle, { n: stage.n }) : st.testRetryTitle}</p>
          <p className="tb-help tb-help-sm" style={{ marginTop: 6 }}>
            {result.pass
              ? fill(lastStage ? st.testPassBodyLast : st.testPassBody, { ok: result.ok, n: result.n, next: stage.n + 1 })
              : fill(st.testRetryBody, { ok: result.ok, n: result.n })}
          </p>
        </div>
        <div className="tb-score" aria-label={`${result.ok} / ${result.n}`}>
          {order.map((l, i) => (
            <span key={l.id} className={`tb-scorechip${results[i] ? ' is-ok' : ''}`}>
              <span lang="ar">{l.glyph}</span>
              {results[i] && <StarIcon on className="tb-tick" />}
            </span>
          ))}
        </div>
        {error && <p className="tb-tray-note">{error}</p>}
        {result.pass && !activeChild && <p className="tb-tray-note">{st.needChild}</p>}
        {result.pass ? (
          <>
            <Link to={`/lessons/letters/stage/${stage.n}/print/certificate`} className="tb-test tb-press">{st.viewCertificate}</Link>
            <Link to="/play/letters" className="tb-ghost tb-press" style={{ marginTop: 14 }}>{st.backToStages}</Link>
          </>
        ) : (
          <>
            <button type="button" className="tb-test tb-press tb-next" onClick={retry}>{st.testRetry}</button>
            <Link to="/play/letters" className="tb-ghost tb-press" style={{ marginTop: 14 }}>{st.backToStages}</Link>
          </>
        )}
      </div>
    );
  }

  const d = current.row.data;
  const findTexts = findLetterTexts(d);
  const wordAr = firstWord(d.main_word);

  return (
    <div className="tb" dir={dir}>
      {top}
      <ol className="tb-dots" aria-label={fill(st.testRound, { i: idx + 1, n: order.length })}>
        {order.map((l, i) => (
          <li key={l.id} className={i < idx ? 'is-done' : i === idx ? 'is-now' : ''} style={{ '--c': 'var(--tb-pink)' }}>
            {i < idx && results[i] ? <StarIcon on className="tb-dotstar" /> : null}
          </li>
        ))}
      </ol>
      <p className="tb-steplabel tb-steplabel-now">{fill(st.testRound, { i: idx + 1, n: order.length })}</p>

      <div className="tb-stage" style={{ '--c': 'var(--tb-violet)' }}>
        <div className="tb-canvas tb-block tb-find">
          <FindLetterGame
            key={`${attempt}-${current.id}`}
            target={{ id: current.id, glyph: current.glyph }}
            others={items.filter((o) => o.id !== current.id).map((o) => ({ id: o.id, glyph: o.glyph }))}
            picture={hasArt(current.art) ? <AnimalArt name={current.art} size={80} /> : current.emoji}
            word={wordAr}
            audio={audio}
            ids={{ ask: `FIND.${current.id}.ask.${voiceLang}`, wrong: `FIND.${current.id}.wrong.${voiceLang}`, ok: `FIND.ok.${voiceLang}` }}
            text={{ ask: findTexts.ask[voiceLang], wrong: findTexts.wrong[voiceLang], ok: FIND_OK_TEXT[voiceLang], hearAgain: HEAR[language] ?? HEAR.en, comingSoon: '' }}
            onWin={({ mistakes }) => {
              if (mistakes === 0) firstTryRef.current += 1;
              setResults((r) => { const c = [...r]; c[idx] = mistakes === 0; return c; });
              setRoundDone(true);
            }}
            variant="toybox"
          />
        </div>
      </div>

      <button type="button" className="tb-test tb-press tb-next" disabled={!roundDone} onClick={next}>
        {last ? st.testFinish : st.testNext}
      </button>
    </div>
  );
}
