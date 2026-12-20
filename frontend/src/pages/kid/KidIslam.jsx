// Islamic topics in Design B (bubbly toy box). Route: /play/islam
// The 10 Practical Life stages as big picture cards. Same rules as the classic hub:
// stage 1 is free, the rest need a plan.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CharacterAvatar from '../../components/characters/CharacterAvatar.jsx';
import AnimalArt from '../../components/animals/AnimalArt.jsx';
import { StarIcon, LockIcon } from '../../components/kid/KidIcons.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useActiveChild } from '../../context/ActiveChildContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { listContentIndex, listCompletedContentIds, isFixtureMode } from '../../lib/content.js';
import { demonstratorIds } from '../../lib/characters.config.js';
import { playTap } from '../../lib/sounds.js';
import '../../styles/toybox.css';

export const ISLAM_STAGES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
// A picture from our own art for each stage.
export const ISLAM_ART = { 1: 'bucket', 2: 'calendar', 3: 'carpet', 4: 'talk', 5: 'mosque', 6: 'house', 7: 'apple', 8: 'moon', 9: 'road', 10: 'sun' };
const COLORS = [
  { c: 'var(--tb-teal)', d: 'var(--tb-teal-d)' },
  { c: 'var(--tb-violet)', d: 'var(--tb-violet-d)' },
  { c: 'var(--tb-pink)', d: 'var(--tb-pink-d)' },
  { c: 'var(--tb-gold)', d: 'var(--tb-gold-d)' },
];
const COPY = {
  en: { title: 'Islam', back: 'Back', hi: 'Pick something to learn with your friend!', free: 'Free', soon: 'Soon' },
  ms: { title: 'Islam', back: 'Kembali', hi: 'Pilih sesuatu untuk belajar dengan kawanmu!', free: 'Percuma', soon: 'Nanti' },
  ar: { title: 'الإسلام', back: 'رجوع', hi: 'اختر شيئًا لتتعلّمه مع صديقك!', free: 'مجاني', soon: 'قريبًا' },
};

export const islamStageOpen = (n, entitled) => n === 1 || entitled || isFixtureMode;

export default function KidIslam() {
  const { language, t } = useLanguage();
  const c = COPY[language] ?? COPY.en;
  const names = t('interactive.practical.stageNames') ?? {};
  const { isPaid, isAdmin } = useAuth();
  const { activeChild } = useActiveChild();
  const entitled = isPaid() || isAdmin();
  const [index, setIndex] = useState(null);
  const [done, setDone] = useState(new Set());

  useEffect(() => {
    listContentIndex().then((rows) => setIndex(rows.filter((r) => r.stageNo != null && r.kind !== 'letter' && r.kind !== 'position'))).catch(() => setIndex([]));
  }, []);
  useEffect(() => {
    if (!activeChild) return;
    listCompletedContentIds(activeChild.id).then((ids) => setDone(new Set(ids))).catch(() => {});
  }, [activeChild?.id]);

  const { demonstrator, friend } = demonstratorIds(activeChild);
  if (!index) return <div className="tb"><div className="tb-loading">…</div></div>;

  return (
    <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <div className="tb-top">
        <Link to="/play" className="tb-round tb-press" aria-label={c.back}>
          <svg viewBox="0 0 24 24" aria-hidden="true" style={language === 'ar' ? { transform: 'scaleX(-1)' } : undefined}>
            <path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <h1 className="tb-title">{c.title}</h1>
        <span style={{ width: 52 }} />
      </div>

      <div className="tb-guide">
        <span className="tb-duo">
          <CharacterAvatar id={demonstrator} state="wave" size={84} />
          <CharacterAvatar id={friend} state="idle" size={64} />
        </span>
        <p className="tb-bubbletalk">{c.hi}</p>
      </div>

      <div className="tb-topics">
        {ISLAM_STAGES.map((n, i) => {
          const ids = index.filter((r) => r.stageNo === n).map((r) => r.id);
          const ready = ids.length > 0;
          const open = islamStageOpen(n, entitled);
          const finished = ready && ids.some((id) => done.has(id));
          const col = COLORS[i % COLORS.length];
          const body = (
            <>
              <span className="tb-topic-art"><AnimalArt name={ISLAM_ART[n]} size={78} /></span>
              <span className="tb-topic-name">{names[n] ?? n}</span>
              {n === 1 && !entitled && <span className="tb-topic-tag">{c.free}</span>}
              {!ready && <span className="tb-topic-tag">{c.soon}</span>}
              {finished && <StarIcon on className="tb-tick" />}
              {!open && <span className="tb-topic-lock" aria-hidden="true"><LockIcon /></span>}
            </>
          );
          return ready ? (
            <Link key={n} to={open ? `/play/islam/${n}` : '/pricing'} onClick={playTap}
              className={`tb-topic tb-press${open ? '' : ' is-locked'}`} style={{ '--c': col.c, '--d': col.d }}>
              {body}
            </Link>
          ) : (
            <div key={n} className="tb-topic tb-press is-locked" style={{ '--c': col.c, '--d': col.d }}>{body}</div>
          );
        })}
      </div>
    </div>
  );
}
