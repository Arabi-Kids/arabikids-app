// One letter in Design B (bubbly toy box). Route: /play/letters/:letterNo
// Same syllabus as the classic lesson (/lessons/letters/:letterNo), one stop at a time:
// Hello -> Meet -> Vowels -> Chant -> Positions -> Sentence -> Trace -> Say -> Find
// -> Match (every 3rd letter) -> Sing, then a star. Stops without content are skipped.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import CharacterAvatar from '../../components/characters/CharacterAvatar.jsx';
import CharacterIntro from '../../components/characters/CharacterIntro.jsx';
import SpeechBubble, { useWordHighlight } from '../../components/characters/SpeechBubble.jsx';
import AnimalArt, { LETTER_ART, hasArt } from '../../components/animals/AnimalArt.jsx';
import LetterTraceCanvas from '../../components/LetterTraceCanvas.jsx';
import PronunciationCheck from '../../components/PronunciationCheck.jsx';
import TapMatchGame from '../../components/games/TapMatchGame.jsx';
import FindLetterGame from '../../components/FindLetterGame.jsx';
import Confetti from '../../components/Confetti.jsx';
import { StarIcon, SpeakerIcon, NoteIcon, PlayIcon } from '../../components/kid/KidIcons.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useActiveChild } from '../../context/ActiveChildContext.jsx';
import DailyLimitScreen from '../../components/kid/DailyLimitScreen.jsx';
import { startActivity } from '../../lib/dailyLimit.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useAudio from '../../hooks/useAudio.js';
import {
  getLetterBundle, getContentItems, awardSticker, listStickers, listSeenIntroIds, markIntroSeen,
} from '../../lib/content.js';
import { LETTER_STAGES, stageOfLetter, stageOpen, stageStickerId } from '../../lib/letterStages.js';
import {
  firstWord, primaryGlyph, arabicWords, findLetterTexts, FIND_OK_TEXT, vowelForms, VOWELS_FROM_LETTER,
  chantText, sentencePattern, highlightClusters,
} from '../../lib/contentHelpers.js';
import { LETTER_PICTURE_EMOJI } from '../../lib/letterPictures.js';
import { positionPicture } from '../../lib/positionPictures.js';
import { characterName } from '../../lib/characters.config.js';
import { letterSongUrl } from '../../lib/letterSongs.js';
import { duckMusic, unduckMusic } from '../../lib/music.js';
import { playTap, playCelebration } from '../../lib/sounds.js';
import { clearMissed } from '../../lib/missedLetters.js';
import { completeActivity, STARS_PER_PACK } from '../../lib/rewards.js';
import PackReveal from '../../components/kid/PackReveal.jsx';
import '../../styles/toybox.css';

