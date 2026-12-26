import { create } from "zustand";
import { client, useAccount } from "./client";

const key = id => "mentalhub.activity." + id;

export function isRecording(id) {
  try {
    return !!id && localStorage.getItem(key(id)) === "on";
  } catch {
    return false;
  }
}

export function setRecording(id, enabled) {
  if (id !== useAccount.getState().user?.id) return false;
  try {
    if (enabled) localStorage.setItem(key(id), "on");
    else localStorage.removeItem(key(id));
    return true;
  } catch {
    return false;
  }
}

export const useActivity = create(() => ({ revision: 0, failed: false }));

useAccount.subscribe((state, previous) => {
  if (state.user?.id !== previous.user?.id) useActivity.setState({ failed: false });
});

/** @param {"stress"|"journal"|"garden"|"breathing"} kind */
export async function recordActivity(kind) {
  const id = useAccount.getState().user?.id;
  if (!client || !isRecording(id)) return;
  try {
    const { error } = await client.from("activity_events").insert({ user_id: id, kind });
    if (error) throw error;
    if (id === useAccount.getState().user?.id) {
      useActivity.setState(state => ({ revision: state.revision + 1 }));
    }
  } catch {
    if (id === useAccount.getState().user?.id) useActivity.setState({ failed: true });
  }
}
