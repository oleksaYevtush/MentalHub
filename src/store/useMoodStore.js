import { create } from "zustand";

const maxStorageBytes = 4 * 1024 * 1024;
const key = "mood-storage";
export const tagKeys = ["siren", "insomnia", "talk", "rage", "brainFog", "faith", "blackout", "joy"];
export const maxNoteLength = 4000;

function readHistory() {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return { entries: [] };
    const stored = JSON.parse(raw);
    const rows = stored?.state?.entries;
    if (!Array.isArray(rows) || (stored.version ?? 0) !== 0) {
      return { entries: [], damaged: true };
    }

    const entries = [];
    for (const row of rows) {
      if (!Number.isInteger(row?.mood) || row.mood < 1 || row.mood > 5 ||
          typeof row.date !== "string" || !Number.isFinite(Date.parse(row.date))) continue;
      const tags = Array.isArray(row.tagKeys) ? row.tagKeys.filter(k => tagKeys.includes(k)) : [];
      const rawNote = typeof row.rawNote === "string" ? row.rawNote :
        typeof row.note === "string" ? row.note : "";
      entries.push({ mood: row.mood, date: row.date, rawNote, tagKeys: tags });
    }
    return { entries, damaged: entries.length !== rows.length };
  } catch {
    return { entries: [], damaged: true };
  }
}

const useMoodStore = create((set) => {
  function save(entries, repairing = false) {
    try {
      if (entries.length) {
        const serialized = JSON.stringify({ state: { entries }, version: 0 });
        if (serialized.length * 2 > maxStorageBytes && !repairing) {
          set({ error: true });
          return false;
        }
        localStorage.setItem(key, serialized);
      } else {
        localStorage.removeItem(key);
      }
      set({ entries, damaged: false, error: false });
      return true;
    } catch {
      set({ error: true });
      return false;
    }
  }

  return {
    ...readHistory(),
    addEntry(entry) {
      if (!Number.isInteger(entry?.mood) || entry.mood < 1 || entry.mood > 5 ||
          typeof entry.date !== "string" || !Number.isFinite(Date.parse(entry.date)) ||
          typeof entry.rawNote !== "string" || entry.rawNote.length > maxNoteLength ||
          !Array.isArray(entry.tagKeys) || !entry.tagKeys.every(tag => tagKeys.includes(tag))) {
        set({ error: true });
        return false;
      }
      const history = readHistory();
      if (history.damaged) {
        set(history);
        return false;
      }
      return save([...history.entries, entry]);
    },
    clearEntries: () => save([]),
    recoverEntries() {
      const { entries } = readHistory();
      if (entries.length) save(entries, true);
      else set({ error: true });
    },
  };
});

export default useMoodStore;
