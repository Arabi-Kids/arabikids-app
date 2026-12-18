// Play Together (Design B). Route: /play/together
// Two children on one device take turns finding letters Hudi asks for.
// Found on the first try = a star for that player. 8 turns (4 each), then both
// get a cheer - the scores are shown, but nobody "loses". No account or database needed.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CharacterAvatar from '../../components/characters/CharacterAvatar.jsx';
import AnimalArt, { hasArt } from '../../components/animals/AnimalArt.jsx';
import FindLetterGame from '../../components/FindLetterGame.jsx';
import Confetti from '../../components/Confetti.jsx';
import { StarIcon } from '../../components/kid/KidIcons.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useAudio from '../../hooks/useAudio.js';
import useLetterStages from '../../hooks/useLetterStages.js';
import { firstWord, findLetterTexts, FIND_OK_TEXT, shuffled } from '../../lib/contentHelpers.js';
import { letterItem, stageOfLetter, stageOpen } from '../../lib/letterStages.js';
import { playCelebration, playTap } from '../../lib/sounds.js';
import '../../styles/toybox.css';

const TURNS = 8;
const PLAYERS = [
  { id: 'amir', color: 'var(--tb-sky)' },
  { id: 'nur', color: 'var(--tb-pink)' },
];
const COPY = {
  en: { title: 'Play Together', intro: 'Two friends, one screen! Take turns finding the letters.', p: (n) => `Player ${n}`, start: "Let's play!", turn: (n) => `Player ${n}, your turn!`, pass: (n) => `Pass to Player ${n}`, finish: 'See the stars', end: 'Great teamwork!', both: 'Both players earned a star for playing together.', again: 'Play again', home: 'Home', back: 'Back', hear: 'Hear Hudi again' },
  ms: { title: 'Main Bersama', intro: 'Dua kawan, satu skrin! Bergilir cari huruf.', p: (n) => `Pemain ${n}`, start: 'Jom main!', turn: (n) => `Pemain ${n}, giliran kamu!`, pass: (n) => `Beri kepada Pemain ${n}`, finish: 'Lihat bintang', end: 'Kerjasama hebat!', both: 'Kedua-dua pemain dapat bintang kerana main bersama.', again: 'Main lagi', home: 'Laman utama', back: 'Kembali', hear: 'Dengar Hudi lagi' },
  ar: { title: 'العبوا معًا', intro: 'صديقان وشاشة واحدة! تبادلا الأدوار في البحث عن الحروف.', p: (n) => `اللاعب ${n}`, start: 'هيا نلعب!', turn: (n) => `اللاعب ${n}، دورك!`, pass: (n) => `أعطِ الجهاز للاعب ${n}`, finish: 'شاهد النجوم', end: 'عمل جماعي رائع!', both: 'ربح اللاعبان نجمة لأنهما لعبا معًا.', again: 'العب مرة أخرى', home: 'الرئيسية', back: 'رجوع', hear: 'اسمع هُدهُد مرة أخرى' },
};

