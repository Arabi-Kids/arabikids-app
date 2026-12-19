import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { getPlayReport, LETTER_COUNT, STAGE_COUNT } from '../lib/playReport.js';
import { PACKS } from '../lib/rewards.js';

const COPY = {
  en: {
    title: 'Play & Learn report', sub: 'What your child did in the play screens.',
    stars: 'Stars earned', packs: 'Sticker packs', letters: 'Letters learned', stages: 'Stage tests passed', days: 'Days played this week',
    topics: 'Other topics', none: 'Nothing yet', practise: 'Letters to practise',
    practiseNote: 'Missed in a stage test, as saved on this device. They also appear in "Today\'s games".',
    practiseNone: 'No letters to practise right now.', recent: 'Recently finished', recentNone: 'Nothing finished yet.',
    open: 'Open the play screens', letter: 'Letter',
    t: { duas: 'Duas', adhkar: 'Adhkar', quran: 'Quran verses', manners: 'Manners', wudu: 'Wudu', salah: 'Prayer' },
  },
  ms: {
    title: 'Laporan Main & Belajar', sub: 'Apa yang anak anda buat di skrin bermain.',
    stars: 'Bintang dikumpul', packs: 'Pek pelekat', letters: 'Huruf dipelajari', stages: 'Ujian peringkat lulus', days: 'Hari bermain minggu ini',
    topics: 'Topik lain', none: 'Belum ada', practise: 'Huruf untuk dilatih',
    practiseNote: 'Tersilap dalam ujian peringkat, disimpan di peranti ini. Ia juga muncul dalam "Permainan hari ini".',
    practiseNone: 'Tiada huruf untuk dilatih sekarang.', recent: 'Baru selesai', recentNone: 'Belum ada yang selesai.',
    open: 'Buka skrin bermain', letter: 'Huruf',
    t: { duas: 'Doa', adhkar: 'Zikir', quran: 'Ayat al-Quran', manners: 'Adab', wudu: 'Wuduk', salah: 'Solat' },
  },
  ar: {
    title: 'تقرير العب وتعلَّم', sub: 'ما فعله طفلك في شاشات اللعب.',
    stars: 'النجوم', packs: 'حزم الملصقات', letters: 'الحروف المتعلَّمة', stages: 'اختبارات المراحل الناجحة', days: 'أيام اللعب هذا الأسبوع',
    topics: 'مواضيع أخرى', none: 'لا شيء بعد', practise: 'حروف للتدرّب',
    practiseNote: 'أخطأ فيها في اختبار مرحلة، محفوظة على هذا الجهاز. تظهر أيضًا في "ألعاب اليوم".',
    practiseNone: 'لا توجد حروف للتدرّب الآن.', recent: 'أُنجز مؤخرًا', recentNone: 'لم يُنجز شيء بعد.',
    open: 'افتح شاشات اللعب', letter: 'الحرف',
    t: { duas: 'الأدعية', adhkar: 'الأذكار', quran: 'آيات القرآن', manners: 'الآداب', wudu: 'الوضوء', salah: 'الصلاة' },
  },
};

/** Parents' view of the Design B play screens. Shown on /progress. */
export default function PlayReport({ childId }) {
  const { language } = useLanguage();
  const c = COPY[language] ?? COPY.en;
  const [r, setR] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setR(null);
    getPlayReport(childId).then(setR).catch((e) => setError(e.message));
  }, [childId]);

  if (error) return <p className="error-text">{error}</p>;
  if (!r) return null;

  const topicRows = Object.entries(c.t).map(([k, name]) => [name, r.topics[k] ?? 0]).filter(([, n]) => n > 0);
  const date = (iso) => new Date(iso).toLocaleDateString(language === 'ar' ? 'ar' : language === 'ms' ? 'ms-MY' : 'en-GB', { day: 'numeric', month: 'short' });

  return (
    <section className="play-report" aria-labelledby="play-report-title">
      <h2 id="play-report-title" style={{ color: 'var(--color-blue)', marginBottom: 4 }}>{c.title}</h2>
      <p style={{ marginTop: 0, color: '#6b7a8a' }}>{c.sub}</p>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
        <div className="stat-card"><div className="stat-value">⭐ {r.stars}</div><div className="stat-label">{c.stars}</div></div>
        <div className="stat-card"><div className="stat-value">{r.packs} / {PACKS.length}</div><div className="stat-label">{c.packs}</div></div>
        <div className="stat-card"><div className="stat-value">{r.lettersDone} / {LETTER_COUNT}</div><div className="stat-label">{c.letters}</div></div>
        <div className="stat-card"><div className="stat-value">{r.stagesPassed} / {STAGE_COUNT}</div><div className="stat-label">{c.stages}</div></div>
        <div className="stat-card"><div className="stat-value">{r.daysThisWeek} / 7</div><div className="stat-label">{c.days}</div></div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginTop: 0, color: 'var(--color-blue)' }}>{c.practise}</h3>
        {r.practise.length ? (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {r.practise.map((l) => (
                <Link key={l.id} to={`/play/letters/${Number(l.id.slice(1))}?stop=find`} className="badge" style={{ fontSize: '1rem', padding: '6px 12px', textDecoration: 'none' }}>
                  <bdi lang="ar" style={{ fontSize: '1.3rem' }}>{l.label}</bdi> {l.name}
                </Link>
              ))}
            </div>
            <p style={{ margin: '8px 0 0', fontSize: '0.85rem', color: '#6b7a8a' }}>{c.practiseNote}</p>
          </>
        ) : <p style={{ margin: 0, color: '#6b7a8a' }}>{c.practiseNone}</p>}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginTop: 0, color: 'var(--color-blue)' }}>{c.topics}</h3>
        {topicRows.length ? (
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            {topicRows.map(([name, n]) => <li key={name}><b>{n}</b> · {name}</li>)}
          </ul>
        ) : <p style={{ margin: 0, color: '#6b7a8a' }}>{c.none}</p>}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginTop: 0, color: 'var(--color-blue)' }}>{c.recent}</h3>
        {r.recent.length ? (
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            {r.recent.map((x) => <li key={x.id}>{x.kind === 'letter' ? <>{c.letter} <bdi lang="ar" style={{ fontSize: '1.2rem' }}>{x.label}</bdi>{x.name ? ` (${x.name})` : ''}</> : <bdi>{x.label}</bdi>} <span style={{ color: '#6b7a8a' }}>· {date(x.at)}</span></li>)}
          </ul>
        ) : <p style={{ margin: 0, color: '#6b7a8a' }}>{c.recentNone}</p>}
      </div>

      <Link to="/play" className="btn btn-primary" style={{ marginBottom: 32 }}>{c.open}</Link>
    </section>
  );
}
