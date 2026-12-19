// Today's feed on the kid home (/play): a short mix of 1-3 minute activities,
// chosen from what this child has done, missed and can open, and their age.
// Stable for the whole day (seeded by date + child), so the cards don't jump around.

function seeded(seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296);
}
function pick(list, rnd) {
  return list[Math.floor(rnd() * list.length)];
}

export function ageInYears(dob) {
  if (!dob) return null;
  const ms = Date.now() - new Date(dob).getTime();
  return Number.isFinite(ms) ? ms / (365.25 * 24 * 3600 * 1000) : null;
}

/**
 * letters: sorted index rows; done: Set of done ids; canOpen(row); missed: ids from the
 * stage test; age: years or null; childId for the seed. Returns up to 6 cards:
 * { key, kind: 'practice'|'new'|'replay'|'song'|'islam', letter?, stop?, to }
 */
export function buildFeed({ letters, done, canOpen, missed = [], age = null, childId = 'guest', islamStages = [1], today = new Date() }) {
  const rnd = seeded(`${today.toISOString().slice(0, 10)}-${childId}`);
  const young = age != null && age < 4;
  // Short single stops that suit the age: little ones trace, find and sing;
  // older ones also get the vowel sounds.
  const replayStops = young ? ['trace', 'find'] : ['find', 'trace', 'vowels'];
  const open = letters.filter(canOpen);
  const cards = [];
  const used = new Set();
  const add = (card) => {
    if (cards.length < 6 && !used.has(card.key)) {
      used.add(card.key);
      cards.push(card);
    }
  };

  // 1. Letters missed in a stage test come back first, as a quick "find" practice.
  open.filter((l) => missed.includes(l.id)).slice(0, 2)
    .forEach((l) => add({ key: `practice-${l.id}`, kind: 'practice', letter: l, stop: 'find', to: `/play/letters/${l.orderIndex}?stop=find` }));

  // 2. The next new letter (the whole lesson).
  const next = open.find((l) => !done.has(l.id));
  if (next) add({ key: `new-${next.id}`, kind: 'new', letter: next, to: `/play/letters/${next.orderIndex}` });

  // 3. One-stop replays of letters already done (or the next one if nothing is done yet).
  const doneOpen = open.filter((l) => done.has(l.id));
  const replayPool = doneOpen.length ? doneOpen : next ? [next] : [];
  for (let i = 0; i < 2 && replayPool.length; i += 1) {
    const l = pick(replayPool, rnd);
    const stop = pick(replayStops, rnd);
    add({ key: `replay-${l.id}-${stop}`, kind: 'replay', letter: l, stop, to: `/play/letters/${l.orderIndex}?stop=${stop}` });
  }

  // 4. A letter song.
  const songLetter = next ?? pick(replayPool, rnd);
  if (songLetter) add({ key: `song-${songLetter.id}`, kind: 'song', letter: songLetter, stop: 'sing', to: `/play/letters/${songLetter.orderIndex}?stop=sing` });

  // 5. One Islamic topic (wudu, prayer, du'as, adhkar), a different one each day.
  const islam = pick(islamStages, rnd) ?? 1;
  add({ key: `islam-${islam}`, kind: 'islam', stage: islam, to: `/play/islam/${islam}` });

  // Fill any gap with another replay.
  for (let i = 0; cards.length < 6 && i < 6 && replayPool.length; i += 1) {
    const l = pick(replayPool, rnd);
    const stop = pick(replayStops, rnd);
    add({ key: `replay-${l.id}-${stop}`, kind: 'replay', letter: l, stop, to: `/play/letters/${l.orderIndex}?stop=${stop}` });
  }
  return cards;
}