export default function KidTogether() {
  const { language } = useLanguage();
  const c = COPY[language] ?? COPY.en;
  const { isPaid, isAdmin } = useAuth();
  const audio = useAudio();
  const { rows, passed, loading } = useLetterStages();
  const [game, setGame] = useState(0); // bump to reshuffle
  const [phase, setPhase] = useState('intro'); // intro | play | end
  const [turn, setTurn] = useState(0);
  const [roundDone, setRoundDone] = useState(false);
  const [scores, setScores] = useState([0, 0]);

  // Letters both children can open (free ones, or all with a plan), from open stages.
  const pool = useMemo(
    () =>
      rows
        .filter((r) => (r.isFree || isPaid() || isAdmin()) && stageOpen(stageOfLetter(r.orderIndex).n, passed, isAdmin()))
        .map((r) => letterItem(r, language)),
    [rows, passed, language] // eslint-disable-line react-hooks/exhaustive-deps
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const order = useMemo(() => Array.from({ length: TURNS }, (_, i) => shuffled(pool)[i % Math.max(1, pool.length)]), [pool, game]);

  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const voiceLang = ['ms', 'ar'].includes(language) ? language : 'en';
  const player = turn % 2;
  const top = (
    <div className="tb-top">
      <Link to="/play" className="tb-round tb-press" aria-label={c.back}>
        <svg viewBox="0 0 24 24" aria-hidden="true" style={language === 'ar' ? { transform: 'scaleX(-1)' } : undefined}>
          <path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      <h1 className="tb-title">{c.title}</h1>
      <span style={{ width: 52 }} />
    </div>
  );
  const scoreboard = (
    <div className={`tb-versus${phase === 'play' ? ' is-compact' : ''}`}>
      {PLAYERS.map((p, i) => (
        <div key={p.id} className={`tb-player${phase === 'play' && player === i ? ' is-turn' : ''}`} style={{ '--c': p.color }}>
          <CharacterAvatar id={p.id} state={phase === 'end' ? 'cheer' : phase === 'play' && player === i ? 'wave' : 'idle'} size={phase === 'play' ? 34 : 58} />
          <span className="tb-player-name">{c.p(i + 1)}</span>
          <span className="tb-player-score"><StarIcon on className="tb-chip-star" /> {scores[i]}</span>
        </div>
      ))}
    </div>
  );

  if (loading) return <div className="tb"><div className="tb-loading">…</div></div>;

  if (phase === 'intro' || pool.length < 3) {
    return (
      <div className="tb" dir={dir}>
        {top}
        {scoreboard}
        <div className="tb-guide"><CharacterAvatar id="hudi" state="wave" size={96} /><p className="tb-bubbletalk">{c.intro}</p></div>
        <button type="button" className="tb-test tb-press tb-next" disabled={pool.length < 3} onClick={() => { playTap(); setPhase('play'); }}>{c.start}</button>
      </div>
    );
  }

  if (phase === 'end') {
    return (
      <div className="tb" dir={dir}>
        <Confetti active />
        {top}
        {scoreboard}
        <div className="tb-win">
          <StarIcon on className="tb-bigstar" />
          <p className="tb-wintext">{c.end}</p>
          <p className="tb-help tb-help-sm">{c.both}</p>
        </div>
        <button type="button" className="tb-test tb-press tb-next" onClick={() => { playTap(); setScores([0, 0]); setTurn(0); setRoundDone(false); setGame((g) => g + 1); setPhase('play'); }}>{c.again}</button>
        <Link to="/play" className="tb-ghost tb-press" style={{ marginTop: 14 }}>{c.home}</Link>
      </div>
    );
  }

  const current = order[turn];
  const d = current.row.data;
  const findTexts = findLetterTexts(d);
  const last = turn === TURNS - 1;

  return (
    <div className="tb" dir={dir}>
      {top}
      {scoreboard}
      <p className="tb-steplabel tb-steplabel-now">{c.turn(player + 1)} · {turn + 1}/{TURNS}</p>
      <div className="tb-stage" style={{ '--c': PLAYERS[player].color }}>
        <div className="tb-canvas tb-block tb-find">
          <FindLetterGame
            key={`${game}-${turn}`}
            target={{ id: current.id, glyph: current.glyph }}
            others={pool.filter((o) => o.id !== current.id).map((o) => ({ id: o.id, glyph: o.glyph }))}
            picture={hasArt(current.art) ? <AnimalArt name={current.art} size={56} /> : current.emoji}
            word={firstWord(d.main_word)}
            audio={audio}
            ids={{ ask: `FIND.${current.id}.ask.${voiceLang}`, wrong: `FIND.${current.id}.wrong.${voiceLang}`, ok: `FIND.ok.${voiceLang}` }}
            text={{ ask: findTexts.ask[voiceLang], wrong: findTexts.wrong[voiceLang], ok: FIND_OK_TEXT[voiceLang], hearAgain: c.hear, comingSoon: '' }}
            onWin={({ mistakes }) => {
              if (mistakes === 0) setScores((s) => s.map((v, i) => (i === player ? v + 1 : v)));
              setRoundDone(true);
            }}
            variant="toybox"
          />
        </div>
      </div>
      <button
        type="button"
        className="tb-test tb-press tb-next"
        disabled={!roundDone}
        onClick={() => {
          playTap();
          if (last) { playCelebration(); setPhase('end'); return; }
          setTurn((t) => t + 1);
          setRoundDone(false);
        }}
      >
        {last ? c.finish : c.pass(((turn + 1) % 2) + 1)}
      </button>
    </div>
  );
}
