// Looping animated pictures for Practical Life: each wudu wash step (a hand
// washing the part, with 1-2-3 counter dots) and each prayer movement (a
// simple kid figure moving into the pose). Original flat art in the brand
// colours. Motion stops (a still picture) under prefers-reduced-motion.
import { useEffect, useState } from 'react';
import { wuduArt } from './PracticalIcons.jsx';
import { washReps } from '../../lib/wuduReps.js';

const BLUE = '#1B4F8A';
const SKIN = '#f2c9a0';
const WATER = '#4aa3e0';
const TEAL = '#1A9E8A';
const TEAL_DARK = '#13806f';
const NAVY = '#2c3e66';
const MAT = '#f3dfae';

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!m) return undefined;
    const on = () => setReduced(m.matches);
    m.addEventListener?.('change', on);
    return () => m.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

/* ------------------------------------------------------------------ wudu */

const PASS = 1.2; // seconds per wash

const Mitten = ({ flip = false }) => (
  <g transform={flip ? 'scale(-1 1)' : undefined}>
    <rect x="-4.5" y="-5.5" width="9" height="11" rx="4" fill={SKIN} stroke={BLUE} strokeWidth="1.5" />
    <ellipse cx="-4.6" cy="0.5" rx="1.8" ry="3" fill={SKIN} stroke={BLUE} strokeWidth="1.3" />
  </g>
);

const FallingDrop = ({ x, y1, y2, begin = '0s' }) => (
  <g>
    <path d="M0 -4 C2.4 -0.6 3.6 1 3.6 2.7 A3.6 3.6 0 0 1 -3.6 2.7 C-3.6 1 -2.4 -0.6 0 -4Z" fill={WATER} stroke="#2b7fc0" strokeWidth="1">
      <animateTransform attributeName="transform" type="translate" values={`${x} ${y1};${x} ${y2}`} dur={`${PASS}s`} begin={begin} repeatCount="indefinite" />
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.75;1" dur={`${PASS}s`} begin={begin} repeatCount="indefinite" />
    </path>
  </g>
);

// A hand that slides along `path` once per wash, fading in and out.
const SlidingHand = ({ path, flip, dur = PASS }) => (
  <g>
    <g>
      <Mitten flip={flip} />
      <animateMotion path={path} dur={`${dur}s`} repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.8;1" calcMode="linear" />
    </g>
    <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.8;1" dur={`${dur}s`} repeatCount="indefinite" />
  </g>
);

const WUDU_MOTION = {
  'WD-02': () => (
    <>
      <g>
        <Mitten flip />
        <animateTransform attributeName="transform" type="translate" values="18 30;31 27;18 30" dur={`${PASS}s`} repeatCount="indefinite" />
      </g>
      <FallingDrop x={40} y1={4} y2={20} />
    </>
  ),
  'WD-03': () => <FallingDrop x={24} y1={2} y2={22} />,
  'WD-04': () => (
    <>
      <g>
        <path d="M0 -4 C2.4 -0.6 3.6 1 3.6 2.7 A3.6 3.6 0 0 1 -3.6 2.7 C-3.6 1 -2.4 -0.6 0 -4Z" fill={WATER} stroke="#2b7fc0" strokeWidth="1" />
        <animateTransform attributeName="transform" type="translate" values="24 47;24 36;24 36" keyTimes="0;0.5;1" dur={`${PASS}s`} repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.2;0.5;1" dur={`${PASS}s`} repeatCount="indefinite" />
      </g>
      <circle cx="24" cy="40" r="2" fill="none" stroke={WATER} strokeWidth="1.6">
        <animate attributeName="r" values="1;1;7" keyTimes="0;0.55;1" dur={`${PASS}s`} repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.55;0.65;1" dur={`${PASS}s`} repeatCount="indefinite" />
      </circle>
    </>
  ),
  'WD-05': () => (
    <>
      <SlidingHand path="M15 9 L15 38" />
      <SlidingHand path="M33 9 L33 38" flip />
    </>
  ),
  'WD-06': () => (
    <>
      <SlidingHand path="M37 11 L12 36" flip />
      <FallingDrop x={22} y1={30} y2={46} />
    </>
  ),
  'WD-07': () => <SlidingHand path="M11 17 Q24 3 37 17" dur={2.2} />,
  'WD-08': () => (
    <g>
      <circle r="2.6" fill={SKIN} stroke={BLUE} strokeWidth="1.3" />
      <animateMotion path="M31 20 a3.5 4.5 0 1 1 -0.1 0" dur={`${PASS}s`} repeatCount="indefinite" />
    </g>
  ),
  'WD-09': () => (
    <>
      <SlidingHand path="M38 35 L17 22" flip />
      <FallingDrop x={30} y1={8} y2={28} />
    </>
  ),
};

