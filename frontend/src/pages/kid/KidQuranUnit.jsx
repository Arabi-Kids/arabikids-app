// One Qur'an unit in Design B. Route: /play/quran/:orderIndex
// New ayah: hear the reciter, then recite the ayahs learned so far. Whole surah:
// recite from memory, then hear the reciter go through it all. Same data as classic.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CharacterAvatar from '../../components/characters/CharacterAvatar.jsx';
import Confetti from '../../components/Confetti.jsx';
import PackReveal from '../../components/kid/PackReveal.jsx';
import { STARS_PER_PACK } from '../../lib/rewards.js';
import { StarIcon, SpeakerIcon, PlayIcon } from '../../components/kid/KidIcons.jsx';
import { useActiveChild } from '../../context/ActiveChildContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { getQuranUnits, getQuranUnitDetail, completeQuranUnitForChild } from '../../lib/db.js';
import { playReciterAudio, playFluencySurah } from '../../lib/quranAudio.js';
import { playCelebration, playTap } from '../../lib/sounds.js';
import '../../styles/toybox.css';

const COPY = {
  en: {
    back: 'Back', listenNew: 'A new ayah! Tap it to hear it.', recite: 'Now say all your ayahs. Tap one to check.',
    wholeHi: (n) => `Can you say all ${n} ayahs? Try first, then listen.`, playAll: 'Hear the whole surah', playing: 'Playing…',
    said: 'I said it!', done: 'Masha Allah!', star: 'Masha Allah! You earned a star!', toPack: '{n} more stars for a sticker pack', next: 'Next', all: 'All surahs', again: 'Play again',
    locked: 'This surah needs a plan. Ask a grown-up!', plan: 'For grown-ups', notFound: "We couldn't find this one.", ayah: (n) => `Ayah ${n}`,
  },
  ms: {
    back: 'Kembali', listenNew: 'Ayat baharu! Tekan untuk dengar.', recite: 'Sekarang baca semua ayatmu. Tekan untuk semak.',
    wholeHi: (n) => `Boleh baca semua ${n} ayat? Cuba dulu, kemudian dengar.`, playAll: 'Dengar seluruh surah', playing: 'Sedang main…',
    said: 'Saya sudah baca!', done: 'Masya-Allah!', star: 'Masya-Allah! Kamu dapat bintang!', toPack: '{n} bintang lagi untuk pek pelekat', next: 'Seterusnya', all: 'Semua surah', again: 'Main lagi',
    locked: 'Surah ini perlukan pelan. Tanya orang dewasa!', plan: 'Untuk orang dewasa', notFound: 'Tidak dijumpai.', ayah: (n) => `Ayat ${n}`,
  },
  ar: {
    back: 'رجوع', listenNew: 'آية جديدة! اضغط عليها لتسمعها.', recite: 'الآن اقرأ كل آياتك. اضغط على آية لتتأكد.',
    wholeHi: (n) => `هل تستطيع قراءة الآيات ${n} كلها؟ جرّب أولًا ثم استمع.`, playAll: 'استمع إلى السورة كاملة', playing: 'يُشغَّل…',
    said: 'قرأتها!', done: 'ما شاء الله!', star: 'ما شاء الله! ربحت نجمة!', toPack: 'باقي {n} نجوم لحزمة ملصقات', next: 'التالي', all: 'كل السور', again: 'العب مرة أخرى',
    locked: 'هذه السورة تحتاج اشتراكًا. اسأل أحد الكبار!', plan: 'للكبار', notFound: 'لم نجدها.', ayah: (n) => `الآية ${n}`,
  },
};

