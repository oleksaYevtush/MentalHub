// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from "vitest";

const entry = { date: "2026-01-01", mood: 3, note: "test" };
const fresh = { date: entry.date, mood: 3, tagKeys: [], rawNote: "new" };

async function load(entries) {
  localStorage.setItem("mood-storage", JSON.stringify({ state: { entries }, version: 0 }));
  const store = await import("../src/store/useMoodStore");
  return store.default;
}

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
});

test.each([null, {}, [null]].map(entries => ({ entries })))("invalid history %#", async ({entries}) => {
  const store = await load(entries);
  expect(store.getState().entries).toEqual([]);
  expect(store.getState().addEntry(fresh)).toBe(false);
});

test("preserves old notes and only repairs after explicit action", async () => {
  const store = await load([entry, null]);
  expect(store.getState().entries[0].rawNote).toBe("test");
  expect(store.getState().damaged).toBe(true);
  store.getState().recoverEntries();
  expect(JSON.parse(localStorage.getItem("mood-storage")).state.entries).toHaveLength(1);
  store.getState().clearEntries();
  expect(localStorage.getItem("mood-storage")).toBeNull();
});

test("storage failure never reports a successful write", async () => {
  const store = await load([]);
  const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
  try {
    expect(store.getState().addEntry(fresh)).toBe(false);
    expect(store.getState().entries).toHaveLength(0);
  } finally {
    spy.mockRestore();
  }
});

test("rejects invalid entries without replacing stored history", async () => {
  const store = await load([entry]);
  for (const invalid of [{ mood: 0 }, { date: "invalid" }, { tagKeys: ["unknown"] }, { rawNote: "a".repeat(4001) }]) {
    expect(store.getState().addEntry({ ...fresh, ...invalid })).toBe(false);
  }
  expect(JSON.parse(localStorage.getItem("mood-storage")).state.entries).toEqual([entry]);
});

test("malformed JSON remains available for recovery", async () => {
  localStorage.setItem("mood-storage", "{");
  const store = (await import("../src/store/useMoodStore")).default;
  expect(store.getState().addEntry(fresh)).toBe(false);
  expect(localStorage.getItem("mood-storage")).toBe("{");
});

test("legacy ids survive repeated reads, planting and an interrupted update", async () => {
  const store = await load([entry, entry]);
  const ids = store.getState().entries.map(row => row.id);
  expect(new Set(ids).size).toBe(2);
  const { readHistory } = await import("../src/store/useMoodStore");
  expect(readHistory().entries.map(row => row.id)).toEqual(ids);
  const { plantAll } = await import("../src/garden/model");
  expect(store.getState().updateGarden(plantAll)).toBe(true);
  const before = localStorage.getItem("mood-storage");
  expect(store.getState().updateGarden(plantAll)).toBe(true);
  expect(localStorage.getItem("mood-storage")).toEqual(before);
  const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
  try {
    expect(store.getState().updateGarden(rows => rows.slice(1))).toBe(false);
    expect(readHistory().entries.map(row => row.id)).toEqual(ids);
  } finally { spy.mockRestore(); }
});
