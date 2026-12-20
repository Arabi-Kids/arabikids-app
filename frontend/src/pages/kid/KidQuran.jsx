// Qur'an in Design B. Route: /play/quran
// Each surah is a candy tray of ayah bubbles (plus a "whole surah" check), and a
// Qur'an word of the day. Same data and rules as the classic Qur'an hub.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CharacterAvatar from '../../components/characters/CharacterAvatar.jsx';
import { StarIcon, SpeakerIcon, LockIcon } from '../../components/kid/KidIcons.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useActiveChild } from '../../context/ActiveChildContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { getQuranUnits, getQuranWordConnections, listQuranDoneIds } from '../../lib/db.js';
import { speakSmart } from '../../lib/speech.js';
import { playTap } from '../../lib/sounds.js';
import '../../styles/toybox.css';

const COLORS = [
  { c: 'var(--tb-teal)', d: 'var(--tb-teal-d)' },
  { c: 'var(--tb-violet)', d: 'var(--tb-violet-d)' },
  { c: 'var(--tb-pink)', d: 'var(--tb-pink-d)' },
  { c: 'var(--tb-gold)', d: 'var(--tb-gold-d)' },
];
const COPY = {
  en: { title: "Qur'an", back: 'Back', hi: 'Learn one ayah at a time with Hudi!', whole: 'Whole surah', ayahs: (n) => `${n} ayahs`, word: 'Word of the day', next: 'Another word', plan: 'Grown-ups: get a plan for more surahs' },
  ms: { title: 'Al-Quran', back: 'Kembali', hi: 'Belajar satu ayat demi satu bersama Hudi!', whole: 'Seluruh surah', ayahs: (n) => `${n} ayat`, word: 'Perkataan hari ini', next: 'Perkataan lain', plan: 'Orang dewasa: dapatkan pelan untuk lebih banyak surah' },
  ar: { title: 'القرآن', back: 'رجوع', hi: 'تعلّم آية آية مع هُدهُد!', whole: 'السورة كاملة', ayahs: (n) => `${n} آيات`, word: 'كلمة اليوم', next: 'كلمة أخرى', plan: 'للكبار: اشترك لسور أكثر' },
};

/** "Ayah 3" -> 3, taken from the unit's place in its surah. */
const ayahNo = (unit) => unit.ayahNumber ?? Number(String(unit.title).match(/(\d+)\s*$/)?.[1]);

export default function KidQuran() {
  const { language } = useLanguage();
  const c = COPY[language] ?? COPY.en;
  const { isPaid, isAdmin } = useAuth();
  const { activeChild } = useActiveChild();
  const entitled = isPaid() || isAdmin();
  const [surahs, setSurahs] = useState(null);
  const [words, setWords] = useState([]);
  const [done, setDone] = useState(new Set());
  const [w, setW] = useState(0);

  useEffect(() => {
    Promise.all([getQuranUnits(language), getQuranWordConnections(language).catch(() => [])])
      .then(([{ surahs: s }, ws]) => { setSurahs(s); setWords(ws); })
      .catch(() => setSurahs([]));
  }, [language]);
  useEffect(() => {
    listQuranDoneIds(activeChild?.id).then((ids) => setDone(new Set(ids))).catch(() => {});
  }, [activeChild?.id]);

  // Start the word of the day on a different word each day.
  const dayStart = useMemo(() => (words.length ? Math.floor(Date.now() / 864e5) % words.length : 0), [words.length]);
  if (!surahs) return <div className="tb"><div className="tb-loading">…</div></div>;
  const word = words.length ? words[(dayStart + w) % words.length] : null;
  const anyHidden = !entitled && surahs.some((s) => s.units.length === 0);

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
        <CharacterAvatar id="hudi" state="wave" size={90} />
        <p className="tb-bubbletalk">{c.hi}</p>
      </div>

      {surahs.map((s, i) => {
        const col = COLORS[i % COLORS.length];
        const ayahUnits = s.units.filter((u) => u.unitType === 'surah_corner').sort((a, b) => ayahNo(a) - ayahNo(b));
        const fluency = s.units.find((u) => u.unitType === 'fluency_check');
        const locked = s.units.length === 0;
        return (
          <section key={s.surahNumber} className={`tb-tray${locked ? ' is-locked' : ''}`} style={{ '--c': col.c, '--d': col.d }}>
            <div className="tb-tray-head">
              <span className="tb-tray-name">{s.name}</span>
              <span className="tb-surah-ar" lang="ar">{s.nameArabic}</span>
            </div>
            {locked ? (
              <Link to="/pricing" className="tb-tray-note" style={{ textDecoration: 'none' }}>
                <LockIcon /> {c.ayahs(s.totalAyahs)}
              </Link>
            ) : (
              <>
                <div className="tb-ayahs">
                  {ayahUnits.map((u) => (
                    <Link key={u.id} to={`/play/quran/${u.orderIndex}`} className="tb-ayah tb-press" onClick={playTap} aria-label={u.title}>
                      {ayahNo(u)}
                      {done.has(u.id) && <StarIcon on className="tb-tick" />}
                    </Link>
                  ))}
                </div>
                {fluency && (
                  <Link to={`/play/quran/${fluency.orderIndex}`} className="tb-wholesurah tb-press" onClick={playTap}>
                    <SpeakerIcon /> {c.whole}
                    {done.has(fluency.id) && <StarIcon on className="tb-tick" />}
                  </Link>
                )}
              </>
            )}
          </section>
        );
      })}
      {anyHidden && <Link to="/pricing" className="tb-tray-note" style={{ textDecoration: 'none' }}>{c.plan}</Link>}

      {word && (
        <section className="tb-word" aria-label={c.word}>
          <h2 className="tb-h" style={{ marginTop: 0 }}>{c.word}</h2>
          <button type="button" className="tb-word-card tb-press" onClick={() => { playTap(); speakSmart(word.arabicCitation); }}>
            <span className="tb-word-ar" lang="ar" dir="rtl">{word.arabicCitation}</span>
            <span className="tb-word-en">{word.translation}</span>
            <span className="tb-word-ref">{word.reference}</span>
            <span className="tb-word-hear" aria-hidden="true"><SpeakerIcon /></span>
          </button>
          <button type="button" className="tb-ghost tb-press" style={{ marginTop: 14, width: '100%' }} onClick={() => { playTap(); setW((x) => x + 1); }}>{c.next}</button>
        </section>
      )}
    </div>
  );
}
