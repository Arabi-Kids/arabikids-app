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
import PickPictureGame from '../../components/kid/PickPictureGame.jsx';
import ListenPickGame from '../../components/kid/ListenPickGame.jsx';
import SongPlaylist from '../../components/kid/SongPlaylist.jsx';
import { updateMissed } from '../../lib/missedLetters.js';
import { letterSongUrl } from '../../lib/letterSongs.js';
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
const X = {
  en: { hearName: 'Listen! Which letter is it?', hearVowel: 'Listen! Which sound is it?', pick: 'Which picture starts with this letter?', practiceMissed: 'Practise the missed letters', practicing: 'Practice: no score, just play!', ready: "I'm ready! Take the test", songs: 'Sing the stage songs', stop: 'Stop' },
  ms: { hearName: 'Dengar! Huruf yang mana?', hearVowel: 'Dengar! Bunyi yang mana?', pick: 'Gambar mana bermula dengan huruf ini?', practiceMissed: 'Latih huruf yang terlepas', practicing: 'Latihan: tiada markah, main saja!', ready: 'Saya sedia! Ambil ujian', songs: 'Nyanyi lagu peringkat', stop: 'Henti' },
  ar: { hearName: 'استمع! أيّ حرف هذا؟', hearVowel: 'استمع! أيّ صوت هذا؟', pick: 'أيّ صورة تبدأ بهذا الحرف؟', practiceMissed: 'تدرّب على الحروف الفائتة', practicing: 'تدريب: بلا درجات، فقط العب!', ready: 'أنا مستعد! ابدأ الاختبار', songs: 'غنِّ أناشيد المرحلة', stop: 'إيقاف' },
};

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
  const [practice, setPractice] = useState(null); // null | missed letter ids (practice round, never scored)
  const firstTryRef = useRef(0);
  const x = X[language] ?? X.en;

  const items = useMemo(() => (stage ? stageLetterRows(rows, stage).map((r) => letterItem(r, language)) : []), [rows, stage, language]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // Mixed questions: rounds alternate between "find the letter" and "pick the picture".
  const order = useMemo(() => {
    const pool = practice ? items.filter((i) => practice.includes(i.id)) : items;
    // Four kinds take turns: find the letter, pick the picture, hear the
    // letter's name, hear the short vowel. A kind whose picture or voice clip
    // is missing falls back to "find".
    const KINDS = ['find', 'picture', 'name', 'vowel'];
    return shuffled(pool).map((it, i) => {
      const kind = KINDS[i % 4];
      if (kind === 'picture' && !(hasArt(it.art) || it.emoji !== '❔')) return { ...it, kind: 'find' };
      return { ...it, kind };
    });
  }, [items, attempt, practice]); // eslint-disable-line react-hooks/exhaustive-deps

  const dir = language === 'ar' ? 'rtl' : 'ltr';
  if (!stage) return <Navigate to="/play/letters" replace />;
  if (loading) return <div className="tb"><div className="tb-loading">…</div></div>;
  if (!stageOpen(stage.n, passed, isAdmin()) || items.length < 3) return <Navigate to="/play/letters" replace />;

  const voiceLang = ['ms', 'ar'].includes(language) ? language : 'en';
  const current = order[idx];
  const last = idx === order.length - 1;

  async function finish() {
    if (practice) {
      setResult({ practice: true });
      return;
    }
    updateMissed(activeChild?.id, order.filter((_, i) => !results[i]).map((l) => l.id), order.filter((_, i) => results[i]).map((l) => l.id));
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

  function startPractice() {
    playTap();
    setPractice(order.filter((_, i) => !results[i]).map((l) => l.id));
    firstTryRef.current = 0;
    setResults([]);
    setIdx(0);
    setRoundDone(false);
    setResult(null);
    setAttempt((a) => a + 1);
  }

  function retry() {
    playTap();
    setPractice(null);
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

  if (result?.practice) {
    return (
      <div className="tb" dir={dir}>
        {top}
        <div className="tb-win">
          <CharacterAvatar id="hudi" state="cheer" size={150} />
          <p className="tb-wintext">{FIND_OK_TEXT[voiceLang]}</p>
        </div>
        <button type="button" className="tb-test tb-press tb-next" onClick={retry}>{x.ready}</button>
        <Link to="/play/letters" className="tb-ghost tb-press" style={{ marginTop: 14 }}>{st.backToStages}</Link>
      </div>
    );
  }

  if (result) {
    const songs = stageLetterRows(rows, stage).map((r) => ({ src: letterSongUrl(r.orderIndex, language), glyph: letterItem(r, language).glyph })).filter((x) => x.src);
    const missedAny = results.some((r) => !r);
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
        {result.pass && songs.length > 0 && <SongPlaylist songs={songs} label={x.songs} stopLabel={x.stop} />}
        {result.pass ? (
          <>
            <Link to={`/lessons/letters/stage/${stage.n}/print/certificate`} className="tb-test tb-press">{st.viewCertificate}</Link>
            <Link to="/play/letters" className="tb-ghost tb-press" style={{ marginTop: 14 }}>{st.backToStages}</Link>
          </>
        ) : (
          <>
            {missedAny && <button type="button" className="tb-test tb-press tb-next" onClick={startPractice}>{x.practiceMissed}</button>}
            <button type="button" className={missedAny ? 'tb-ghost tb-press tb-next' : 'tb-test tb-press tb-next'} style={missedAny ? { marginTop: 14 } : undefined} onClick={retry}>{st.testRetry}</button>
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
      {practice && <p className="tb-practice">{x.practicing}</p>}

      <div className="tb-stage" style={{ '--c': 'var(--tb-violet)' }}>
        {(current.kind === 'name' || current.kind === 'vowel') && audio.has(current.kind === 'name' ? `${current.id}.name.ar` : `${current.id}.fatha.ar`) ? (
          <div className="tb-canvas tb-block">
            <ListenPickGame
              key={`${attempt}-${current.id}-${current.kind}`}
              mode={current.kind}
              target={current}
              others={items.filter((o) => o.id !== current.id)}
              audio={audio}
              prompt={current.kind === 'name' ? x.hearName : x.hearVowel}
              hearLabel={HEAR[language] ?? HEAR.en}
              onWin={({ mistakes }) => {
                if (mistakes === 0) firstTryRef.current += 1;
                setResults((r) => { const c = [...r]; c[idx] = mistakes === 0; return c; });
                setRoundDone(true);
              }}
            />
          </div>
        ) : current.kind === 'picture' ? (
          <div className="tb-canvas tb-block">
            <PickPictureGame
              key={`${attempt}-${current.id}-p`}
              target={current}
              others={items.filter((o) => o.id !== current.id)}
              prompt={x.pick}
              audio={audio}
              onWin={({ mistakes }) => {
              if (mistakes === 0) firstTryRef.current += 1;
              setResults((r) => { const c = [...r]; c[idx] = mistakes === 0; return c; });
              setRoundDone(true);
            }}
            />
          </div>
        ) : (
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
        )}
      </div>

      <button type="button" className="tb-test tb-press tb-next" disabled={!roundDone} onClick={next}>
        {last ? st.testFinish : st.testNext}
      </button>
    </div>
  );
}
