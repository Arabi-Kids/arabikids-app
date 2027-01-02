// One Islamic topic in Design B. Route: /play/islam/:stageNo
// Same syllabus and flows as the classic Practical Life stage (wudu, prayer, du'as,
// adhkar), inside the toy-box frame, with a star (and sticker packs) on finishing.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CharacterAvatar from '../../components/characters/CharacterAvatar.jsx';
import Confetti from '../../components/Confetti.jsx';
import PackReveal from '../../components/kid/PackReveal.jsx';
import { StarIcon } from '../../components/kid/KidIcons.jsx';
import DemonstratorPicker from '../../components/practical/DemonstratorPicker.jsx';
import WuduFlow from '../../components/practical/WuduFlow.jsx';
import AdhkarFlow from '../../components/practical/AdhkarFlow.jsx';
import DuaFlow from '../../components/practical/DuaFlow.jsx';
import BrowseFlow from '../../components/practical/BrowseFlow.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import DailyLimitScreen from '../../components/kid/DailyLimitScreen.jsx';
import { startActivity } from '../../lib/dailyLimit.js';
import { useActiveChild } from '../../context/ActiveChildContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useAudio from '../../hooks/useAudio.js';
import { getContentItems, listSeenIntroIds, markIntroSeen, completeContentItems, awardStickers } from '../../lib/content.js';
import { completeActivity, STARS_PER_PACK } from '../../lib/rewards.js';
import { demonstratorIds } from '../../lib/characters.config.js';
import { ageFromDob } from '../../lib/db.js';
import { playCelebration, playTap } from '../../lib/sounds.js';
import { ISLAM_STAGES, islamStageOpen } from './KidIslam.jsx';
import '../../styles/toybox.css';

const COMPLETABLE = ['wudu_lesson', 'dhikr', 'dua', 'movement', 'prayer_time', 'phrase', 'prayer_order', 'manner'];
const COPY = {
  en: { back: 'Back', done: 'You earned a star!', doneAgain: 'Great job!', toPack: '{n} more stars for a sticker pack', next: 'Next topic', all: 'All topics', again: 'Play again', locked: 'This needs a plan. Ask a grown-up!', plan: 'For grown-ups' },
  ms: { back: 'Kembali', done: 'Kamu dapat bintang!', doneAgain: 'Syabas!', toPack: '{n} bintang lagi untuk pek pelekat', next: 'Topik seterusnya', all: 'Semua topik', again: 'Main lagi', locked: 'Ini perlukan pelan. Tanya orang dewasa!', plan: 'Untuk orang dewasa' },
  ar: { back: 'رجوع', done: 'ربحت نجمة!', doneAgain: 'أحسنت!', toPack: 'باقي {n} نجوم لحزمة ملصقات', next: 'الموضوع التالي', all: 'كل المواضيع', again: 'العب مرة أخرى', locked: 'هذا يحتاج اشتراكًا. اسأل أحد الكبار!', plan: 'للكبار' },
};

function stickersFor(n, items) {
  if (n === 1) return ['wudu-hero'];
  if (n === 10) return ['adhkar-stage'];
  if (n >= 6) return items.filter((i) => i.kind === 'dua').map((i) => `dua-${i.id}`);
  return [`practical-stage-${n}`];
}

