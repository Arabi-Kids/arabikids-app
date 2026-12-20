// DEV ONLY - design preview of the new play-and-learn screens (replica/design).
// Static sample data, nothing is saved. Route: /dev/playlearn/:screen
import { useParams, Link } from 'react-router-dom';
import CharacterAvatar from '../components/characters/CharacterAvatar.jsx';
import './playlearn.css';
import { OPTION_SCREENS } from './PlayLearnOptions.jsx';

const W = {
  letters: ['var(--ak-world-letters)', 'var(--ak-world-letters-ink)'],
  quran: ['var(--ak-world-quran)', 'var(--ak-world-quran-ink)'],
  masjid: ['var(--ak-world-masjid)', 'var(--ak-world-masjid-ink)'],
  prophets: ['var(--ak-world-prophets)', 'var(--ak-world-prophets-ink)'],
  adab: ['var(--ak-world-adab)', 'var(--ak-world-adab-ink)'],
};

const I = {
  star: (on) => (
    <svg viewBox="0 0 24 24" className="pl-star" aria-hidden="true">
      <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"
        fill={on ? 'var(--ak-reward-light)' : 'none'} stroke={on ? 'var(--ak-reward-strong)' : 'var(--ak-border-input)'} strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  ),
  game: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="2" y="7" width="20" height="11" rx="5" /><path d="M7 11v3M5.5 12.5h3M15 12h.01M18 13.5h.01" /></svg>,
  music: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></svg>,
  together: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="8" cy="8" r="3.2" /><circle cx="17" cy="9" r="2.6" /><path d="M2.5 20c.6-3.4 3-5.5 5.5-5.5s4.9 2.1 5.5 5.5M14 15.2c2.6-.6 5.6.9 6.4 4.8" /></svg>,
  book: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 5.5C5.5 4 9 4 12 6c3-2 6.5-2 9-.5V19c-2.5-1.5-6-1.5-9 .5-3-2-6.5-2-9-.5z" /><path d="M12 6v13.5" /></svg>,
  lock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 018 0v3" /></svg>,
  home: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z" /></svg>,
  globe: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" /></svg>,
  sticker: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M20 12a8 8 0 11-8-8h8v8z" /><path d="M20 12h-5a3 3 0 01-3-3V4" /></svg>,
  gear: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
  toggle: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="10" rx="5" /><circle cx="16" cy="12" r="3" /></svg>,
  kids: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.7-3.7 3.4-6 6.5-6s5.8 2.3 6.5 6" /><path d="M16 4.5a3.5 3.5 0 010 7M18.5 14.4c1.6.9 2.7 2.8 3 5.6" /></svg>,
  card: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2.5" /><path d="M2 10h20" /></svg>,
  check: <svg viewBox="0 0 24 24" className="pl-card-done" aria-label="done"><circle cx="12" cy="12" r="11" fill="var(--ak-success)" /><path d="M7 12.5l3.2 3L17 9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>,
};

function Card({ world, art, title, chip, done, locked }) {
  const [bg] = W[world];
  return (
    <button className="pl-card" type="button">
      <div className="pl-card-art" style={{ background: bg }} lang="ar">{art}</div>
      {done && I.check}
      {locked && <div className="pl-card-lock">{I.lock}</div>}
      <div className="pl-card-body">
        <span className="pl-card-title">{title}</span>
        <span className="pl-chip">{chip}</span>
      </div>
    </button>
  );
}

function KidNav({ active }) {
  const items = [['home', 'Home', I.home], ['worlds', 'Worlds', I.globe], ['stickers', 'Stickers', I.sticker]];
  return (
    <nav className="pl-nav" aria-label="Kid menu">
      {items.map(([id, label, icon]) => (
        <Link key={id} to={`/dev/playlearn/${id}`} aria-current={active === id ? 'page' : undefined}>{icon}{label}</Link>
      ))}
    </nav>
  );
}

function Stars({ n }) {
  return (
    <div className="pl-stars" role="status">
      <div className="pl-stars-row">{[0, 1, 2, 3, 4].map((i) => <span key={i}>{I.star(i < n)}</span>)}</div>
      <div className="pl-stars-label"><b>{n} of 5 stars</b>{5 - n} more for a new sticker pack</div>
    </div>
  );
}

