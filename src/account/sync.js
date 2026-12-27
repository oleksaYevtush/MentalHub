import { client, useAccount } from "./client";
import useMoodStore, { readHistory } from "../store/useMoodStore";
import { calendarEntries } from "../store/calendar";
import { browserData, cacheKey, calendarPrefix, journalKey, loadCache, useWorkspace } from "../store/workspace";

const active = id => id && useAccount.getState().user?.id === id;
const set = useWorkspace.setState;

function validate(payload) {
  if (!payload || Array.isArray(payload) || typeof payload !== "object") throw new Error("Invalid data");
  for (const [key, value] of Object.entries(payload)) {
    if ((key !== journalKey && !key.startsWith(calendarPrefix)) || typeof value !== "string")
      throw new Error("Unexpected data");
  }
  const history = readHistory(payload[journalKey] ?? null);
  if (history.damaged) throw new Error("Unreadable journal");
  calendarEntries(payload);
}

function switchTo(owner, status) {
  set(state => ({ owner, status, version: state.version + 1 }));
  useMoodStore.setState({ damaged: false, error: false, ...readHistory() });
}

export function disconnect(id) {
  if (!active(id)) return;
  try {
    if (loadCache(id)?.pending) return;
    localStorage.removeItem(cacheKey(id));
    switchTo("", "");
  } catch {
    set({ status: "error" });
  }
}

let generation = 0;
let running = false;

export async function sync(id, action = "refresh") {
  if (!active(id) || running) return;
  const session = generation;
  const valid = () => session === generation && active(id);
  running = true;
  set({ status: "busy" });
  try {
    const cache = loadCache(id);
    const { data, error } = await client.from("personal_sync").select("revision,payload")
      .eq("user_id", id).maybeSingle();
    if (error) throw error;
    if (!valid()) return;
    const latest = loadCache(id);
    if (latest?.pending !== cache?.pending || latest?.revision !== cache?.revision) {
      set({ status: "pending" });
      return;
    }
    let remote = data;
    if (remote) validate(remote.payload);
    if (!remote && cache) throw new Error("Missing remote snapshot");
    if (cache?.pending && remote.revision !== cache.revision && remote.revision !== cache.pending &&
        action !== "restore" && action !== "replace") {
      set({ status: "conflict" });
      return;
    }
    if (!remote || (cache?.pending && remote.revision !== cache.pending && action !== "restore")) {
      const payload = cache?.payload ?? (action === "import" ? browserData() : {});
      validate(payload);
      const revision = cache?.pending || crypto.randomUUID();
      const table = client.from("personal_sync");
      const result = remote
        ? await table.update({ revision, payload }).eq("user_id", id).eq("revision", remote.revision).select("revision").single()
        : await table.insert({ user_id: id, revision, payload });
      if (result.error) throw result.error;
      remote = { revision, payload };
    }
    if (!valid()) return;
    const after = loadCache(id);
    if (after?.revision !== cache?.revision) {
      set({ status: "error" });
      return;
    }
    const changed = after?.pending !== cache?.pending;
    if (changed) {
      localStorage.setItem(cacheKey(id), JSON.stringify({ ...after, revision: remote.revision }));
      set({ status: "pending" });
      return;
    }
    if (!cache || cache.pending || remote.revision !== cache.revision)
      localStorage.setItem(cacheKey(id), JSON.stringify(remote));
    if (!cache || action === "restore" || (!cache.pending && remote.revision !== cache.revision))
      switchTo(id, "saved");
    else set({ status: "saved" });
  } catch {
    if (valid()) set({ status: "error" });
  } finally {
    if (valid()) {
      running = false;
      if (useWorkspace.getState().status === "pending") void sync(id);
    }
  }
}

function resume(user) {
  generation++;
  running = false;
  const id = user?.id;
  try {
    const cache = id && loadCache(id);
    if (cache) {
      validate(cache.payload);
      switchTo(id, "busy");
      queueMicrotask(() => sync(id));
      return;
    }
    if (useWorkspace.getState().owner) switchTo("", "");
    else set({ status: "" });
  } catch {
    switchTo("", "error");
  }
}

export function startSync() {
  resume(useAccount.getState().user);
  useAccount.subscribe((next, prev) => {
    if (next.user?.id !== prev.user?.id) resume(next.user);
  });
  useWorkspace.subscribe(({ owner, status }) => {
    if (owner && status === "pending") queueMicrotask(() => sync(owner));
  });
  function refresh() {
    const { owner, status } = useWorkspace.getState();
    if (owner && status !== "conflict") void sync(owner);
  }
  window.addEventListener("online", refresh);
  window.addEventListener("focus", refresh);
  window.addEventListener("storage", event => {
    const id = useAccount.getState().user?.id;
    if (id && (!event.key || event.key === cacheKey(id))) resume(useAccount.getState().user);
  });
}
