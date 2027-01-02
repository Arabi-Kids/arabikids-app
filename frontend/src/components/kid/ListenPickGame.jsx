// Listening test questions (voice needed). Hudi plays a clip and the child taps
// the matching tile. mode 'name': hear the letter's name, pick the letter out
// of 3. mode 'vowel': hear the letter with a short vowel (ba / bi / bu), pick
// the written form out of the 3 vowel forms. Wrong taps wobble and stay;
// reports onWin({ mistakes }) like FindLetterGame.
import { useEffect, useMemo, useRef, useState } from 'react';
import CharacterAvatar from '../characters/CharacterAvatar.jsx';
import { shuffled } from '../../lib/contentHelpers.js';
import { playSuccess, playTap } from '../../lib/sounds.js';
import { SpeakerIcon } from '../icons/PracticalIcons.jsx';
import { StarIcon } from './KidIcons.jsx';

const VOWELS = [
  { key: 'fatha', mark: '\u064E' },
  { key: 'kasra', mark: '\u0650' },
  { key: 'damma', mark: '\u064F' },
];

// Alif carries a hamza when it takes a short vowel.
function vowelForm(letterId, glyph, v) {
  if (letterId === 'L01') return (v.key === 'kasra' ? '\u0625' : '\u0623') + v.mark;
  return glyph + v.mark;
}

export function vowelClipId(letterId, pickKey) {
  return `${letterId}.${pickKey}.ar`;
}

export default function ListenPickGame({ mode, target, others, audio, prompt, hearLabel, onWin }) {
  const vowel = useMemo(() => VOWELS[Math.floor(Math.random() * 3)], [target.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const clip = mode === 'vowel' ? vowelClipId(target.id, vowel.key) : `${target.id}.name.ar`;
  const tiles = useMemo(() => {
    if (mode === 'vowel') return shuffled(VOWELS.map((v) => ({ id: v.key, text: vowelForm(target.id, target.glyph, v) })));
    return shuffled([{ id: target.id, text: target.glyph }, ...shuffled(others).slice(0, 2).map((o) => ({ id: o.id, text: o.glyph }))]);
  }, [mode, target.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const answer = mode === 'vowel' ? vowel.key : target.id;
  const [wrong, setWrong] = useState([]);
  const [won, setWon] = useState(false);
  const mistakes = useRef(0);

  const hear = () => {
    audio.unlock?.();
    audio.play(clip);
  };
  useEffect(() => {
    const t = setTimeout(hear, 350);
    return () => clearTimeout(t);
  }, [clip]); // eslint-disable-line react-hooks/exhaustive-deps

  function pick(t) {
    if (won) return;
    if (t.id === answer) {
      playSuccess();
      setWon(true);
      onWin?.({ mistakes: mistakes.current });
    } else {
      playTap();
      mistakes.current += 1;
      setWrong((w) => [...w, t.id]);
      setTimeout(hear, 400);
    }
  }

  return (
    <div className="tb-pp">
      <div className="tb-pp-head">
        <CharacterAvatar id="hudi" state={won ? 'cheer' : 'point'} size={70} />
        <button type="button" className="tb-pp-letter tb-press tb-listen-btn" onClick={() => { playTap(); hear(); }} aria-label={hearLabel}>
          <SpeakerIcon size={64} />
        </button>
      </div>
      <p className="tb-pp-prompt">{prompt}</p>
      <div className="tb-pp-grid">
        {tiles.map((t) => (
          <button
            key={t.id}
            type="button"
            lang="ar"
            className={`tb-pp-tile tb-press tb-listen-tile${wrong.includes(t.id) ? ' is-wrong' : ''}${won && t.id === answer ? ' is-ok' : ''}`}
            onClick={() => pick(t)}
            data-id={t.id}
          >
            <span>{t.text}</span>
            {won && t.id === answer && <StarIcon on className="tb-tick" />}
          </button>
        ))}
      </div>
    </div>
  );
}
