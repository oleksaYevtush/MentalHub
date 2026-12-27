import SyncPanel from "./SyncPanel";
import Export from "./Export";
import ActivityPanel from "./ActivityPanel";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "../context/LanguageContext";
import useDialog from "../hooks/useDialog";
import Archive from "./Archive";
import { client, useAccount } from "./client";
import { labels } from "./labels";

async function cropPhoto(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5242880) {
    throw new Error("Invalid image");
  }
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const size = Math.min(image.width, image.height);
    canvas.getContext("2d").drawImage(image, (image.width-size)/2, (image.height-size)/2, size, size, 0, 0, 256, 256);
    return await new Promise((resolve, reject) =>
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Image encoding failed")), "image/jpeg", 0.87));
  } finally {
    image.close();
  }
}

function Panel({ setOpenForRetry, user, photo, photoError, setPhoto, close, text }) {
  const dialog = useDialog(close);
  const input = useRef(null);
  const failed = useAccount(s => s.failed);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function run(action) {
    setBusy(true);
    setOpenForRetry();
    setError(false);
    useAccount.setState({ failed: false });
    try {
      await action();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  async function authenticate() {
    const { error } = user ? await client.auth.signOut({ scope: "local" })
      : await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } });
    if (error) throw error;
  }

  async function upload(file) {
    const blob = await cropPhoto(file);
    const { error } = await client.storage.from("mentalhub-avatars")
      .upload(user.id + "/avatar.jpg", blob, { upsert: true, contentType: "image/jpeg", cacheControl: "0" });
    if (error) throw error;
    setPhoto(blob);
  }

  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/50">
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="account-title" tabIndex={-1}
        data-lenis-prevent className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-3xl bg-surface text-default p-6 shadow-xl space-y-5">
        <div className="flex justify-between items-center">
          <h2 id="account-title" className="font-serif font-semibold text-2xl">{text.title}</h2>
          <button aria-label={text.close} onClick={close} className="text-2xl px-2">×</button>
        </div>
        {user && <div className="flex items-center gap-4">
          {photo && <img src={photo} alt="" className="w-16 h-16 rounded-full" />}
          <div className="min-w-0">
            <p className="font-semibold break-all">{user.email}</p>
            <input hidden type="file" ref={input} accept="image/jpeg,image/webp,image/png" onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) run(() => upload(file));
            }} />
            <button disabled={busy} onClick={() => input.current.click()} className="text-primary text-sm underline">{text.avatar}</button>
            <p className="text-xs text-muted">JPEG, PNG, WebP · ≤ 5 MB</p>
          </div>
        </div>}
        <p className="text-sm leading-relaxed text-muted">{text.privacy}</p>
        {(error || failed || photoError) && <p role="alert">{text.error}</p>}
        <button disabled={busy} onClick={() => run(authenticate)}
          className="w-full py-3 rounded-xl text-white font-semibold bg-gradient-to-r from-atlantis to-verbena">
          {busy ? "…" : user ? text.logout : text.google}
        </button>
        {user && <SyncPanel id={user.id} />}
        {user && <Export user={user} />}
        {user && <ActivityPanel userId={user.id} />}
        {user ? <Archive userId={user.id} /> : <button className="w-full text-sm" onClick={close}>{text.guest}</button>}
      </div>
    </div>, document.body);
}

function AccountButton({ user }) {
  const { locale } = useLanguage();
  const text = labels[locale];
  const failed = useAccount(s => s.failed);
  const [open, setOpen] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [blob, setBlob] = useState(null);
  const [photo, setPhoto] = useState("");
  const id = user?.id;
  useEffect(() => {
    if (!id || blob) return;
    let active = true;
    async function load() {
      const bucket = client.storage.from("mentalhub-avatars");
      const { data, error } = await bucket.list(id);
      if (error) throw error;
      if (!active || !data.some(file => file.name === "avatar.jpg")) return;
      const result = await bucket.download(id + "/avatar.jpg");
      if (result.error) throw result.error;
      if (active) setBlob(result.data);
    }
    load().catch(() => { if (active) setPhotoError(true); });
    return () => { active = false; };
  }, [id, blob]);

  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    setPhoto(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  return <>
    <button onClick={() => setOpen(true)} aria-label={user ? text.title : text.login} aria-haspopup="dialog"
      className="rounded-full w-9 h-9 bg-surfaceSubtle text-primary border border-default flex items-center justify-center overflow-hidden">
      {photo ? <img src={photo} alt="" /> : user ? user.email?.[0]?.toUpperCase() :
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" />
        </svg>}
    </button>
    {(open || failed) && <Panel setOpenForRetry={() => setOpen(true)} user={user} text={text} photo={photo} photoError={photoError} setPhoto={file => { setPhotoError(false); setBlob(file); }} close={() => {
      setOpen(false);
      useAccount.setState({ failed: false });
    }} />}
  </>;
}

export default function Account() {
  const user = useAccount(s => s.user);
  return client && <AccountButton key={user?.id || "guest"} user={user} />;
}
