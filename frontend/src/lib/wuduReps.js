// How many times each wudu part is washed (the pack: repeat 3 times, right
// before left). WD-07 (wipe the head) is a single wipe here: the pack flags
// its repetition wording for the reviewer, so the app does not assert a count.
// WD-01 (intention) and WD-10 (order) are not washes.
const REPS = { 'WD-07': 1 };
const NOT_WASHED = ['WD-01', 'WD-10'];

export function washReps(id) {
  if (NOT_WASHED.includes(id)) return 0;
  return REPS[id] ?? 3;
}

const TIMES = { en: (n) => `${n} times`, ms: (n) => `${n} kali`, ar: (n) => `${n} مَرَّات` };
export function timesLabel(n, language) {
  return (TIMES[language] ?? TIMES.en)(n);
}