export default function KidIslamStage() {
  const { stageNo } = useParams();
  const n = Math.min(ISLAM_STAGES.length, Math.max(1, Number(stageNo) || 1));
  const navigate = useNavigate();
  const { isPaid, isAdmin } = useAuth();
  const { activeChild } = useActiveChild();
  const { language, t } = useLanguage();
  const c = COPY[language] ?? COPY.en;
  const copy = t('interactive.practical');
  const audioCopy = t('interactive.intro');
  const audio = useAudio();
  const open = islamStageOpen(n, isPaid() || isAdmin());

  const [items, setItems] = useState([]);
  const [hostLines, setHostLines] = useState([]);
  const [seen, setSeen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [chosen, setChosen] = useState(null);
  const [reward, setReward] = useState(null); // set when finished
  const [showPack, setShowPack] = useState(false);
  const [limited, setLimited] = useState(false);
  const [round, setRound] = useState(0); // remounts the flow for "Play again"
  const introId = `practical-stage-${n}`;

  useEffect(() => {
    if (!open) { setLoading(false); return undefined; }
    let cancelled = false;
    setLoading(true);
    setReward(null);
    (async () => {
      try {
        const [stageItems, lines] = await Promise.all([getContentItems({ stageNo: n }), getContentItems({ kind: 'host_line' })]);
        if (cancelled) return;
        const topicItems = stageItems.filter((i) => i.kind !== 'letter' && i.kind !== 'position');
        if (activeChild && !isPaid() && !isAdmin() && topicItems.length && (await startActivity(activeChild.id, topicItems[0].id)) === 'limit') {
          if (!cancelled) setLimited(true);
          return;
        }
        if (cancelled) return;
        setItems(topicItems);
        setHostLines(lines.filter((l) => l.data.character === 'practical'));
        if (activeChild) {
          const ids = await listSeenIntroIds(activeChild.id).catch(() => []);
          if (!cancelled) setSeen(ids.includes(introId));
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [n, open, activeChild?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleFinish() {
    setSubmitting(true);
    setError('');
    // One star per topic: the first item goes through complete_activity (star + packs),
    // the rest are saved as plain progress.
    const ids = items.filter((i) => COMPLETABLE.includes(i.kind)).map((i) => i.id);
    const [first, ...rest] = ids;
    let r = { star: false };
    try {
      if (activeChild && rest.length) await completeContentItems({ childId: activeChild.id, itemIds: rest });
      if (first) r = await completeActivity(activeChild?.id, first);
      if (activeChild) await awardStickers(activeChild.id, stickersFor(n, items)).catch(() => {});
    } catch (err) {
      setError(err.message);
    }
    setSubmitting(false);
    setReward(r);
    if (r.pack) setShowPack(true);
    playCelebration();
  }

  const top = (title) => (
    <div className="tb-top">
      <Link to="/play/islam" className="tb-round tb-press" aria-label={c.back}>
        <svg viewBox="0 0 24 24" aria-hidden="true" style={language === 'ar' ? { transform: 'scaleX(-1)' } : undefined}>
          <path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      <h1 className="tb-title">{title}</h1>
      <span style={{ width: 52 }} />
    </div>
  );
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const title = copy.stageNames?.[n] ?? '';

  if (loading) return <div className="tb"><div className="tb-loading">…</div></div>;
  if (limited) return <DailyLimitScreen language={language} top={top('')} backTo="/play/islam" />;
  if (!open) {
    return (
      <div className="tb" dir={dir}>
        {top(title)}
        <div className="tb-guide"><CharacterAvatar id="hudi" state="think" size={110} /><p className="tb-bubbletalk">{c.locked}</p></div>
        <Link to="/pricing" className="tb-test tb-press">{c.plan}</Link>
      </div>
    );
  }

  const { demonstrator, friend } = demonstratorIds(chosen ? { demonstrator: chosen } : activeChild);
  audio.setVoice(demonstrator);

  if (reward && showPack && reward.pack) {
    return (
      <div className="tb" dir={dir}>
        <Confetti active />
        <PackReveal packId={reward.pack} stickers={reward.stickers ?? []} language={language}
          onClose={() => setShowPack(false)} onBook={() => navigate('/play/stickers')} />
      </div>
    );
  }

  if (reward) {
    const toPack = reward.star ? STARS_PER_PACK - (reward.stars % STARS_PER_PACK) : null;
    return (
      <div className="tb" dir={dir}>
        <Confetti active />
        {top(title)}
        <div className="tb-win">
          <StarIcon on className="tb-bigstar" />
          <span className="tb-duo">
            <CharacterAvatar id={demonstrator} state="cheer" size={130} />
            <CharacterAvatar id={friend} state="cheer" size={100} />
          </span>
          <p className="tb-wintext">{!reward.star && activeChild ? c.doneAgain : c.done}</p>
          {toPack !== null && toPack < STARS_PER_PACK && <p className="tb-packhint">{c.toPack.replace('{n}', toPack).replace(/^1 more stars/, '1 more star')}</p>}
          {error && <p className="tb-packhint">{error}</p>}
        </div>
        {n < ISLAM_STAGES.length && (
          <Link to={`/play/islam/${n + 1}`} className="tb-test tb-press" onClick={playTap}>{c.next}</Link>
        )}
        <div className="tb-two">
          <button type="button" className="tb-ghost tb-press" onClick={() => { playTap(); setReward(null); setRound((x) => x + 1); }}>{c.again}</button>
          <Link to="/play/islam" className="tb-ghost tb-press">{c.all}</Link>
        </div>
      </div>
    );
  }

  const flowProps = {
    stageNo: n, items, hostLines, demonstratorId: demonstrator, friendId: friend, language, audio, seen, copy, audioCopy,
    reward: {
      completed: false, submitting, error, cheering: false, onFinish: handleFinish,
      onIntroDone: () => { if (activeChild) markIntroSeen(activeChild.id, introId).catch(() => {}); },
    },
  };

  return (
    <div className="tb" dir={dir}>
      {top(title)}
      <div className="tb-stage tb-islam" key={round}>
        {activeChild && !activeChild.demonstrator && !chosen ? (
          <DemonstratorPicker copy={copy} onChosen={setChosen} />
        ) : n === 1 ? (
          <WuduFlow {...flowProps} ageYears={activeChild ? ageFromDob(activeChild.dateOfBirth) : null} />
        ) : n === 10 ? (
          <AdhkarFlow {...flowProps} />
        ) : n >= 6 ? (
          <DuaFlow {...flowProps} />
        ) : (
          <BrowseFlow {...flowProps} />
        )}
      </div>
    </div>
  );
}