const COUNT = 28;
const CHANT_WORD_MS = 420;
const pad = (n) => String(n).padStart(2, '0');
const COPY = {
  en: {
    hello: 'Hello', meet: 'Meet', vowels: 'Sounds', chant: 'Chant', positions: 'In words', sentence: 'Sentence', trace: 'Trace', say: 'Say', find: 'Find', match: 'Match', sing: 'Sing',
    next: 'Next', back: 'Back', tapLetter: 'Tap me to hear my name!', hearAgain: 'Hear Hudi again', traceHelp: 'Draw over me with your finger!', sayHelp: 'Listen, then say it out loud!',
    singHelp: 'Sing my song with Hudi!', play: 'Play song', stop: 'Stop', done: 'You earned a star!', doneAgain: 'Great playing!', toPack: '{n} more stars for a sticker pack', nextLetter: 'Next letter', again: 'Play again', letters: 'All letters',
    locked: 'This letter needs a plan. Ask a grown-up!', plan: 'For grown-ups', loading: '…', home: 'Home', fullLesson: 'Play the whole letter',
  },
  ms: {
    hello: 'Hai', meet: 'Kenal', vowels: 'Bunyi', chant: 'Lagukan', positions: 'Dalam kata', sentence: 'Ayat', trace: 'Surih', say: 'Sebut', find: 'Cari', match: 'Padan', sing: 'Nyanyi',
    next: 'Seterusnya', back: 'Kembali', tapLetter: 'Tekan saya untuk dengar nama saya!', hearAgain: 'Dengar Hudi lagi', traceHelp: 'Lukis atas saya dengan jari!', sayHelp: 'Dengar, kemudian sebut dengan kuat!',
    singHelp: 'Nyanyi lagu saya bersama Hudi!', play: 'Main lagu', stop: 'Henti', done: 'Kamu dapat bintang!', doneAgain: 'Hebatnya!', toPack: '{n} bintang lagi untuk pek pelekat', nextLetter: 'Huruf seterusnya', again: 'Main lagi', letters: 'Semua huruf',
    locked: 'Huruf ini perlukan pelan. Tanya orang dewasa!', plan: 'Untuk orang dewasa', loading: '…', home: 'Laman utama', fullLesson: 'Main seluruh huruf',
  },
  ar: {
    hello: 'مرحبًا', meet: 'تعرَّف', vowels: 'الحركات', chant: 'ردِّد', positions: 'في الكلمات', sentence: 'جملة', trace: 'ارسم', say: 'انطق', find: 'ابحث', match: 'طابِق', sing: 'غنِّ',
    next: 'التالي', back: 'رجوع', tapLetter: 'اضغط عليّ لتسمع اسمي!', hearAgain: 'اسمع هُدهُد مرة أخرى', traceHelp: 'ارسمني بإصبعك!', sayHelp: 'استمع ثم انطقها بصوت عالٍ!',
    singHelp: 'غنِّ أنشودتي مع هُدهُد!', play: 'شغّل الأنشودة', stop: 'إيقاف', done: 'ربحت نجمة!', doneAgain: 'أحسنت اللعب!', toPack: 'باقي {n} نجوم لحزمة ملصقات', nextLetter: 'الحرف التالي', again: 'العب مرة أخرى', letters: 'كل الحروف',
    locked: 'هذا الحرف يحتاج اشتراكًا. اسأل أحد الكبار!', plan: 'للكبار', loading: '…', home: 'الرئيسية', fullLesson: 'العب الحرف كاملًا',
  },
};
const STOP_COLORS = ['var(--tb-pink)', 'var(--tb-sky)', 'var(--tb-green)', 'var(--tb-gold)', 'var(--tb-violet)', 'var(--tb-orange)', 'var(--tb-teal)'];

