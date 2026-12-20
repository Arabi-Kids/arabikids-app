import { supabase } from './supabase.js';
import { isFixtureMode, completeContentItem, listStickers } from './content.js';

// Stars and sticker packs (supabase/add_playlearn_structure.sql + seed_sticker_packs.sql).
// One star the first time a child finishes an activity; every 5 stars opens the next pack.
export const STARS_PER_PACK = 5;

// Same rows as seed_sticker_packs.sql. Used for names in each language and as the
// fixture/offline fallback. A sticker id "pk-lion" is drawn with AnimalArt "lion".
export const PACKS = [
  { id: 'farm', stickers: ['pk-sheep', 'pk-cow', 'pk-hen', 'pk-horse'], name: { en: 'Farm Friends', ms: 'Kawan di Ladang', ar: 'أصدقاء المزرعة' } },
  { id: 'desert', stickers: ['pk-camel', 'pk-falcon', 'pk-gazelle', 'pk-palm'], name: { en: 'Desert Trip', ms: 'Ke Padang Pasir', ar: 'رحلة الصحراء' } },
  { id: 'garden', stickers: ['pk-flower', 'pk-bee', 'pk-apple', 'pk-grapes'], name: { en: 'Busy Garden', ms: 'Taman Ceria', ar: 'الحديقة' } },
  { id: 'sky', stickers: ['pk-fish', 'pk-sun', 'pk-moon', 'pk-star'], name: { en: 'Sea and Sky', ms: 'Laut dan Langit', ar: 'البحر والسماء' } },
  { id: 'masjid', stickers: ['pk-mosque', 'pk-carpet', 'pk-dove', 'pk-tower'], name: { en: 'To the Masjid', ms: 'Ke Masjid', ar: 'إلى المسجد' } },
  { id: 'jungle', stickers: ['pk-lion', 'pk-elephant', 'pk-monkey', 'pk-giraffe'], name: { en: 'Jungle Walk', ms: 'Jalan di Hutan', ar: 'في الغابة' } },
  { id: 'fruit', stickers: ['pk-banana', 'pk-pomegranate', 'pk-watermelon', 'pk-lemon'], name: { en: 'Fruit Basket', ms: 'Bakul Buah', ar: 'سلة الفواكه' } },
  { id: 'critters', stickers: ['pk-frog', 'pk-ant', 'pk-rabbit', 'pk-duck'], name: { en: 'Little Creatures', ms: 'Haiwan Kecil', ar: 'مخلوقات صغيرة' } },
];
export const packName = (id, lang) => PACKS.find((p) => p.id === id)?.name[lang] ?? PACKS.find((p) => p.id === id)?.name.en ?? id;
export const stickerArt = (stickerId) => stickerId.replace(/^pk-/, '');

// --- DEV fixture: a fake rewards row in localStorage so the screens can be previewed.
const FX_KEY = 'ak_fx_rewards';
function fxRead() {
  try { return JSON.parse(localStorage.getItem(FX_KEY)) ?? { stars: 0, packs: 0, done: [], stickers: [] }; } catch { return { stars: 0, packs: 0, done: [], stickers: [] }; }
}
function fxWrite(v) { try { localStorage.setItem(FX_KEY, JSON.stringify(v)); } catch { /* preview only */ } }

/** { stars, packsUnlocked } for a child. 0/0 when they have none yet. */
export async function getRewards(childId) {
  if (isFixtureMode) { const f = fxRead(); return { stars: f.stars, packsUnlocked: f.packs }; }
  if (!childId) return { stars: 0, packsUnlocked: 0 };
  const { data, error } = await supabase.from('child_rewards').select('stars, packs_unlocked').eq('child_id', childId).maybeSingle();
  if (error) throw new Error(error.message);
  return { stars: data?.stars ?? 0, packsUnlocked: data?.packs_unlocked ?? 0 };
}

/** The child's pack stickers (ids starting with "pk-"). */
export async function listPackStickers(childId) {
  if (isFixtureMode) return fxRead().stickers;
  if (!childId) return [];
  return (await listStickers(childId)).map((s) => s.stickerId).filter((id) => id.startsWith('pk-'));
}

/**
 * Marks an activity done and gives a star the first time.
 * Resolves { star, stars?, pack?, stickers? }. Never throws: on any error it
 * falls back to saving plain progress so the child's work is never lost.
 */
export async function completeActivity(childId, itemId, score = 100) {
  if (isFixtureMode) {
    const f = fxRead();
    if (f.done.includes(itemId)) return { star: false };
    f.done.push(itemId);
    f.stars += 1;
    let out = { star: true, stars: f.stars };
    if (Math.floor(f.stars / STARS_PER_PACK) > f.packs && PACKS[f.packs]) {
      const pack = PACKS[f.packs];
      f.packs += 1;
      f.stickers = [...new Set([...f.stickers, ...pack.stickers])];
      out = { ...out, pack: pack.id, stickers: pack.stickers };
    }
    fxWrite(f);
    return out;
  }
  if (!childId) return { star: false };
  try {
    const { data, error } = await supabase.rpc('complete_activity', { p_child: childId, p_item: itemId, p_score: score });
    if (error) throw error;
    return data ?? { star: false };
  } catch {
    await completeContentItem({ childId, itemId, score }).catch(() => {});
    return { star: false };
  }
}

/**
 * Qur'an units ('quran') and Arabic course lessons ('lesson') keep their own
 * progress tables; the complete_progress RPC (supabase/add_progress_stars.sql)
 * saves the completion there and gives a star the first time.
 * Resolves { star, stars?, pack?, stickers? }, or null when the RPC is not
 * available - the caller then saves progress the old way.
 */
export async function completeProgress(childId, kind, ref, score = 100) {
  if (isFixtureMode) {
    const f = fxRead();
    const key = `${kind}-${ref}`;
    if (f.done.includes(key)) return { star: false };
    f.done.push(key);
    f.stars += 1;
    let out = { star: true, stars: f.stars };
    if (Math.floor(f.stars / STARS_PER_PACK) > f.packs && PACKS[f.packs]) {
      const pack = PACKS[f.packs];
      f.packs += 1;
      f.stickers = [...new Set([...f.stickers, ...pack.stickers])];
      out = { ...out, pack: pack.id, stickers: pack.stickers };
    }
    fxWrite(f);
    return out;
  }
  if (!childId) return null;
  try {
    const { data, error } = await supabase.rpc('complete_progress', { p_child: childId, p_kind: kind, p_ref: ref, p_score: score });
    if (error) throw error;
    return data ?? { star: false };
  } catch {
    return null;
  }
}
