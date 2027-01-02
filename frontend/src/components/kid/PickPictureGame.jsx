// "Which picture starts with this letter?" A visual test question (no voice needed).
// Shows a big letter and 3 pictures; the child taps the one whose word starts with it.
// Wrong taps wobble and stay; reports onWin({ mistakes }) like FindLetterGame.
import { useMemo, useRef, useState } from 'react';
import AnimalArt, { hasArt } from '../animals/AnimalArt.jsx';
import CharacterAvatar from '../characters/CharacterAvatar.jsx';
import { shuffled } from '../../lib/contentHelpers.js';
import { playSuccess, playTap } from '../../lib/sounds.js';
import { StarIcon } from './KidIcons.jsx';

function Pic({ item }) {
  if (hasArt(item.art)) return <AnimalArt name={item.art} size={84} />;
  return <span className="tb-emoji tb-emoji-sm">{item.emoji}</span>;
}

export default function PickPictureGame({ target, others, prompt, onWin, audio }) {
  // Only pictures that are real (art or emoji) and differ from the target's.
  const tiles = useMemo(
    () => shuffled([target, ...shuffled(others.filter((o) => (hasArt(o.art) || o.emoji !== '❔') && o.art !== target.art)).slice(0, 2)]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [target.id, others.map((o) => o.id).join(',')]
  );
  const [wrong, setWrong] = useState([]);
  const [won, setWon] = useState(false);
  const mistakes = useRef(0);

  function pick(t) {
    if (won) return;
    // Each picture says its word when tapped (the letter's picture-word clip).
    if (audio?.has?.(`${t.id}.word.ar`)) {
      audio.unlock?.();
      audio.play(`${t.id}.word.ar`);
    }
    if (t.id === target.id) {
      playSuccess();
      setWon(true);
      onWin?.({ mistakes: mistakes.current });
    } else {
      playTap();
      mistakes.current += 1;
      setWrong((w) => [...w, t.id]);
    }
  }

  return (
    <div className="tb-pp">
      <div className="tb-pp-head">
        <CharacterAvatar id="hudi" state={won ? 'cheer' : 'point'} size={70} />
        <span className="tb-pp-letter" lang="ar">{target.glyph}</span>
      </div>
      <p className="tb-pp-prompt">{prompt}</p>
      <div className="tb-pp-grid">
        {tiles.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tb-pp-tile tb-press${wrong.includes(t.id) ? ' is-wrong' : ''}${won && t.id === target.id ? ' is-ok' : ''}`}
            onClick={() => pick(t)}
            aria-label={t.english ?? t.name} data-id={t.id}
          >
            <Pic item={t} />
            {won && t.id === target.id && <StarIcon on className="tb-tick" />}
          </button>
        ))}
      </div>
    </div>
  );
}
