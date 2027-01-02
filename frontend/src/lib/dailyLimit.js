import { supabase } from './supabase.js';

// Free daily limit (owner OK 2027-01-02): free families get 5 activities a
// day. The count lives in the database (start_activity RPC, atomic, the
// family's own day). Opening the same activity again on the same day does not
// use another slot: items already started today are remembered per child on
// this device. Any error lets the child play (never block on a network blip).

const FREE_DAILY_LIMIT = 5;

function todayKey(childId) {
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `ak.started.${childId}.${day}`;
}

function startedToday(childId) {
  try {
    return JSON.parse(localStorage.getItem(todayKey(childId)) || '[]');
  } catch {
    return [];
  }
}

/** Returns 'ok' or 'limit'. Call when a free family's child opens an activity. */
export async function startActivity(childId, itemId) {
  if (!childId || !itemId) return 'ok';
  const seen = startedToday(childId);
  if (seen.includes(itemId)) return 'ok';
  try {
    const { data, error } = await supabase.rpc('start_activity', { p_child: childId, p_item: itemId });
    if (error) return 'ok';
    if (data && data.allowed === false && data.reason === 'daily_cap') return 'limit';
    try {
      localStorage.setItem(todayKey(childId), JSON.stringify([...seen, itemId]));
    } catch { /* ignore */ }
    return 'ok';
  } catch {
    return 'ok';
  }
}

export { FREE_DAILY_LIMIT };
