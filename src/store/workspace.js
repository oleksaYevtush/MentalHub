import { create } from "zustand";

export const journalKey = "mood-storage";
export const calendarPrefix = "mentalhub-calendar:";
export const cacheKey = id => "mentalhub.sync." + id;
export const useWorkspace = create(() => ({
  owner: "", status: "", version: 0,
}));

export function loadCache(id) {
  const raw = localStorage.getItem(cacheKey(id));
  if (!raw) return null;
  const cache = JSON.parse(raw);
  if (!cache.payload || typeof cache.payload !== "object" || !cache.revision)
    throw new Error("Invalid sync cache");
  return cache;
}

export function readValue(key) {
  const { owner } = useWorkspace.getState();
  return owner ? loadCache(owner)?.payload[key] ?? null : localStorage.getItem(key);
}

export function writeValue(key, value) {
  const { owner } = useWorkspace.getState();
  if (!owner) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return;
  }
  const cache = loadCache(owner);
  if (!cache) throw new Error("Missing sync cache");
  if (value === null) delete cache.payload[key];
  else cache.payload[key] = value;
  cache.pending = crypto.randomUUID();
  localStorage.setItem(cacheKey(owner), JSON.stringify(cache));
  useWorkspace.setState({ status: "pending" });
}

export function browserData() {
  const payload = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key === journalKey || key?.startsWith(calendarPrefix)) payload[key] = localStorage.getItem(key);
  }
  return payload;
}
