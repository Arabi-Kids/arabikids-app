// Approved-audio player for the interactive upgrade (spec section 2).
//
// Rules this module enforces:
//  - Clips are addressed by audio_id; the manifest decides what exists.
//  - Only `approved` clips reach children (RLS hands non-admins nothing else).
//    An admin preview may also get `pending` clips, reported as such so the
//    UI can badge them.
//  - Nothing plays before a user tap: unlockAudio() must have been called
//    from a gesture handler (the lesson's "Start" button) first.
//  - A missing clip is not an error - callers show "audio coming soon".

import { getAudioManifest } from './content.js';
import { duckMusic, unduckMusic } from './music.js';

let manifest = null;
let manifestPromise = null;
let unlocked = false;
let current = null;

export function loadManifest(force = false) {
  if (force) {
    manifest = null;
    manifestPromise = null;
  }
  if (!manifestPromise) {
    manifestPromise = getAudioManifest()
      .then((m) => {
        manifest = m;
        textIndex = null;
        return m;
      })
      .catch(() => {
        manifest = new Map();
        return manifest;
      });
  }
  return manifestPromise;
}

// Arabic text -> approved clip id, so places that only know the Arabic text
// (the course lessons) can play the recorded voice instead of the device voice.
let textIndex = null;
const ARABIC_LETTERS = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';

export function normArabicText(text) {
  return String(text || '').normalize('NFC').replace(/[\s\u0640"“”().,!?:؟،]/g, '');
}

function buildTextIndex() {
  textIndex = new Map();
  if (!manifest) return;
  for (const [id, clip] of manifest) {
    if (!id.endsWith('.ar') || !clip.text || clip.status !== 'approved') continue;
    const key = normArabicText(clip.text);
    if (key && !textIndex.has(key)) textIndex.set(key, id);
  }
  // A bare letter (e.g. "ب") plays that letter's name clip.
  [...ARABIC_LETTERS].forEach((ch, i) => {
    const id = `L${String(i + 1).padStart(2, '0')}.name.ar`;
    if (manifest.has(id) && !textIndex.has(ch)) textIndex.set(ch, id);
  });
}

/** Approved clip id for this Arabic text, or null (manifest must be loaded). */
export function findClipIdByText(text) {
  if (!manifest) return null;
  if (!textIndex) buildTextIndex();
  return textIndex.get(normArabicText(text)) ?? null;
}

export function getClip(audioId) {
  return manifest?.get(audioId) ?? null;
}

export function isUnlocked() {
  return unlocked;
}

/** Call from a tap handler. Resumes/creates the audio context so later
 * programmatic plays (chant sequences, next clip) are allowed by browsers. */
export function unlockAudio() {
  unlocked = true;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) {
      const ctx = new Ctor();
      const buffer = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
      ctx.resume?.().catch(() => {});
    }
  } catch {
    // Best effort - HTMLAudioElement playback after a tap works regardless.
  }
}

export function stopClip() {
  if (current) {
    current.pause();
    current = null;
  }
}

/** Plays an approved (or admin-preview) clip. Returns
 * 'played' | 'preview' | 'missing' | 'locked'. */
export function playClip(audioId, { onStart, onEnd, rate = 1 } = {}) {
  if (!unlocked) return 'locked';
  const clip = getClip(audioId);
  if (!clip) return 'missing';

  stopClip();
  const audio = new Audio(clip.fileUrl);
  audio.playbackRate = rate;
  current = audio;
  // Background music: quieter under narration, silent while Arabic is spoken.
  audio.addEventListener('playing', () => duckMusic(/.ar$/.test(audioId) ? 0 : 0.28), { once: true });
  for (const ev of ['ended', 'error', 'pause']) audio.addEventListener(ev, unduckMusic, { once: true });
  audio.addEventListener('playing', () => onStart?.(), { once: true });
  audio.addEventListener('ended', () => onEnd?.(), { once: true });
  audio.addEventListener('error', () => onEnd?.(), { once: true });
  audio.play().catch(() => onEnd?.());
  return clip.status === 'approved' ? 'played' : 'preview';
}
