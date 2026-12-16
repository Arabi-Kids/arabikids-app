// One letter in Design B (bubbly toy box). Route: /play/letters/:letterNo
// Four short stops, one at a time: Meet -> Trace -> Find -> Sing, then a star.
// The full classic lesson stays at /lessons/letters/:letterNo.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CharacterAvatar from '../../components/characters/CharacterAvatar.jsx';
import AnimalArt, { LETTER_ART, hasArt } from '../../components/animals/AnimalArt.jsx';
import LetterTraceCanvas from '../../components/LetterTraceCanvas.jsx';
import FindLetterGame from '../../components/FindLetterGame.jsx';
import Confetti from '../../components/Confetti.jsx';
import { StarIcon, SpeakerIcon, NoteIcon, PlayIcon } from '../../components/kid/KidIcons.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useActiveChild } from '../../context/ActiveChildContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useAudio from '../../hooks/useAudio.js';
import { getLetterBundle, getContentItems, completeContentItem, awardSticker, listStickers } from '../../lib/content.js';
import { LETTER_STAGES, stageOfLetter, stageOpen, stageStickerId } from '../../lib/letterStages.js';
import { firstWord, primaryGlyph, arabicWords, findLetterTexts, FIND_OK_TEXT } from '../../lib/contentHelpers.js';
import { LETTER_PICTURE_EMOJI } from '../../lib/letterPictures.js';
import { letterSongUrl } from '../../lib/letterSongs.js';
import { duckMusic, unduckMusic } from '../../lib/music.js';
import { playTap, playCelebration } from '../../lib/sounds.js';
import '../../styles/toybox.css';

const COUNT = 28;
const pad = (n) => String(n).padStart(2, '0');
const COPY = {
  en: { meet: 'Meet', trace: 'Trace', find: 'Find', sing: 'Sing', next: 'Next', back: 'Back', tapLetter: 'Tap me to hear my name!', hearAgain: 'Hear Hudi again', traceHelp: 'Draw over me with your finger!', singHelp: 'Sing my song with Hudi!', play: 'Play song', stop: 'Stop', done: 'You earned a star!', nextLetter: 'Next letter', again: 'Play again', letters: 'All letters', locked: 'This letter needs a plan. Ask a grown-up!', plan: 'For grown-ups', loading: '…' },
  ms: { meet: 'Kenal', trace: 'Surih', find: 'Cari', sing: 'Nyanyi', next: 'Seterusnya', back: 'Kembali', tapLetter: 'Tekan saya untuk dengar nama saya!', hearAgain: 'Dengar Hudi lagi', traceHelp: 'Lukis atas saya dengan jari!', singHelp: 'Nyanyi lagu saya bersama Hudi!', play: 'Main lagu', stop: 'Henti', done: 'Kamu dapat bintang!', nextLetter: 'Huruf seterusnya', again: 'Main lagi', letters: 'Semua huruf', locked: 'Huruf ini perlukan pelan. Tanya orang dewasa!', plan: 'Untuk orang dewasa', loading: '…' },
  ar: { meet: 'تعرَّف', trace: 'ارسم', find: 'ابحث', sing: 'غنِّ', next: 'التالي', back: 'رجوع', tapLetter: 'اضغط عليّ لتسمع اسمي!', hearAgain: 'اسمع هُدهُد مرة أخرى', traceHelp: 'ارسمني بإصبعك!', singHelp: 'غنِّ أنشودتي مع هُدهُد!', play: 'شغّل الأنشودة', stop: 'إيقاف', done: 'ربحت نجمة!', nextLetter: 'الحرف التالي', again: 'العب مرة أخرى', letters: 'كل الحروف', locked: 'هذا الحرف يحتاج اشتراكًا. اسأل أحد الكبار!', plan: 'للكبار', loading: '…' },
};
const STOP_COLORS = ['var(--tb-pink)', 'var(--tb-sky)', 'var(--tb-green)', 'var(--tb-gold)'];

function meaningOf(d, language) {
  if (language === 'ar') return arabicWords(d.main_word).join(' / ');
  return language === 'ms' ? d.malay : d.english;
}