function Home() {
  return (
    <div className="pl">
      <div className="pl-top">
        <div className="pl-avatar"><CharacterAvatar id="amir" size={52} /></div>
        <div className="pl-hello"><b>Salaam, Yusuf!</b><span>Age 5 · Stage 2 letters</span></div>
        <Link to="/dev/playlearn/gate" className="pl-parent-btn" aria-label="Grown-ups">{I.gear}</Link>
      </div>
      <Stars n={3} />
      <div className="pl-tabs" role="tablist">
        <button className="pl-tab" role="tab" aria-selected="true">{I.game}Games</button>
        <button className="pl-tab" role="tab" aria-selected="false">{I.music}Watch &amp; Sing</button>
        <button className="pl-tab" role="tab" aria-selected="false">{I.together}Together</button>
        <button className="pl-tab" role="tab" aria-selected="false">{I.book}Lessons</button>
      </div>
      <div className="pl-today">
        <CharacterAvatar id="hudi" state="wave" size={84} />
        <div>
          <h2>Today with Hudi</h2>
          <p>Find the letter ج in the garden</p>
          <button className="pl-btn pl-btn-reward pl-btn-kid" type="button">Play</button>
        </div>
      </div>
      <div className="pl-row-head"><h2>Letters World</h2><a href="#">See all</a></div>
      <div className="pl-row">
        <Card world="letters" art="ب" title="Pop the Ba bubbles" chip="Game" done />
        <Card world="letters" art="ت" title="Trace Ta" chip="Game" done />
        <Card world="letters" art="ج" title="Find Jeem" chip="Game" />
        <Card world="letters" art="ح" title="Ha song" chip="Song" />
      </div>
      <div className="pl-row-head"><h2>Masjid World</h2><a href="#">See all</a></div>
      <div className="pl-row">
        <Card world="masjid" art="وضوء" title="Wash for wudu" chip="Game" />
        <Card world="masjid" art="١٢٣" title="Order the prayer" chip="Game" locked />
        <Card world="masjid" art="دعاء" title="Dua before eating" chip="Lesson" />
      </div>
      <KidNav active="home" />
    </div>
  );
}

function Worlds() {
  const worlds = [
    ['letters', 'Letters World', 'Hudi', 'hudi', 64, false],
    ['quran', 'Quran Garden', 'Short surahs', 'hudi', 20, false],
    ['masjid', 'Masjid World', 'Wudu · salah', 'amir', 35, false],
    ['prophets', "Prophets' Stories", 'Stories', 'nur', 0, true],
    ['adab', 'Good Manners', 'Adab · duas', 'nur', 10, true],
  ];
  return (
    <div className="pl">
      <h1>Worlds</h1>
      <p className="muted">Pick a world to explore.</p>
      <div className="pl-worlds">
        {worlds.map(([k, name, sub, ch, pct, locked]) => (
          <button key={k} type="button" className="pl-world" style={{ '--w': W[k][0], '--wi': W[k][1] }}>
            {locked && <span className="pl-world-lock">{I.lock}Plus</span>}
            <CharacterAvatar id={ch} size={78} />
            <div style={{ width: '100%' }}>
              <b>{name}</b><br /><small>{sub}</small>
              <div className="pl-progress" aria-label={`${pct}% done`}><i style={{ width: `${pct}%` }} /></div>
            </div>
          </button>
        ))}
      </div>
      <KidNav active="worlds" />
    </div>
  );
}

function Reward() {
  return (
    <div className="pl">
      <div className="pl-overlay" role="dialog" aria-modal="true" aria-labelledby="rw">
        <div className="pl-modal">
          <CharacterAvatar id="hudi" state="cheer" size={110} />
          <h2 id="rw">5 stars! New sticker pack!</h2>
          <div className="pl-stars-row" style={{ justifyContent: 'center', marginTop: 10 }}>{[0, 1, 2, 3, 4].map((i) => <span key={i}>{I.star(true)}</span>)}</div>
          <div className="pl-pack">
            <span className="pl-sticker" style={{ background: 'var(--ak-world-letters)' }} lang="ar">ث</span>
            <span className="pl-sticker" style={{ background: 'var(--ak-world-masjid)' }} lang="ar">ج</span>
            <span className="pl-sticker" style={{ background: 'var(--ak-world-prophets)' }} lang="ar">ح</span>
          </div>
          <button className="pl-btn pl-btn-reward pl-btn-kid" type="button">Add to my album</button>
        </div>
      </div>
    </div>
  );
}

function Stickers() {
  const got = ['ا', 'ب', 'ت', 'ث', 'ج', 'ح'];
  const colors = ['letters', 'masjid', 'prophets', 'quran', 'adab', 'letters'];
  return (
    <div className="pl">
      <h1>My stickers</h1>
      <p className="muted">6 of 28 letter stickers · next pack in 2 stars</p>
      <div className="pl-album">
        <h2>Letters pack 1 and 2</h2>
        <div className="pl-pack">
          {got.map((g, i) => <span key={g} className="pl-sticker" style={{ background: W[colors[i]][0] }} lang="ar">{g}</span>)}
          {[0, 1].map((i) => <span key={i} className="pl-sticker empty">?</span>)}
        </div>
      </div>
      <div className="pl-album">
        <h2>Masjid pack</h2>
        <div className="pl-pack">{[0, 1, 2, 3].map((i) => <span key={i} className="pl-sticker empty">?</span>)}</div>
      </div>
      <KidNav active="stickers" />
    </div>
  );
}