function meaningOf(d, language) {
  if (language === 'ar') return arabicWords(d.main_word).join(' · ');
  // "lion (rabbit)" -> "lion · rabbit" (Alif has two picture words);
  // any other note in brackets, e.g. "hoopoe (our mascot)", is dropped.
  const twoWords = arabicWords(d.main_word).length > 1;
  return (language === 'ms' ? d.malay : d.english || '').replace(/\s*\((.+)\)\s*$/, twoWords ? ' · $1' : '');
}
// "أَسَد (lion)" -> "lion"
function gloss(cell) {
  const m = /\(([^)]+)\)/.exec(cell || '');
  return m ? m[1] : '';
}
function PosPicture({ pic, label }) {
  if (pic?.art && hasArt(pic.art)) return <AnimalArt name={pic.art} size={64} />;
  if (pic?.avatar) return <CharacterAvatar id={pic.avatar} state="idle" size={64} />;
  if (pic?.emoji) return <span className="tb-emoji tb-emoji-sm" aria-hidden="true">{pic.emoji}</span>;
  return <span className="tb-pictext">{label}</span>;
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
  // ?stop=find|trace|vowels|sing|... plays just that one stop (a short feed card), then a star.
  const [params] = useSearchParams();
  const single = params.get('stop');
  const navigate = useNavigate();
  const { isPaid, isAdmin } = useAuth();
  const { activeChild } = useActiveChild();
  const { language, t } = useLanguage();
  const c = COPY[language] ?? COPY.en;
  const lc = t('interactive.letters'); // classic lesson text, already in en/ms/ar
  const audio = useAudio();
  const n = Math.min(COUNT, Math.max(1, Number(letterNo) || 1));
  const letterId = `L${pad(n)}`;
  const voiceLang = ['ms', 'ar'].includes(language) ? language : 'en';

  const [bundle, setBundle] = useState(null);
  const [pool, setPool] = useState([]);
  const [hostLines, setHostLines] = useState([]);
  const [seen, setSeen] = useState(false);
  const [gateItems, setGateItems] = useState([]);
  const [state, setState] = useState('loading'); // loading | ok | locked | limit
  const [step, setStep] = useState(0);
  const [found, setFound] = useState(false);
  const [findMistakes, setFindMistakes] = useState(0);
  const [finished, setFinished] = useState(false);
  const [reward, setReward] = useState(null); // { star, stars, pack, stickers } from completeActivity
  const [showPack, setShowPack] = useState(false);
  const [chanting, setChanting] = useState(false);
  const [round, setRound] = useState(0);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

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
    setGateItems([]);
    (async () => {
      const b = await getLetterBundle(letterId).catch(() => ({ letter: null }));
      if (cancelled) return;
      if (!b.letter) return setState('locked');
      if (activeChild && !isPaid() && !isAdmin() && (await startActivity(activeChild.id, letterId)) === 'limit') {
        if (!cancelled) setState('limit');
        return;
      }
      if (cancelled) return;
      setBundle(b);
      const [all, lines, seenIds, gate] = await Promise.all([
        getContentItems({ kind: 'letter' }).catch(() => []),
        getContentItems({ kind: 'host_line' }).catch(() => []),
        activeChild ? listSeenIntroIds(activeChild.id).catch(() => []) : [],
        n % 3 === 0 ? getContentItems({ ids: [n - 2, n - 1, n].map((k) => `L${pad(k)}`) }).catch(() => []) : [],
      ]);
      if (cancelled) return;
      setPool(all.filter((p) => p.id !== letterId).map((p) => ({ id: p.id, glyph: primaryGlyph(p.data.letter) })));
      setHostLines(lines.filter((l) => l.data.character === 'hudi'));
      setSeen(seenIds.includes(`letter-${letterId}`));
      setGateItems(
        gate.filter((i) => i.kind === 'letter').map((i) => ({ id: i.id, arabic: primaryGlyph(i.data.letter), meaning: firstWord(meaningOf(i.data, language)) }))
      );
      setState('ok');
    })();
    return () => { cancelled = true; };
  }, [letterId, activeChild?.id, language]); // eslint-disable-line react-hooks/exhaustive-deps

  const d = bundle?.letter?.data;
  const chant = d ? chantText(d, voiceLang) : '';
  const chantWords = chant.split(/\s+/).filter(Boolean).length;
  const { index: chantIndex } = useWordHighlight(chant, { playing: chanting, durationMs: chantWords * CHANT_WORD_MS, restartKey: round });

  function hear(id, text) {
    playTap();
    audio.unlock();
    audio.play(id, { fallbackText: text });
  }

  function startChant() {
    playTap();
    audio.unlock();
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const clip = audio.has(`${letterId}.chant.${voiceLang}`);
    const runRound = (r) => {
      setRound(r);
      setChanting(true);
      if (clip) {
        audio.play(`${letterId}.chant.${voiceLang}`, { onEnd: () => (r < 2 ? runRound(r + 1) : setChanting(false)) });
      } else {
        if (r === 1) audio.play(`${letterId}.chant.${voiceLang}`, { fallbackText: chant });
        timers.current.push(setTimeout(() => (r < 2 ? runRound(r + 1) : setChanting(false)), chantWords * CHANT_WORD_MS + 500));
      }
    };
    runRound(1);
  }

  async function finish() {
    setFinished(true);
    playCelebration();
    if (isSingle) {
      // A short feed activity: a star, but the letter is only "done" after the whole lesson.
      // Only a clean first-try find takes the letter off the practice list.
      if (single === 'find' && findMistakes === 0) clearMissed(activeChild?.id, letterId);
      return;
    }
    const r = await completeActivity(activeChild?.id, letterId);
    setReward(r);
    if (r.pack) setShowPack(true);
    if (activeChild) awardSticker(activeChild.id, `letter-${letterId}`).catch(() => {});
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
  if (state === 'limit') return <DailyLimitScreen language={language} top={top('')} />;

  if (state === 'locked') {
    return (
      <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        {top('')}
        <div className="tb-guide"><CharacterAvatar id="hudi" state="think" size={110} /><p className="tb-bubbletalk">{c.locked}</p></div>
        <Link to={isPaid() ? '/play/letters' : '/pricing'} className="tb-test tb-press">{c.plan}</Link>
      </div>
    );
  }

  const glyph = primaryGlyph(d.letter);
  const name = language === 'ar' ? d.name_ar : d.name_say;
  const wordAr = firstWord(d.main_word);
  const wordShown = arabicWords(d.main_word).join(' · ');
  const meaning = meaningOf(d, language);
  const arts = (LETTER_ART[letterId] ?? []).filter(hasArt);
  const art = arts[0];
  // Alif has two words (lion, rabbit): show a picture for each.
  const artRow = (size) => (arts.length > 1
    ? <span className="tb-art-row">{arts.map((a) => <AnimalArt key={a} name={a} size={size} />)}</span>
    : <AnimalArt name={art} size={size} />);
  const picture = art ? artRow(arts.length > 1 ? 72 : 120) : <span className="tb-emoji">{LETTER_PICTURE_EMOJI[letterId] ?? '❔'}</span>;
  const findTexts = findLetterTexts(d);
  const song = letterSongUrl(n, language);
  const sentence = sentencePattern(d);
  const positions = bundle.positions?.data;
  const forms = n >= VOWELS_FROM_LETTER ? vowelForms(d.letter, d.sound_with_fatha) : [];
  const introLines = hostLines.map((l) => ({
    id: l.id,
    text: language === 'ar' ? l.data.i18n?.ar?.text ?? l.data.arabic_optional ?? '' : language === 'ms' ? l.data.malay : l.data.english,
  }));

  const stops = [
    introLines.length > 0 && 'hello',
    'meet',
    forms.length > 0 && 'vowels',
    chant && 'chant',
    positions && 'positions',
    sentence && 'sentence',
    'trace',
    'say',
    pool.length >= 3 && 'find',
    gateItems.length >= 2 && 'match',
    song && 'sing',
  ].filter(Boolean);
  if (single && stops.includes(single)) stops.splice(0, stops.length, single);
  const isSingle = stops.length === 1 && stops[0] === single;
  const cur = stops[step];
  const last = step === stops.length - 1;
  const canNext = cur !== 'find' || found;
  const color = STOP_COLORS[step % STOP_COLORS.length];

  if (finished && showPack && reward?.pack) {
    return (
      <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <Confetti active />
        <PackReveal packId={reward.pack} stickers={reward.stickers ?? []} language={language}
          onClose={() => setShowPack(false)} onBook={() => navigate('/play/stickers')} />
      </div>
    );
  }

  if (finished) {
    const toPack = reward?.star ? STARS_PER_PACK - (reward.stars % STARS_PER_PACK) : null;
    return (
      <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <Confetti active />
        {top(name)}
        <div className="tb-win">
          <StarIcon on className="tb-bigstar" />
          <CharacterAvatar id="hudi" state="cheer" size={150} />
          <p className="tb-wintext">{reward && !reward.star && !isSingle && activeChild ? c.doneAgain : c.done}</p>
          {toPack !== null && toPack < STARS_PER_PACK && (
            <p className="tb-packhint">{c.toPack.replace('{n}', toPack)}</p>
          )}
        </div>
        {isSingle ? (
          <Link to="/play" className="tb-test tb-press" onClick={playTap}>{c.home}</Link>
        ) : (
          n < COUNT && <Link to={`/play/letters/${n + 1}`} className="tb-test tb-press" onClick={playTap}>{c.nextLetter}</Link>
        )}
        <div className="tb-two">
          <button type="button" className="tb-ghost tb-press" onClick={() => { setFinished(false); setReward(null); setStep(0); setFound(false); }}>{c.again}</button>
          {isSingle ? (
            <Link to={`/play/letters/${n}`} className="tb-ghost tb-press">{c.fullLesson}</Link>
          ) : (
            <Link to="/play/letters" className="tb-ghost tb-press">{c.letters}</Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      {top(name)}

      {!isSingle && <ol className="tb-dots" aria-label={`${step + 1} / ${stops.length}`}>
        {stops.map((s, i) => (
          <li key={s} className={i < step ? 'is-done' : i === step ? 'is-now' : ''} style={{ '--c': STOP_COLORS[i % STOP_COLORS.length] }}>
            {i < step ? <StarIcon on className="tb-dotstar" /> : null}
          </li>
        ))}
      </ol>}
      <p className="tb-steplabel tb-steplabel-now">{isSingle ? c[cur] : `${c[cur]} · ${step + 1}/${stops.length}`}</p>

      <div className="tb-stage" style={{ '--c': color }}>
        {cur === 'hello' && (
          <div className="tb-canvas tb-block">
            <CharacterIntro
              characterId="hudi"
              lines={introLines}
              vars={{ letter: name, topic: name, name: characterName('hudi', language) }}
              seen={seen}
              audioIdFor={(line) => `intro.${line.id}.${letterId}.${voiceLang}`}
              onDone={() => activeChild && markIntroSeen(activeChild.id, `letter-${letterId}`).catch(() => {})}
            />
          </div>
        )}

        {cur === 'meet' && (
          <>
            <button type="button" className="tb-biglet tb-press" onClick={() => hear(`${letterId}.name.ar`, d.name_ar)} aria-label={name}>
              <span lang="ar">{glyph}</span>
              <span className="tb-hear is-static"><SpeakerIcon /></span>
            </button>
            <p className="tb-help"><span lang="ar">{d.name_ar}</span>{language !== 'ar' && d.sound_with_fatha ? ` · “${d.sound_with_fatha}”` : ''}</p>
            <p className="tb-help tb-help-sm">{c.tapLetter}</p>
            <button type="button" className="tb-pic tb-press" onClick={() => hear(`${letterId}.word.ar`, wordAr)}>
              {picture}
              <span className="tb-picwords"><span lang="ar" dir="rtl" className={wordShown !== wordAr ? 'tb-two' : undefined}>{wordShown.split(' · ').map((w) => <span key={w}>{w}</span>)}</span><small>{meaning}</small></span>
              <span className="tb-hear is-static"><SpeakerIcon /></span>
            </button>
          </>
        )}

        {cur === 'vowels' && (
          <>
            <p className="tb-help">{lc.vowelsHelp.replace('{name}', name)}</p>
            <div className="tb-grid3">
              {forms.map((v) => (
                <button key={v.key} type="button" className="tb-card tb-press" onClick={() => hear(`${letterId}.${v.key}.ar`, v.arabic)}>
                  <span lang="ar" className="tb-card-ar">{v.arabic}</span>
                  <span className="tb-card-say">“{v.say}”</span>
                  <span className="tb-hear is-static tb-hear-sm"><SpeakerIcon /></span>
                </button>
              ))}
            </div>
          </>
        )}

        {cur === 'chant' && (
          <>
            <div className={`tb-pic tb-pic-center${chanting ? ' is-bouncing' : ''}`}>
              {picture}
              <span className="tb-picwords"><span lang="ar" dir="rtl" className={wordShown !== wordAr ? 'tb-two' : undefined}>{wordShown.split(' · ').map((w) => <span key={w}>{w}</span>)}</span><small>{meaning}</small></span>
            </div>
            <div className="tb-canvas tb-chantbox">
              <CharacterAvatar id="hudi" state={chanting ? 'talk' : 'idle'} size={72} />
              <div style={{ flex: 1, minWidth: 0 }}><SpeechBubble text={chant} activeIndex={chanting ? chantIndex : -1} /></div>
            </div>
            <button type="button" className="tb-sing tb-press" disabled={chanting} onClick={startChant}>
              <span className="tb-play-dot"><PlayIcon /></span>
              {chanting ? lc.chanting : lc.chantPlay}
            </button>
          </>
        )}

        {cur === 'positions' && (
          <>
            <p className="tb-help">{lc.positionsHelp}</p>
            <div className="tb-grid3">
              {[
                { key: 'beg', label: lc.posBeginning, cell: positions.beginning },
                { key: 'mid', label: lc.posMiddle, cell: positions.middle },
                { key: 'end', label: lc.posEnd, cell: positions.end },
              ].map((r) => {
                const word = firstWord(r.cell);
                return (
                  <button key={r.key} type="button" className="tb-card tb-press" onClick={() => hear(`${bundle.positions.id}.${r.key}.ar`, word)}>
                    <span className="tb-card-tag">{r.label}</span>
                    <PosPicture pic={positionPicture(bundle.positions.id, r.key)} label={gloss(r.cell)} />
                    <span lang="ar" className="tb-card-word">
                      {highlightClusters(word, d.letter).map((x, i) => <span key={i} className={x.on ? 'tb-hl' : undefined}>{x.text}</span>)}
                    </span>
                    <span className="tb-card-say">{gloss(r.cell)}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {cur === 'sentence' && (
          <>
            <p className="tb-help">{lc.sentenceHelp}</p>
            <button type="button" className="tb-pic tb-pic-col tb-press" onClick={() => hear(`${letterId}.sentence.ar`, sentence)}>
              {picture}
              <span lang="ar" dir="rtl" className="tb-sentence">{sentence}</span>
              <small className="tb-card-say">{meaning}</small>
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

        {cur === 'say' && (
          <>
            <p className="tb-help">{c.sayHelp}</p>
            <button type="button" className="tb-pic tb-press" onClick={() => hear(`${letterId}.word.ar`, wordAr)}>
              {picture}
              <span className="tb-picwords"><span lang="ar" dir="rtl" className={wordShown !== wordAr ? 'tb-two' : undefined}>{wordShown.split(' · ').map((w) => <span key={w}>{w}</span>)}</span><small>{meaning}</small></span>
              <span className="tb-hear is-static"><SpeakerIcon /></span>
            </button>
            <div className="tb-canvas tb-block"><PronunciationCheck text={wordAr} showListen={false} /></div>
          </>
        )}

        {cur === 'find' && (
          <div className="tb-canvas tb-block tb-find">
            <FindLetterGame
              target={{ id: letterId, glyph }}
              others={pool}
              picture={art ? artRow(arts.length > 1 ? 60 : 80) : LETTER_PICTURE_EMOJI[letterId] ?? '❔'}
              word={wordShown}
              audio={audio}
              ids={{ ask: `FIND.${letterId}.ask.${voiceLang}`, wrong: `FIND.${letterId}.wrong.${voiceLang}`, ok: `FIND.ok.${voiceLang}` }}
              text={{ ask: findTexts.ask[voiceLang], wrong: findTexts.wrong[voiceLang], ok: FIND_OK_TEXT[voiceLang], hearAgain: c.hearAgain, comingSoon: '' }}
              onWin={({ mistakes }) => { setFindMistakes(mistakes); setFound(true); }}
              variant="toybox"
            />
          </div>
        )}

        {cur === 'match' && (
          <div className="tb-canvas tb-block">
            <TapMatchGame
              items={gateItems}
              copy={{ instructions: t('lesson.gameInstructions_tap'), allMatched: t('lesson.gameAllMatched'), playAgain: t('lesson.gamePlayAgain') }}
              renderLeft={(g) => <span lang="ar" style={{ fontSize: '2rem' }}>{g.arabic}</span>}
              renderRight={(g) => <span style={{ fontSize: '1rem', textTransform: 'capitalize' }}>{g.meaning}</span>}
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
        onClick={() => { playTap(); timers.current.forEach(clearTimeout); setChanting(false); last ? finish() : setStep(step + 1); }}
      >
        {last ? <><StarIcon on className="tb-chip-star" /> {c.next}</> : c.next}
      </button>
    </div>
  );
}
