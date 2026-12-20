// DEV ONLY - three cartoon style options for the kid home screen (younger kids, 2-6).
// Same content in each so only the style differs. Route: /dev/playlearn/opt-a | opt-b | opt-c
import CharacterAvatar from '../components/characters/CharacterAvatar.jsx';
import './playlearn-options.css';

const Speaker = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
);
const Star = ({ on, cls = '' }) => (
  <svg viewBox="0 0 24 24" className={cls} aria-hidden="true"><path d="M12 2.2l2.9 6.1 6.7.8-4.9 4.6 1.3 6.6L12 17.1l-6 3.2 1.3-6.6-4.9-4.6 6.7-.8z" fill={on ? '#ffd23f' : '#ffffff'} stroke="#2b2340" strokeWidth="2" strokeLinejoin="round" /></svg>
);
const Lock = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="3" fill="#fff" stroke="#2b2340" strokeWidth="2.2" /><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="#2b2340" strokeWidth="2.2" /></svg>
);

const ITEMS = [
  { art: 'ب', title: 'Ba bubbles', color: '#ff8a3d', done: true },
  { art: 'ت', title: 'Trace Ta', color: '#3dbbff', done: true },
  { art: 'ج', title: 'Find Jeem', color: '#7bd651' },
  { art: '♪', title: 'Alif Ba song', color: '#b06bff', song: true },
  { art: 'وضوء', title: 'Wudu splash', color: '#22c3b3' },
  { art: 'دعاء', title: 'Eating dua', color: '#ff6fa8', locked: true },
];