function Limit() {
  return (
    <div className="pl pl-center" style={{ paddingTop: 40 }}>
      <CharacterAvatar id="hudi" state="sleepy" size={150} />
      <h1 style={{ marginTop: 12 }}>That's all for today!</h1>
      <p className="muted" style={{ fontSize: 16 }}>Hudi is resting. Come back tomorrow for 5 more free games.</p>
      <div className="pl-panel" style={{ textAlign: 'left' }}>
        <h2>For grown-ups</h2>
        <p className="muted">ArabiKids Plus opens every world with no daily limit, plus progress reports and screen-time controls. 7 days free.</p>
        <Link to="/dev/playlearn/gate" className="pl-btn pl-btn-accent" style={{ marginTop: 12, width: '100%' }}>Ask a grown-up</Link>
      </div>
    </div>
  );
}

function Gate() {
  return (
    <div className="pl pl-center" style={{ paddingTop: 32 }}>
      <h1>Grown-ups only</h1>
      <p className="muted" style={{ fontSize: 16 }}>Type the year you were born.</p>
      <div className="pl-entry" aria-label="Year entered"><span>1</span><span>9</span><span /><span /></div>
      <div className="pl-keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) => (
          k ? <button key={i} className="pl-key" type="button" aria-label={k === '⌫' ? 'Delete' : k}>{k}</button> : <span key={i} />
        ))}
      </div>
      <Link to="/dev/playlearn/home" className="pl-btn pl-btn-ghost" style={{ marginTop: 18 }}>Back to play</Link>
    </div>
  );
}

function Parents() {
  const topics = [['Arabic letters', 72, 'letters'], ['Wudu & salah', 40, 'masjid'], ['Duas', 25, 'adab'], ['Short surahs', 10, 'quran']];
  return (
    <div className="pl">
      <h1>Parents</h1>
      <div className="pl-kids">
        <button className="pl-kid" aria-pressed="true">Yusuf, 5</button>
        <button className="pl-kid" aria-pressed="false">Maryam, 3</button>
        <button className="pl-kid" aria-pressed="false">+ Add</button>
      </div>
      <div className="pl-panel">
        <h2>This week</h2>
        <div className="pl-stat-row" style={{ marginTop: 10 }}>
          <div className="pl-stat"><b>23</b><span>activities</span></div>
          <div className="pl-stat"><b>2h 10m</b><span>played</span></div>
          <div className="pl-stat"><b>4</b><span>sticker packs</span></div>
        </div>
      </div>
      <div className="pl-panel">
        <h2>Learning most</h2>
        {topics.map(([t, p, w]) => (
          <div key={t} className="pl-bar"><span>{t}</span><div className="pl-progress"><i style={{ width: `${p}%`, background: W[w][1] }} /></div><span>{p}%</span></div>
        ))}
        <p className="pl-note">Strongest skill: recognising letters by sound. Practise next: Ha (ح) vs Kha (خ).</p>
      </div>
      <div className="pl-panel">
        <ul className="pl-menu">
          <li>{I.clock}<span>Screen time</span><small>45 min a day</small></li>
          <li>{I.toggle}<span>Sections on/off</span><small>All on</small></li>
          <li>{I.kids}<span>Children</span><small>2 of 4</small></li>
          <li>{I.card}<span>Subscription</span><small>Plus · renews 3 Jan</small></li>
        </ul>
      </div>
    </div>
  );
}

function ScreenTime() {
  return (
    <div className="pl">
      <h1>Screen time</h1>
      <p className="muted">For Yusuf. Games stay open; these limits cover the rest.</p>
      <div className="pl-panel">
        <h2>Daily limit</h2>
        <div className="pl-choices">
          {['15 min', '30 min', '45 min', '1 hour', 'No limit'].map((c) => (
            <button key={c} className="pl-choice" aria-pressed={c === '45 min'}>{c}</button>
          ))}
        </div>
        <p className="pl-note">Hudi says goodbye when time is up. Resets at midnight your time.</p>
      </div>
      <div className="pl-panel">
        <h2>Sections</h2>
        {[['Games', true], ['Watch & Sing', true], ['Play Together', true], ['Lessons', true]].map(([s, on]) => (
          <div key={s} className="pl-switch"><span>{s}</span><button className="pl-toggle" role="switch" aria-checked={on} aria-label={s} /></div>
        ))}
      </div>
    </div>
  );
}

const SCREENS = { ...OPTION_SCREENS, home: Home, worlds: Worlds, reward: Reward, stickers: Stickers, limit: Limit, gate: Gate, parents: Parents, screentime: ScreenTime };

export default function PlayLearnPreview() {
  const { screen = 'home' } = useParams();
  const Screen = SCREENS[screen] ?? Home;
  return <Screen />;
}
