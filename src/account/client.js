import { createClient } from "@supabase/supabase-js";
import { create } from "zustand";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const client = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) && key?.startsWith("sb_publishable_")
  ? createClient(url, key, { auth: { flowType: "pkce", detectSessionInUrl: false } })
  : null;

/** @typedef {{ user: import("@supabase/supabase-js").User | null, failed: boolean }} Account */
export const useAccount = create(() => /** @type {Account} */ ({ user: null, failed: false }));

if (client) {
  client.auth.onAuthStateChange((event, session) => {
    useAccount.setState({ user: session?.user ?? null });
    if (event === "SIGNED_IN") useAccount.setState({ failed: false });
  });

  const callback = new URL(window.location.href);
  const code = callback.searchParams.get("code");
  if (code || callback.searchParams.has("error")) {
    for (const param of ["code", "error", "error_code", "error_description"]) callback.searchParams.delete(param);
    window.history.replaceState(window.history.state, "", callback);
    const fail = () => useAccount.setState({ failed: true });
    if (code) client.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) fail();
    }).catch(fail);
    else fail();
  }
}
