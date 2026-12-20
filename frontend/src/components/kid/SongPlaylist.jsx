// Plays a list of song files one after another (used for the stage-end songs).
import { useEffect, useRef, useState } from 'react';
import { duckMusic, unduckMusic } from '../../lib/music.js';
import { playTap } from '../../lib/sounds.js';
import { PlayIcon } from './KidIcons.jsx';

export default function SongPlaylist({ songs, label, stopLabel }) {
  const audio = useRef(null);
  const [i, setI] = useState(-1); // index playing, -1 = stopped

  useEffect(() => () => { audio.current?.pause(); unduckMusic(); }, []);

  function playAt(n) {
    if (n >= songs.length) { setI(-1); unduckMusic(); return; }
    audio.current?.pause();
    const a = new Audio(songs[n].src);
    audio.current = a;
    a.addEventListener('ended', () => playAt(n + 1));
    a.addEventListener('error', () => playAt(n + 1));
    setI(n);
    duckMusic(0);
    a.play().catch(() => setI(-1));
  }

  function toggle() {
    playTap();
    if (i >= 0) { audio.current?.pause(); setI(-1); unduckMusic(); return; }
    playAt(0);
  }

  return (
    <div className="tb-playlist">
      <button type="button" className={`tb-sing tb-press${i >= 0 ? ' is-on' : ''}`} onClick={toggle}>
        <span className="tb-play-dot">{i >= 0 ? <span className="tb-stopsq" /> : <PlayIcon />}</span>
        {i >= 0 ? stopLabel : label}
      </button>
      <div className="tb-playlist-row" dir="rtl">
        {songs.map((s, n) => <span key={s.src} className={`tb-playlist-chip${n === i ? ' is-on' : ''}`} lang="ar">{s.glyph}</span>)}
      </div>
    </div>
  );
}