/** Animated wudu step: the step art, a hand washing it, and one counter dot
 * per wash (1, 2, 3) lighting up in time with the hand. */
export function WuduMotion({ id, size = 64 }) {
  const reduced = useReducedMotion();
  const art = wuduArt(id);
  if (!art) return null;
  const reps = washReps(id);
  const motion = WUDU_MOTION[id];
  const total = reps * PASS;
  return (
    <svg viewBox="0 0 48 56" width={size} height={(size * 56) / 48} role="img" aria-label={id} style={{ display: 'block', overflow: 'visible' }}>
      {art}
      {!reduced && motion && motion()}
      {reps > 1 &&
        Array.from({ length: reps }, (_, k) => (
          <circle key={k} cx={24 + (k - (reps - 1) / 2) * 8} cy="52.5" r="2.7" fill={reduced ? WATER : '#cfe3f5'} stroke="#2b7fc0" strokeWidth="0.9">
            {!reduced && (
              <animate
                attributeName="fill"
                values={`#cfe3f5;${WATER};${WATER}`}
                keyTimes={`0;${(k / reps).toFixed(3)};1`}
                calcMode="discrete"
                dur={`${total}s`}
                repeatCount="indefinite"
              />
            )}
          </circle>
        ))}
    </svg>
  );
}

/* --------------------------------------------------------------- prayer */

// Side view, facing right (the qibla). Angles in degrees: the torso from
// straight up, the limbs from straight down (positive = forward).
const POSES = {
  stand: { hip: [60, 64], t: 0, a1: 0, a2: 0, l1: 0, l2: 0 },
  takbir: { hip: [60, 64], t: 0, a1: 60, a2: 170, l1: 0, l2: 0 },
  chest: { hip: [60, 64], t: 0, a1: 10, a2: 140, l1: 0, l2: 0 },
  ruku: { hip: [50, 64], t: 90, a1: -57, a2: -57, l1: 0, l2: 0 },
  kneel: { hip: [56, 81], t: 8, a1: 8, a2: 8, l1: 0, l2: -90 },
  sujud: { hip: [52, 82], t: 105, a1: 95, a2: 10, l1: 26.6, l2: -90 },
  sit: { hip: [52, 92], t: 0, a1: 10, a2: 45, l1: 69, l2: -90 },
  sitPoint: { hip: [52, 92], t: 0, a1: 14, a2: 62, l1: 69, l2: -90, point: 1 },
};

const MOVES = {
  'MV-01': ['stand', 'takbir'],
  'MV-02': ['stand', 'chest'],
  'MV-03': ['chest', 'ruku'],
  'MV-04': ['ruku', 'stand'],
  'MV-05': ['stand', 'kneel', 'sujud'],
  'MV-06': ['sujud', 'sit'],
  'MV-07': ['sit', 'sitPoint'],
};

const MOVE_S = 0.9;
const HOLD_S = 0.6;
const END_HOLD_S = 1.3;

const rad = (d) => (d * Math.PI) / 180;
const along = (o, a, l) => [o[0] + l * Math.sin(rad(a)), o[1] + l * Math.cos(rad(a))];
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

