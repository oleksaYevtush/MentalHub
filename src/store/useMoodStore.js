import { journalKey as key, readValue, writeValue } from "./workspace";
import { emotions, species } from "../garden/model";
import { create } from "zustand";

const maxStorageBytes = 4 * 1024 * 1024;

export const tagKeys = [
  "siren",
  "insomnia",
  "talk",
  "rage",
  "brainFog",
  "faith",
  "blackout",
  "joy",
];
export const maxNoteLength = 4000;

/** @typedef {import("../garden/model").Entry} Entry */
/** @returns {{entries: Entry[], damaged?: boolean}} */
export function readHistory(rawValue = undefined) {
  try {
    const raw = rawValue === undefined ? readValue(key) : rawValue;
    if (raw === null) return { entries: [] };
    const stored = JSON.parse(raw);
    const rows = stored?.state?.entries;
    if (!Array.isArray(rows) || ![0, 1].includes(stored.version ?? 0)) {
      return { entries: [], damaged: true };
    }

    const entries = [];
    const ids = new Set();
    const slots = new Set();
    let damaged = false;
    for (const [index, row] of rows.entries()) {
      if (
        !Number.isInteger(row?.mood) ||
        row.mood < 1 ||
        row.mood > 5 ||
        typeof row.date !== "string" ||
        !Number.isFinite(Date.parse(row.date))
      )
        continue;
      const tags = Array.isArray(row.tagKeys) ? row.tagKeys.filter((k) => tagKeys.includes(k)) : [];
      const rawNote =
        typeof row.rawNote === "string"
          ? row.rawNote
          : typeof row.note === "string"
            ? row.note
            : "";
      let id =
        typeof row.id === "string" && row.id ? row.id : `legacy-${index}-${Date.parse(row.date)}`;
      while (ids.has(id)) id += "-copy";
      ids.add(id);
      const emotion = emotions.includes(row.emotion) ? row.emotion : undefined;
      const plant = row.plant;
      if (
        plant &&
        (!species.includes(plant.species) ||
          typeof plant.created !== "string" ||
          !Number.isFinite(Date.parse(plant.created)) ||
          !Number.isSafeInteger(plant.slot) ||
          plant.slot < 0 ||
          slots.has(plant.slot))
      ) {
        damaged = true;
        entries.push({ id, mood: row.mood, date: row.date, rawNote, tagKeys: tags, emotion });
        continue;
      }
      if (plant) slots.add(plant.slot);
      entries.push({ id, mood: row.mood, date: row.date, rawNote, tagKeys: tags, emotion, plant });
    }
    return { entries, damaged: damaged || entries.length !== rows.length };
  } catch {
    return { entries: [], damaged: true };
  }
}

/** Compare stable fields, regardless of object key order. */
function snapshot(entries) {
  return JSON.stringify(
    entries.map((e) => [e.id, e.date, e.mood, e.rawNote, e.tagKeys, e.emotion, e.plant]),
  );
}

const useMoodStore = create((set, get) => {
  function save(entries, repairing = false) {
    try {
      if (entries.length) {
        const serialized = JSON.stringify({ state: { entries }, version: 1 });
        if (serialized.length * 2 > maxStorageBytes && !repairing) {
          set({ error: true });
          return false;
        }
        writeValue(key, serialized);
      } else {
        writeValue(key, null);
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
    /** @param {(rows: Entry[]) => Entry[]} update */
    updateGarden(update) {
      const history = readHistory();
      if (history.damaged) {
        set(history);
        return false;
      }
      if (snapshot(history.entries) !== snapshot(get().entries)) {
        set(history);
        return false;
      }
      return save(update(history.entries));
    },
    addEntry(entry) {
      if (
        !Number.isInteger(entry?.mood) ||
        entry.mood < 1 ||
        entry.mood > 5 ||
        typeof entry.date !== "string" ||
        !Number.isFinite(Date.parse(entry.date)) ||
        typeof entry.rawNote !== "string" ||
        entry.rawNote.length > maxNoteLength ||
        !Array.isArray(entry.tagKeys) ||
        !entry.tagKeys.every((tag) => tagKeys.includes(tag))
      ) {
        set({ error: true });
        return false;
      }
      const history = readHistory();
      if (history.damaged) {
        set(history);
        return false;
      }
      const id = entry.id || crypto.randomUUID();
      if (history.entries.some((row) => row.id === id)) return true;
      return save([...history.entries, { ...entry, id }]);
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
