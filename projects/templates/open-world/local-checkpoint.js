// Manual checkpoint writes the same local progress records already owned by
// World, StreetPlay, Life and the default Core GameSave. No slots, cloud save,
// character data, or second source of truth. A partial write is never success.
export function writeCheckpoint(entries, storage) {
  let rows;
  try {
    if (!Array.isArray(entries) || !entries.length) throw new Error('No ready local progress');
    const keys = new Set();
    rows = entries.map(e => {
      if (!e || typeof e.key !== 'string' || keys.has(e.key) || !e.value || typeof e.value !== 'object') throw new Error('Progress is not ready');
      keys.add(e.key);
      const raw = JSON.stringify(e.value);
      if (!raw) throw new Error('Progress could not be prepared');
      return { ...e, raw, before: storage.getItem(e.key), attempted: false };
    });
    for (const row of rows) {
      // Another tab may share these old save keys. Never overwrite a value
      // that changed since the checkpoint was prepared.
      if (storage.getItem(row.key) !== row.before) throw new Error('Progress changed in another tab');
      row.attempted = true;
      if (row.write) {
        if (row.write() !== true) throw new Error('Progress could not be written');
      } else if (row.raw !== row.before) storage.setItem(row.key, row.raw);
      if (storage.getItem(row.key) !== row.raw) throw new Error('Progress could not be verified');
    }
    for (const row of rows) if (storage.getItem(row.key) !== row.raw) throw new Error('Progress changed before verification');
    return { ok: true, msg: 'Game saved in this browser. Resume restores progress at home.' };
  } catch {
    // localStorage has no multi-key transaction. Best-effort, ordered rollback
    // restores previous values only if they are still ours; don't erase a newer
    // value written by another tab. If rollback cannot be verified be explicit.
    let partial = false;
    for (const row of [...(rows || [])].reverse()) {
      if (!row.attempted) continue;
      try {
        const now = storage.getItem(row.key);
        if (now !== row.before) {
          if (now !== row.raw) partial = true;
          else {
            if (row.before === null) storage.removeItem(row.key);
            else storage.setItem(row.key, row.before);
            if (storage.getItem(row.key) !== row.before) partial = true;
          }
        }
      } catch { partial = true; }
      // The existing Core writer clears dirty on success. If the checkpoint
      // failed, restore that flag so its next successful commit can retry.
      if (row.retry) row.retry();
    }
    return { ok: false, partial, msg: partial
      ? 'Save incomplete. Some progress may have been written. Stay in the game and try again.'
      : 'Game not saved. Previous progress was kept. Check browser storage and try again.' };
  }
}