function mix(a, b, f) {
  const out = {};
  for (const k of Object.keys(a)) {
    out[k] = Array.isArray(a[k]) ? a[k].map((v, i) => v + (b[k][i] - v) * f) : (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * f;
  }
  out.point = (a.point ?? 0) + ((b.point ?? 0) - (a.point ?? 0)) * f;
  return out;
}

// Forward through the keys, hold, then back again: one loop.
function poseAt(keys, time) {
  const seq = [...keys, ...keys.slice(0, -1).reverse()];
  const holds = seq.map((_, i) => (i === 0 || i === keys.length - 1 ? END_HOLD_S : HOLD_S));
  const loop = holds.slice(0, -1).reduce((s, h) => s + h + MOVE_S, 0);
  let t = time % loop;
  for (let i = 0; i < seq.length - 1; i += 1) {
    if (t < holds[i]) return POSES[seq[i]];
    t -= holds[i];
    if (t < MOVE_S) return mix(POSES[seq[i]], POSES[seq[i + 1]], ease(t / MOVE_S));
    t -= MOVE_S;
  }
  return POSES[seq[0]];
}

function useClock(active) {
  const [time, setTime] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      setTime((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);
  return time;
}

function Figure({ p }) {
  const sh = along(p.hip, 180 - p.t, 28);
  const head = along(sh, 180 - p.t, 11);
  const el = along(sh, p.a1, 14);
  const hand = along(el, p.a2, 13);
  const kn = along(p.hip, p.l1, 18);
  const ft = along(kn, p.l2, 18);
  const toe = [ft[0] + 6 * Math.cos(rad(p.l2)), ft[1] - 6 * Math.sin(rad(p.l2))];
  const finger = along(hand, p.a2 + 40, 6 * (p.point ?? 0));
  const line = (a, b, color, w) => (
    <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={w} strokeLinecap="round" />
  );
  return (
    <g>
      {line(p.hip, kn, NAVY, 10)}
      {line(kn, ft, NAVY, 10)}
      {line(ft, toe, NAVY, 5)}
      {line(p.hip, sh, TEAL, 15)}
      <g transform={`rotate(${p.t} ${head[0]} ${head[1]})`}>
        <circle cx={head[0]} cy={head[1]} r="9" fill={SKIN} stroke={BLUE} strokeWidth="1.8" />
        <path d={`M${head[0] - 9.2} ${head[1] - 1.5} A9.2 9.2 0 0 1 ${head[0] + 9.2} ${head[1] - 1.5} Z`} fill="#fff" stroke={BLUE} strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx={head[0] + 4.2} cy={head[1] + 1.6} r="1.3" fill={BLUE} />
      </g>
      {line(sh, el, TEAL_DARK, 7)}
      {line(el, hand, TEAL_DARK, 7)}
      {p.point > 0.05 && line(hand, finger, SKIN, 2.6)}
      <circle cx={hand[0]} cy={hand[1]} r="3.6" fill={SKIN} stroke={BLUE} strokeWidth="1.2" />
    </g>
  );
}

// Salam is seen from behind, so "right" on screen is the child's right too.
function SalamBack({ reduced }) {
  const dur = '5s';
  const kt = '0;0.1;0.25;0.45;0.55;0.6;0.75;0.92;1';
  const anim = (values) =>
    !reduced && <animate attributeName="opacity" values={values} keyTimes={kt} dur={dur} repeatCount="indefinite" />;
  return (
    <>
      <path d="M38 102 C38 74 44 60 60 60 C76 60 82 74 82 102 Z" fill={TEAL} stroke={BLUE} strokeWidth="1.8" strokeLinejoin="round" />
      <g>
        {!reduced && (
          <animateTransform attributeName="transform" type="translate" values="0 0;0 0;4 0;4 0;0 0;0 0;-4 0;-4 0;0 0" keyTimes={kt} dur={dur} repeatCount="indefinite" />
        )}
        <circle cx="60" cy="44" r="14" fill="#3a2a20" stroke={BLUE} strokeWidth="1.8" />
        <path d="M68 33 C78 36 79 52 70 57 C67 52 66 40 68 33Z" fill={SKIN} stroke={BLUE} strokeWidth="1.4" opacity="0">
          {anim('0;0;1;1;0;0;0;0;0')}
        </path>
        <path d="M52 33 C42 36 41 52 50 57 C53 52 54 40 52 33Z" fill={SKIN} stroke={BLUE} strokeWidth="1.4" opacity="0">
          {anim('0;0;0;0;0;0;1;1;0')}
        </path>
        <path d="M45.6 42 A14.4 14.4 0 0 1 74.4 42 Z" fill="#fff" stroke={BLUE} strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="73" cy="45" r="1.4" fill={BLUE} opacity="0">
          {anim('0;0;1;1;0;0;0;0;0')}
        </circle>
        <circle cx="47" cy="45" r="1.4" fill={BLUE} opacity="0">
          {anim('0;0;0;0;0;0;1;1;0')}
        </circle>
      </g>
    </>
  );
}

/** Animated prayer movement: a kid figure moving into the pose, on a mat. */
export function PrayerMotion({ id, size = 84 }) {
  const reduced = useReducedMotion();
  const keys = MOVES[id];
  const time = useClock(!reduced && Boolean(keys));
  if (!keys && id !== 'MV-08') return null;
  return (
    <svg viewBox="14 8 96 102" width={size} height={(size * 102) / 96} role="img" aria-label={id} style={{ display: 'block' }}>
      <rect x="14" y="102" width="92" height="6" rx="3" fill={MAT} stroke="#d9b866" strokeWidth="1" />
      {id === 'MV-08' ? <SalamBack reduced={reduced} /> : <Figure p={reduced ? POSES[keys[keys.length - 1]] : poseAt(keys, time)} />}
    </svg>
  );
}
