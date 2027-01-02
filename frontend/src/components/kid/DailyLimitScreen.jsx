import { Link } from 'react-router-dom';
import CharacterAvatar from '../characters/CharacterAvatar.jsx';
import { FREE_DAILY_LIMIT } from '../../lib/dailyLimit.js';

const T = {
  en: { say: `Great playing today! You did ${FREE_DAILY_LIMIT} activities. Come back tomorrow for more!`, again: 'Play again what you did today', home: 'Home', grownups: 'For grown-ups: unlimited play' },
  ms: { say: `Hebat bermain hari ini! Kamu buat ${FREE_DAILY_LIMIT} aktiviti. Datang lagi esok!`, again: 'Main semula aktiviti hari ini', home: 'Laman utama', grownups: 'Untuk orang dewasa: main tanpa had' },
  ar: { say: `لعبت رائعًا اليوم! أنهيت ${FREE_DAILY_LIMIT} أنشطة. عد غدًا للمزيد!`, again: 'أعد ما لعبته اليوم', home: 'الرئيسية', grownups: 'للكبار: لعب بلا حدود' },
};

/** Shown when a free family's child has used today's activities. */
export default function DailyLimitScreen({ language, top, backTo = '/play' }) {
  const c = T[language] ?? T.en;
  return (
    <div className="tb" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      {top}
      <div className="tb-guide">
        <CharacterAvatar id="hudi" state="cheer" size={120} />
        <p className="tb-bubbletalk">{c.say}</p>
      </div>
      <Link to={backTo} className="tb-test tb-press">{c.home}</Link>
      <p style={{ textAlign: 'center', marginTop: 14 }}>
        <Link to="/pricing" style={{ color: '#fff', fontWeight: 700 }}>{c.grownups}</Link>
      </p>
    </div>
  );
}