/* ---------- Option A: Storybook garden ---------- */
function OptionA() {
  return (
    <div className="oa">
      <svg className="oa-scene" viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs><linearGradient id="oasky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7fd3ff" /><stop offset="1" stopColor="#d9f3ff" /></linearGradient></defs>
        <rect width="390" height="300" fill="url(#oasky)" />
        <circle cx="330" cy="58" r="30" fill="#ffd23f" stroke="#2b2340" strokeWidth="3" />
        {[[60, 60, 1], [200, 40, .8]].map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" stroke="#2b2340" strokeWidth="3"><path d="M0 20a14 14 0 0114-14 18 18 0 0134 2 12 12 0 0112 12z" /></g>
        ))}
        <path d="M-10 230 Q80 170 190 215 T400 200 V300 H-10z" fill="#9be15d" stroke="#2b2340" strokeWidth="3" />
        <path d="M-10 262 Q120 225 230 255 T400 245 V300 H-10z" fill="#6cc644" stroke="#2b2340" strokeWidth="3" />
        {[40, 300, 350].map((x, i) => <g key={i} transform={`translate(${x} ${238 + i * 6})`}><circle r="6" fill="#ff6fa8" stroke="#2b2340" strokeWidth="2" /><circle r="2.5" fill="#ffd23f" /></g>)}
      </svg>
      <div className="oa-top">
        <div className="oa-jar"><Star on cls="oa-jarstar" /><b>3</b><span>/5</span></div>
        <button className="oa-grown" aria-label="Grown-ups">⚙</button>
      </div>
      <div className="oa-hero">
        <div className="oa-bubble">Salaam Yusuf! Let's find Jeem! <span className="oa-say"><Speaker /></span></div>
        <CharacterAvatar id="hudi" state="wave" size={150} />
      </div>
      <div className="oa-sheet">
        <div className="oa-tabs">
          {[['🎮', 'Play'], ['🎵', 'Sing'], ['👫', 'Together'], ['📖', 'Learn']].map(([e, t], i) => (
            <button key={t} className={`oa-tab${i === 0 ? ' on' : ''}`}><span className="oa-tab-ico">{e}</span>{t}</button>
          ))}
        </div>
        <div className="oa-grid">
          {ITEMS.map((it) => (
            <button key={it.title} className="oa-card">
              <span className="oa-blob" style={{ background: it.color }} lang="ar">{it.art}</span>
              <span className="oa-title">{it.title}</span>
              <span className="oa-hear"><Speaker /></span>
              {it.done && <span className="oa-done"><Star on /></span>}
              {it.locked && <span className="oa-lock"><Lock /></span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Option B: Bubbly toy box ---------- */
function OptionB() {
  const tiles = [['Play', '#ff5c8a', '#c2185b', 'ب'], ['Sing', '#ffb020', '#c77700', '♪'], ['Together', '#2ec4b6', '#13857a', '٢'], ['Learn', '#7b61ff', '#4a35c9', 'أ']];
  return (
    <div className="ob">
      <div className="ob-dots" aria-hidden="true" />
      <div className="ob-top">
        <div className="ob-me"><CharacterAvatar id="amir" size={56} /></div>
        <div className="ob-candy">{[0, 1, 2, 3, 4].map((i) => <Star key={i} on={i < 3} cls="ob-star" />)}</div>
        <button className="ob-grown" aria-label="Grown-ups">⚙</button>
      </div>
      <div className="ob-hero">
        <CharacterAvatar id="hudi" state="cheer" size={130} />
        <button className="ob-play"><span>▶</span> Play with Hudi</button>
      </div>
      <div className="ob-tiles">
        {tiles.map(([t, c, d, g]) => (
          <button key={t} className="ob-tile" style={{ '--c': c, '--d': d }}>
            <span className="ob-glyph" lang="ar">{g}</span>
            <span className="ob-label">{t}</span>
            <span className="ob-hear"><Speaker /></span>
          </button>
        ))}
      </div>
      <h2 className="ob-h">Today's games</h2>
      <div className="ob-row">
        {ITEMS.slice(0, 4).map((it) => (
          <button key={it.title} className="ob-bubble" style={{ '--c': it.color }}>
            <span lang="ar">{it.art}</span>
            {it.done && <Star on cls="ob-tick" />}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Option C: Adventure map ---------- */
function OptionC() {
  const nodes = [
    [270, 1010, 'ا', 'done'], [130, 905, 'ب', 'done'], [250, 800, 'ت', 'done'], [120, 690, 'ث', 'now'],
    [255, 585, '♪', 'next'], [140, 480, 'ج', 'next'], [255, 375, '★', 'gift'], [150, 270, 'ح', 'locked'],
  ];
  const path = 'M270 1010 C 170 990 110 950 130 905 S 270 840 250 800 S 110 730 120 690 S 280 620 255 585 S 120 520 140 480 S 280 410 255 375 S 160 300 150 270';
  return (
    <div className="oc">
      <svg className="oc-map" viewBox="0 200 390 1050" preserveAspectRatio="xMidYMid meet" aria-label="Letters World path">
        <rect y="200" width="390" height="1050" fill="#ffe7a8" />
        <path d="M0 0 H390 V200 Q300 240 195 210 T0 230z" fill="#9fe0ff" />
        {[[40, 380, 46], [350, 500, 40], [30, 760, 52], [360, 930, 44], [340, 250, 34]].map(([x, y, r], i) => (
          <g key={i}><circle cx={x} cy={y} r={r} fill="#7bd651" stroke="#2b2340" strokeWidth="3" /><rect x={x - 4} y={y + r - 6} width="8" height="18" fill="#a0632b" stroke="#2b2340" strokeWidth="2" /></g>
        ))}
        <path d={path} fill="none" stroke="#2b2340" strokeWidth="34" strokeLinecap="round" />
        <path d={path} fill="none" stroke="#fff4d6" strokeWidth="26" strokeLinecap="round" />
        <path d={path} fill="none" stroke="#e6b450" strokeWidth="4" strokeDasharray="2 14" strokeLinecap="round" />
        {nodes.map(([x, y, g, s]) => (
          <g key={`${x}${y}`} transform={`translate(${x} ${y})`} className={`oc-node ${s}`}>
            <circle r={s === 'now' ? 42 : 34} cy="6" fill="#2b2340" />
            <circle r={s === 'now' ? 42 : 34} fill={s === 'done' ? '#ffd23f' : s === 'now' ? '#ff5c8a' : s === 'gift' ? '#b06bff' : s === 'locked' ? '#c9c3d6' : '#ffffff'} stroke="#2b2340" strokeWidth="3" />
            <text y="12" textAnchor="middle" fontSize={g.length > 1 ? 22 : 32} fontWeight="700" fill={s === 'next' || s === 'locked' ? '#2b2340' : '#fff'} fontFamily="Amiri, serif">{s === 'locked' ? '🔒' : g}</text>
          </g>
        ))}
      </svg>
      <div className="oc-hudi"><CharacterAvatar id="hudi" state="point" size={96} /></div>
      <div className="oc-top">
        <div className="oc-world">Letters World</div>
        <div className="oc-stars"><Star on cls="oc-star" /> 3/5</div>
        <button className="oc-grown" aria-label="Grown-ups">⚙</button>
      </div>
      <div className="oc-bottom">
        <button className="oc-play">▶ Play Tha</button>
        <div className="oc-worlds">
          {[['#ffb020', 'ا'], ['#2ec4b6', 'م'], ['#7b61ff', 'ق'], ['#ff5c8a', 'ن']].map(([c, g], i) => (
            <button key={g} className={`oc-w${i === 0 ? ' on' : ''}`} style={{ background: c }} lang="ar">{g}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

export const OPTION_SCREENS = { 'opt-a': OptionA, 'opt-b': OptionB, 'opt-c': OptionC };