function SongPlayer({ src, c }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => { ref.current?.pause(); unduckMusic(); }, []);
  function toggle() {
    playTap();
    let a = ref.current;
    if (playing && a) return a.pause();
    if (!a) {
      a = new Audio(src);
      ref.current = a;
      a.addEventListener('playing', () => { setPlaying(true); duckMusic(0); });
      for (const ev of ['ended', 'pause', 'error']) a.addEventListener(ev, () => { setPlaying(false); unduckMusic(); });
    }
    a.currentTime = 0;
    a.play().catch(() => setPlaying(false));
  }
  return (
    <button type="button" className={`tb-sing tb-press${playing ? ' is-on' : ''}`} onClick={toggle}>
      <span className="tb-play-dot">{playing ? <span className="tb-stopsq" /> : <PlayIcon />}</span>
      {playing ? c.stop : c.play}
    </button>
  );
}

export default function KidLetter() {
  const { letterNo } = useParams();
  const navigate = useNavigate();
  const { isPaid, isAdmin } = useAuth();
  const { activeChild } = useActiveChild();
  const { language } = useLanguage();
  const c = COPY[language] ?? COPY.en;
  const audio = useAudio();
  const n = Math.min(COUNT, Math.max(1, Number(letterNo) || 1));
  const letterId = `L${pad(n)}`;
  const voiceLang = ['ms', 'ar'].includes(language) ? language : 'en';

  const [bundle, setBundle] = useState(null);
  const [pool, setPool] = useState([]);
  const [state, setState] = useState('loading'); // loading | ok | locked
  const [step, setStep] = useState(0);
  const [found, setFound] = useState(false);
  const [finished, setFinished] = useState(false);

  // Stages 2-4 open only after the previous stage test (admins always can).
  useEffect(() => {
    if (!activeChild || isAdmin() || stageOfLetter(n).n === 1) return;
    listStickers(activeChild.id)
      .then((s) => {
        const ids = new Set(s.map((x) => x.stickerId));
        const passed = LETTER_STAGES.filter((st) => ids.has(stageStickerId(st.n))).map((st) => st.n);
        if (!stageOpen(stageOfLetter(n).n, passed)) navigate('/play/letters', { replace: true });
      })
      .catch(() => {});
  }, [activeChild?.id, n]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    setStep(0);
    setFound(false);
    setFinished(false);
    (async () => {
      const b = await getLetterBundle(letterId).catch(() => ({ letter: null }));
      if (cancelled) return;
      if (!b.letter) return setState('locked');
      setBundle(b);
      const all = await getContentItems({ kind: 'letter' }).catch(() => []);
      if (cancelled) return;
      setPool(all.filter((p) => p.id !== letterId).map((p) => ({ id: p.id, glyph: primaryGlyph(p.data.letter) })));
      setState('ok');
    })();
    return () => { cancelled = true; };
  }, [letterId]);

  function hear(id, text) {
    playTap();
    audio.unlock();
    audio.play(id, { fallbackText: text });
  }

  async function finish() {
    setFinished(true);
    playCelebration();
    if (!activeChild) return;
    await completeContentItem({ childId: activeChild.id, itemId: letterId }).catch(() => {});
    awardSticker(activeChild.id, `letter-${letterId}`).catch(() => {});
  }

  const top = (title) => (
    <div className="tb-top">
      <Link to="/play/letters" className="tb-round tb-press" aria-label={c.back}>
        <svg viewBox="0 0 24 24" aria-hidden="true" style={language === 'ar' ? { transform: 'scaleX(-1)' } : undefined}>
          <path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      <h1 className="tb-title">{title}</h1>
      <span style={{ width: 52 }} />
    </div>
  );

  if (state === 'loading') return <div className="tb"><div className="tb-loading">{c.loading}</div></div>;
  if (state === 'locked') {
    return (
      <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        {top('')}
        <div className="tb-guide"><CharacterAvatar id="hudi" state="think" size={110} /><p className="tb-bubbletalk">{c.locked}</p></div>
        <Link to={isPaid() ? '/play/letters' : '/pricing'} className="tb-test tb-press">{c.plan}</Link>
      </div>
    );
  }

  const d = bundle.letter.data;
  const glyph = primaryGlyph(d.letter);
  const name = language === 'ar' ? d.name_ar : d.name_say;
  const wordAr = firstWord(d.main_word);
  const meaning = meaningOf(d, language);
  const art = LETTER_ART[letterId]?.[0];
  const picture = hasArt(art) ? <AnimalArt name={art} size={120} /> : <span className="tb-emoji">{LETTER_PICTURE_EMOJI[letterId] ?? '❔'}</span>;
  const findTexts = findLetterTexts(d);
  const song = letterSongUrl(n, language);
  const stops = [
    { key: 'meet', label: c.meet },
    { key: 'trace', label: c.trace },
    ...(pool.length >= 3 ? [{ key: 'find', label: c.find }] : []),
    ...(song ? [{ key: 'sing', label: c.sing }] : []),
  ];
  const cur = stops[step]?.key;
  const last = step === stops.length - 1;
  const canNext = cur !== 'find' || found;

  if (finished) {
    return (
      <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <Confetti active />
        {top(name)}
        <div className="tb-win">
          <StarIcon on className="tb-bigstar" />
          <CharacterAvatar id="hudi" state="cheer" size={150} />
          <p className="tb-wintext">{c.done}</p>
        </div>
        {n < COUNT && <Link to={`/play/letters/${n + 1}`} className="tb-test tb-press" onClick={playTap}>{c.nextLetter}</Link>}
        <div className="tb-two">
          <button type="button" className="tb-ghost tb-press" onClick={() => { setFinished(false); setStep(0); setFound(false); }}>{c.again}</button>
          <Link to="/play/letters" className="tb-ghost tb-press">{c.letters}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      {top(name)}

      <ol className="tb-steps" aria-label="steps">
        {stops.map((s, i) => (
          <li key={s.key} className={i < step ? 'is-done' : i === step ? 'is-now' : ''} style={{ '--c': STOP_COLORS[i % 4] }}>
            <span className="tb-stepdot">{i < step ? <StarIcon on className="tb-stepstar" /> : i + 1}</span>
            <span className="tb-steplabel">{s.label}</span>
          </li>
        ))}
      </ol>

      <div className="tb-stage" style={{ '--c': STOP_COLORS[step % 4] }}>
        {cur === 'meet' && (
          <>
            <button type="button" className="tb-biglet tb-press" onClick={() => hear(`${letterId}.name.ar`, d.name_ar)} aria-label={name}>
              <span lang="ar">{glyph}</span>
              <span className="tb-hear is-static"><SpeakerIcon /></span>
            </button>
            <p className="tb-help">{c.tapLetter}</p>
            <button type="button" className="tb-pic tb-press" onClick={() => hear(`${letterId}.word.ar`, wordAr)}>
              {picture}
              <span className="tb-picwords"><span lang="ar" dir="rtl">{wordAr}</span><small>{meaning}</small></span>
              <span className="tb-hear is-static"><SpeakerIcon /></span>
            </button>
          </>
        )}
        {cur === 'trace' && (
          <>
            <p className="tb-help">{c.traceHelp}</p>
            <div className="tb-canvas"><LetterTraceCanvas letter={glyph} width={300} /></div>
          </>
        )}
        {cur === 'find' && (
          <div className="tb-canvas tb-find">
            <FindLetterGame
              target={{ id: letterId, glyph }}
              others={pool}
              picture={hasArt(art) ? <AnimalArt name={art} size={80} /> : LETTER_PICTURE_EMOJI[letterId] ?? '❔'}
              word={wordAr}
              audio={audio}
              ids={{ ask: `FIND.${letterId}.ask.${voiceLang}`, wrong: `FIND.${letterId}.wrong.${voiceLang}`, ok: `FIND.ok.${voiceLang}` }}
              text={{ ask: findTexts.ask[voiceLang], wrong: findTexts.wrong[voiceLang], ok: FIND_OK_TEXT[voiceLang], hearAgain: c.hearAgain, comingSoon: '' }}
              onWin={() => setFound(true)}
              variant="toybox"
            />
          </div>
        )}
        {cur === 'sing' && (
          <>
            <div className="tb-guide tb-guide-center">
              <CharacterAvatar id="hudi" state="talk" size={120} />
              <span className="tb-notebig"><NoteIcon /></span>
            </div>
            <p className="tb-help">{c.singHelp}</p>
            <SongPlayer key={song} src={song} c={c} />
          </>
        )}
      </div>

      <button
        type="button"
        className="tb-test tb-press tb-next"
        disabled={!canNext}
        onClick={() => { playTap(); last ? finish() : setStep(step + 1); }}
      >
        {last ? <><StarIcon on className="tb-chip-star" /> {c.next}</> : c.next}
      </button>
    </div>
  );
}
