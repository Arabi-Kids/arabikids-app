// Letters a child missed in a stage test, kept so they come back in the home feed.
// Stored in this browser only (per child) until the play-and-learn migration adds a table.
const key = (childId) => `ak_missed_${childId ?? 'guest'}`;

export function getMissed(childId) {
  try {
    return JSON.parse(localStorage.getItem(key(childId)) ?? '[]');
  } catch {
    return [];
  }
}

/** missedIds: letters missed this run; foundIds: letters found first try (cleared). */
export function updateMissed(childId, missedIds, foundIds) {
  try {
    const set = new Set(getMissed(childId));
    foundIds.forEach((id) => set.delete(id));
    missedIds.forEach((id) => set.add(id));
    localStorage.setItem(key(childId), JSON.stringify([...set]));
  } catch {
    /* storage blocked: the feed just won't show missed letters */
  }
}

export function clearMissed(childId, id) {
  updateMissed(childId, [], [id]);
}
