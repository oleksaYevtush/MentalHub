export const species = [
  "sunflower",
  "lavender",
  "forget",
  "fern",
  "rose",
  "mushroom",
  "daisy",
  "cherry",
  "poppy",
  "bell",
  "dandelion",
  "sprout",
] as const;
export type Species = (typeof species)[number];
export const mapping = {
  joy: "sunflower",
  calm: "lavender",
  sadness: "forget",
  anxiety: "fern",
  love: "rose",
  exhaustion: "mushroom",
  gratitude: "daisy",
  pride: "cherry",
  anger: "poppy",
  loneliness: "bell",
  uncertainty: "dandelion",
  hope: "sprout",
  neutral: "sprout",
} as const;
export type Emotion = keyof typeof mapping;
export const emotions = Object.keys(mapping) as Emotion[];
export const weather = ["auto", "day", "rain", "night"] as const;
export type Weather = (typeof weather)[number];
export function resolveWeather(value: Weather, hour: number) {
  return value === "auto" ? (hour >= 7 && hour < 19 ? "day" : "night") : value;
}
export const day = 86400000;
export function stage(date: string, now: number) {
  const age = (now - Date.parse(date)) / day;
  return age >= 7 ? 3 : age >= 3 ? 2 : age >= 1 ? 1 : 0;
}
export type Plant = { species: Species; created: string; slot: number };
export type Entry = {
  id: string;
  mood: number;
  rawNote: string;
  tagKeys: string[];
  date: string;
  emotion?: Emotion;
  plant?: Plant;
};
export function seed(id: string) {
  let n = 7;
  for (const ch of id) n = (Math.imul(n, 31) + ch.charCodeAt(0)) >>> 0;
  return n;
}
// Coordinates are the roots in the original 1536 × 1024 scene.
export const plots = [
  [727, 380],
  [901, 354],
  [1051, 407],
  [1210, 438],
  [624, 534],
  [784, 501],
  [1120, 558],
  [499, 594],
  [704, 657],
  [861, 614],
  [992, 680],
  [802, 746],
];
export function plantAt(entries: Entry[], id: string, kind: Species, now: string): Plant {
  const old = entries.find((row) => row.id === id)?.plant;
  if (old) return { ...old, species: kind };
  const occupied = new Set(entries.map((row) => row.plant?.slot));
  let slot = 0;
  while (occupied.has(slot)) slot++;
  return { slot, species: kind, created: now };
}
export function sample(notes: string[], now: number): Entry[] {
  return Array.from({ length: 36 }, (_, slot) => {
    const i = (slot + Math.floor(slot / 12) * 5) % 12;
    const date = new Date(now - [9, 4, 8, 2, 8, 6, 0, 10, 3, 9, 5, 12][i] * day).toISOString();
    return {
      id: "demo-" + slot,
      date,
      mood: 1 + (i % 5),
      tagKeys: [],
      rawNote: notes[slot] ?? notes[i],
      emotion: emotions[i],
      plant: { slot, species: species[i], created: date },
    };
  });
}

export function plantAll(rows: Entry[]) {
  const used = new Set(rows.map((row) => row.plant?.slot));
  let next = 0;
  return rows.map((row) => {
    if (row.plant) return row;
    while (used.has(next)) next++;
    return {
      ...row,
      plant: { species: mapping[row.emotion ?? "neutral"], created: row.date, slot: next++ },
    };
  });
}