export default function KidQuranUnit() {
  const { orderIndex } = useParams();
  const { activeChild } = useActiveChild();
  const { language } = useLanguage();
  const c = COPY[language] ?? COPY.en;
  const [state, setState] = useState('loading'); // loading | ok | locked | missing
  const [unit, setUnit] = useState(null);
  const [ayahs, setAyahs] = useState([]);
  const [nextUnit, setNextUnit] = useState(null);
  const [playingAll, setPlayingAll] = useState(false);
  const [playing, setPlaying] = useState(null);
  const [finished, setFinished] = useState(false);
  const [reward, setReward] = useState(null);
  const [showPack, setShowPack] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setState('loading');
    setFinished(false);
    Promise.all([getQuranUnitDetail(orderIndex, language), getQuranUnits(language).catch(() => ({ surahs: [] }))])
      .then(([d, { surahs }]) => {
        if (d.notFound) return setState('missing');
        if (d.locked) return setState('locked');
        setUnit(d.unit);
        setAyahs(d.ayahs);
        // Next unit in the same surah, in syllabus order.
        const same = (surahs.find((s) => s.surahNumber === d.unit.surahNumber)?.units ?? []).sort((a, b) => a.orderIndex - b.orderIndex);
        setNextUnit(same.find((u) => u.orderIndex > d.unit.orderIndex) ?? null);
        setState('ok');
      })
      .catch(() => setState('missing'));
  }, [orderIndex, language]);

  const hear = (a) => {
    playTap();
    setPlaying(a.ayahNumber);
    const ok = playReciterAudio({ surah: unit.surahNumber, ayah: a.ayahNumber, surahName: unit.title }, { onEnd: () => setPlaying(null), onError: () => setPlaying(null) });
    if (ok === false) setPlaying(null);
  };
  const hearAll = () => {
    playTap();
    setPlayingAll(true);
    playFluencySurah(
      { surahNumber: unit.surahNumber, surahName: unit.title, ayahs: ayahs.map((a) => ({ ayah: a.ayahNumber })) },
      { onEnd: () => setPlayingAll(false), onError: () => setPlayingAll(false) }
    );
  };
  async function finish() {
    setFinished(true);
    playCelebration();
    setReward(null);
    if (activeChild && unit) {
      const r = await completeQuranUnitForChild({ childId: activeChild.id, quranUnitId: unit.id }).catch(() => null);
      setReward(r);
      setShowPack(!!r?.pack);
    }
  }

  const surahName = unit?.title?.split(/\s+[—-]\s+/)[0] ?? '';
  const top = (title) => (
    <div className="tb-top">
      <Link to="/play/quran" className="tb-round tb-press" aria-label={c.back}>
        <svg viewBox="0 0 24 24" aria-hidden="true" style={language === 'ar' ? { transform: 'scaleX(-1)' } : undefined}>
          <path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      <h1 className="tb-title">{title}</h1>
      <span style={{ width: 52 }} />
    </div>
  );
  const dir = language === 'ar' ? 'rtl' : 'ltr';

  if (state === 'loading') return <div className="tb"><div className="tb-loading">…</div></div>;
  if (state === 'locked' || state === 'missing') {
    return (
      <div className="tb" dir={dir}>
        {top('')}
        <div className="tb-guide"><CharacterAvatar id="hudi" state="think" size={110} /><p className="tb-bubbletalk">{state === 'locked' ? c.locked : c.notFound}</p></div>
        <Link to={state === 'locked' ? '/pricing' : '/play/quran'} className="tb-test tb-press">{state === 'locked' ? c.plan : c.all}</Link>
      </div>
    );
  }

  if (finished && reward?.pack && showPack) {
    return (
      <div className="tb" dir={dir}>
        <Confetti active />
        <PackReveal packId={reward.pack} stickers={reward.stickers ?? []} language={language}
          onClose={() => setShowPack(false)} onBook={() => navigate('/play/stickers')} />
      </div>
    );
  }

  if (finished) {
    const toPack = reward?.star ? STARS_PER_PACK - (reward.stars % STARS_PER_PACK) : null;
    return (
      <div className="tb" dir={dir}>
        <Confetti active />
        {top(surahName)}
        <div className="tb-win">
          <StarIcon on className="tb-bigstar" />
          <CharacterAvatar id="hudi" state="cheer" size={150} />
          <p className="tb-wintext">{reward?.star ? c.star : c.done}</p>
          {toPack !== null && toPack < STARS_PER_PACK && <p className="tb-packhint">{c.toPack.replace('{n}', toPack).replace(/^1 more stars/, '1 more star')}</p>}
        </div>
        {nextUnit && <Link to={`/play/quran/${nextUnit.orderIndex}`} className="tb-test tb-press" onClick={playTap}>{c.next}</Link>}
        <div className="tb-two">
          <button type="button" className="tb-ghost tb-press" onClick={() => { playTap(); setFinished(false); }}>{c.again}</button>
          <Link to="/play/quran" className="tb-ghost tb-press">{c.all}</Link>
        </div>
      </div>
    );
  }

  const isWhole = unit.unitType === 'fluency_check';
  const newAyah = isWhole ? null : ayahs[ayahs.length - 1];
  const before = isWhole ? ayahs : ayahs.slice(0, -1);

  return (
    <div className="tb" dir={dir}>
      {top(surahName)}
      <div className="tb-guide">
        <CharacterAvatar id="hudi" state="wave" size={90} />
        <p className="tb-bubbletalk">{isWhole ? c.wholeHi(ayahs.length) : c.listenNew}</p>
      </div>

      {newAyah && (
        <button type="button" className={`tb-ayahcard tb-press${playing === newAyah.ayahNumber ? ' is-on' : ''}`} onClick={() => hear(newAyah)}>
          <span className="tb-ayahcard-no">{c.ayah(newAyah.ayahNumber)}</span>
          <span className="tb-ayahcard-ar" lang="ar" dir="rtl">{newAyah.arabic}</span>
          {newAyah.transliteration && <span className="tb-ayahcard-tr">{newAyah.transliteration}</span>}
          {newAyah.translation && <span className="tb-ayahcard-en">{newAyah.translation}</span>}
          <span className="tb-word-hear" aria-hidden="true"><SpeakerIcon /></span>
        </button>
      )}

      {isWhole && (
        <button type="button" className="tb-test tb-press tb-playall" disabled={playingAll} onClick={hearAll}>
          <PlayIcon /> {playingAll ? c.playing : c.playAll}
        </button>
      )}

      {before.length > 0 && (
        <>
          {!isWhole && <h2 className="tb-h">{c.recite}</h2>}
          <div className="tb-ayahlist" style={isWhole ? { marginTop: 16 } : undefined}>
            {before.map((a) => (
              <button key={a.ayahNumber} type="button" className={`tb-ayahrow tb-press${playing === a.ayahNumber ? ' is-on' : ''}`} onClick={() => hear(a)}>
                <span className="tb-ayahrow-no">{a.ayahNumber}</span>
                <span className="tb-ayahrow-ar" lang="ar" dir="rtl">{a.arabic}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <button type="button" className="tb-test tb-press" onClick={finish}>{c.said}</button>
    </div>
  );
}
