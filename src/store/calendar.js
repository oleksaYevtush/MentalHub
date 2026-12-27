import { calendarPrefix as prefix, readValue, writeValue } from "./workspace";
import { maxNoteLength } from "./useMoodStore";

export const palette = {
  joy: "#f3b644",
  calm: "#44b797",
  sadness: "#6e9ce5",
  anxiety: "#aa85df",
  anger: "#ec7468",
  exhaustion: "#94a3b8",
};
export const moods = Object.keys(palette);

export function dayKey(date) {
  const pad = n => String(n).padStart(2, "0");
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
}

export function monthDays(year, month) {
  const length = new Date(year, month + 1, 0).getDate();
  return Array.from({ length }, (_, i) => new Date(year, month, i + 1, 12));
}

export function readDay(key, rawValue = undefined) {
  try {
    const raw = rawValue === undefined ? readValue(prefix + key) : rawValue;
    if (raw === null) return null;
    const entry = JSON.parse(raw);
    if (moods.includes(entry?.mood) && typeof entry.note === "string" && entry.note.length <= maxNoteLength)
      return entry;
  } catch {
    return undefined;
  }
  return undefined;
}

export function writeDay(key, entry) {
  writeValue(prefix + key, entry === null ? null : JSON.stringify(entry));
}

export function calendarEntries(payload) {
  return Object.keys(payload).filter(k => k.startsWith(prefix)).sort().map(k => {
    const key = k.slice(prefix.length);
    const entry = readDay(key, payload[k]);
    const date = new Date(key + "T12:00:00");
    if (!entry || dayKey(date) !== key) throw new Error("Unreadable calendar");
    return { ...entry, date };
  });
}
