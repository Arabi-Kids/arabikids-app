// Sticker book in Design B. Route: /play/stickers
// Stars fill up 5 at a time; every 5 opens the next pack (lib/rewards.js).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AnimalArt from '../../components/animals/AnimalArt.jsx';
import { StarIcon } from '../../components/kid/KidIcons.jsx';
import { useActiveChild } from '../../context/ActiveChildContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { PACKS, STARS_PER_PACK, getRewards, listPackStickers, packName, stickerArt } from '../../lib/rewards.js';
import '../../styles/toybox.css';

const COPY = {
  en: { title: 'My stickers', back: 'Back', toPack: (n) => `${n} more ${n === 1 ? 'star' : 'stars'} for a new pack!`, allDone: 'You opened every pack!', play: "Let's play" },
  ms: { title: 'Pelekat saya', back: 'Kembali', toPack: (n) => `${n} bintang lagi untuk pek baharu!`, allDone: 'Kamu sudah buka semua pek!', play: 'Jom main' },
  ar: { title: 'ملصقاتي', back: 'رجوع', toPack: (n) => (n === 1 ? 'نجمة واحدة لحزمة جديدة!' : `باقي ${n} نجوم لحزمة جديدة!`), allDone: 'فتحت كل الحزم!', play: 'هيا نلعب' },
};

export default function KidStickers() {
  const { activeChild } = useActiveChild();
  const { language } = useLanguage();
  const c = COPY[language] ?? COPY.en;
  const [rewards, setRewards] = useState({ stars: 0, packsUnlocked: 0 });
  const [owned, setOwned] = useState(new Set());

  useEffect(() => {
    getRewards(activeChild?.id).then(setRewards).catch(() => {});
    listPackStickers(activeChild?.id).then((ids) => setOwned(new Set(ids))).catch(() => {});
  }, [activeChild?.id]);

  const inPack = rewards.stars % STARS_PER_PACK;
  const allOpen = rewards.packsUnlocked >= PACKS.length;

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

      <div className="tb-starbar" role="status">
        <div className="tb-starbar-stars">
          {Array.from({ length: STARS_PER_PACK }, (_, i) => <StarIcon key={i} on={i < inPack} />)}
        </div>
        <p>{allOpen ? c.allDone : c.toPack(STARS_PER_PACK - inPack)}</p>
      </div>

      {PACKS.map((p, i) => {
        const open = p.stickers.some((s) => owned.has(s));
        return (
          <section key={p.id} className={`tb-pack${open ? '' : ' is-locked'}`} aria-label={packName(p.id, language)}>
            <h2>{open ? packName(p.id, language) : `${i + 1}`}</h2>
            <div className="tb-pack-row">
              {p.stickers.map((s) => (owned.has(s) ? (
                <span key={s} className="tb-sticker"><AnimalArt name={stickerArt(s)} size={54} /></span>
              ) : (
                <span key={s} className="tb-sticker is-empty" aria-hidden="true">?</span>
              )))}
            </div>
          </section>
        );
      })}

      <Link to="/play/letters" className="tb-test tb-press">{c.play}</Link>
    </div>
  );
}
