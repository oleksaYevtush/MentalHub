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

const prefix = "mentalhub-calendar:";

export function readDay(key) {
  try {
    const raw = localStorage.getItem(prefix + key);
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
  if (entry === null) localStorage.removeItem(prefix + key);
  else localStorage.setItem(prefix + key, JSON.stringify(entry));
}
