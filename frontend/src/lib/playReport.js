import { supabase } from './supabase.js';
import { isFixtureMode, listContentIndex, listStickers } from './content.js';
import { getRewards } from './rewards.js';
import { getMissed } from './missedLetters.js';
import { LETTER_STAGES } from './letterStages.js';

// Parents' report for the Play & Learn screens: stars, packs, letters, stage tests,
// other topics, days played this week, recent activity and letters to practise.
// Reads only: child_content_progress (+ content_items.kind), child_rewards, sticker_book.

export const TOPIC_OF_KIND = {
  letter: 'letters', dua: 'duas', dhikr: 'adhkar', surah_verse: 'quran', manner: 'manners',
  wudu_lesson: 'wudu', wudu_step: 'wudu', wudu_breaker: 'wudu', wudu_dua: 'wudu', wudu_intention: 'wudu',
  prayer_time: 'salah', prayer_order: 'salah', movement: 'salah',
};
export const LETTER_COUNT = 28;
export const STAGE_COUNT = Object.keys(LETTER_STAGES).length;

const dayKey = (iso) => iso.slice(0, 10);

function summarise({ rows, rewards, stickerIds, letterIndex, missedIds }) {
  const done = rows.filter((r) => r.completedAt);
  const topics = {};
  for (const r of done) {
    const t = TOPIC_OF_KIND[r.kind];
    if (t) topics[t] = (topics[t] ?? 0) + 1;
  }
  const since = Date.now() - 7 * 864e5;
  const days = new Set(
    rows.map((r) => r.lastAt || r.completedAt).filter((d) => d && new Date(d).getTime() >= since).map(dayKey)
  );
  const labelOf = (id) => letterIndex.find((l) => l.id === id);
  const recent = [...done]
    .sort((a, b) => new Date(b.lastAt || b.completedAt) - new Date(a.lastAt || a.completedAt))
    .slice(0, 5)
    .map((r) => ({ id: r.itemId, kind: r.kind, label: r.label ?? labelOf(r.itemId)?.label ?? r.itemId, name: r.kind === 'letter' ? labelOf(r.itemId)?.sublabel ?? null : null, at: r.lastAt || r.completedAt }));
  return {
    stars: rewards.stars,
    packs: rewards.packsUnlocked,
    lettersDone: topics.letters ?? 0,
    stagesPassed: stickerIds.filter((s) => /^letter-stage-\d+$/.test(s)).length,
    topics,
    daysThisWeek: days.size,
    recent,
    practise: missedIds.map(labelOf).filter(Boolean).map((l) => ({ id: l.id, label: l.label, name: l.sublabel })),
  };
}

export async function getPlayReport(childId) {
  if (isFixtureMode) {
    const letterIndex = await listContentIndex('letter');
    const now = Date.now();
    const at = (d) => new Date(now - d * 864e5).toISOString();
    const rows = [
      ...letterIndex.slice(0, 7).map((l, i) => ({ itemId: l.id, kind: 'letter', completedAt: at(6 - i), lastAt: at(6 - i), label: l.label })),
      { itemId: 'DU-01', kind: 'dua', completedAt: at(2), lastAt: at(2), label: 'Dua before eating' },
      { itemId: 'WD-L1', kind: 'wudu_lesson', completedAt: at(1), lastAt: at(1), label: 'Wudu: washing hands' },
    ];
    return summarise({
      rows, rewards: await getRewards(childId), stickerIds: ['letter-stage-1'], letterIndex,
      missedIds: getMissed(childId).length ? getMissed(childId) : ['L03', 'L05'],
    });
  }
  const [{ data, error }, rewards, stickers, letterIndex] = await Promise.all([
    supabase.from('child_content_progress')
      .select('item_id, completed_at, last_attempt_at, content_items(kind, label)')
      .eq('child_id', childId),
    getRewards(childId),
    listStickers(childId),
    listContentIndex('letter').catch(() => []),
  ]);
  if (error) throw new Error(error.message);
  const rows = data.map((r) => ({
    itemId: r.item_id, kind: r.content_items?.kind ?? null, label: r.content_items?.label ?? null,
    completedAt: r.completed_at, lastAt: r.last_attempt_at,
  }));
  return summarise({ rows, rewards, stickerIds: stickers.map((s) => s.stickerId), letterIndex, missedIds: getMissed(childId) });
}
