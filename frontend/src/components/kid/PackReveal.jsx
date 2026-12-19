import { useState } from 'react';
import AnimalArt from '../animals/AnimalArt.jsx';
import { packName, stickerArt } from '../../lib/rewards.js';
import { playTap, playCelebration } from '../../lib/sounds.js';

const COPY = {
  en: { title: 'A new sticker pack!', tap: 'Tap to open', more: 'Keep playing', book: 'My stickers' },
  ms: { title: 'Pek pelekat baharu!', tap: 'Tekan untuk buka', more: 'Teruskan bermain', book: 'Pelekat saya' },
  ar: { title: 'حزمة ملصقات جديدة!', tap: 'اضغط لتفتحها', more: 'تابع اللعب', book: 'ملصقاتي' },
};

/** Full-screen "open your pack" moment: a wrapped pack, tap, four stickers pop out. */
export default function PackReveal({ packId, stickers, language, onClose, onBook }) {
  const c = COPY[language] ?? COPY.en;
  const [open, setOpen] = useState(false);
  return (
    <div className="tb-reveal" role="dialog" aria-modal="true" aria-label={c.title}>
      <h2 className="tb-reveal-title">{c.title}</h2>
      <p className="tb-reveal-name">{packName(packId, language)}</p>
      {!open ? (
        <button type="button" className="tb-packbox tb-press" onClick={() => { playCelebration(); setOpen(true); }}>
          <span className="tb-packbox-bow" aria-hidden="true" />
          <span className="tb-packbox-label">{c.tap}</span>
        </button>
      ) : (
        <>
          <div className="tb-reveal-grid">
            {stickers.map((s, i) => (
              <span key={s} className="tb-sticker is-new" style={{ animationDelay: `${i * 0.18}s` }}>
                <AnimalArt name={stickerArt(s)} size={92} />
              </span>
            ))}
          </div>
          <button type="button" className="tb-test tb-press" onClick={() => { playTap(); onBook(); }}>{c.book}</button>
          <button type="button" className="tb-ghost tb-press" onClick={() => { playTap(); onClose(); }}>{c.more}</button>
        </>
      )}
    </div>
  );
}
