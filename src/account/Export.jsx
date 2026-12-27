import { useWorkspace } from "../store/workspace";
import { useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { useAccount } from "./client";
import { labels } from "./labels";

const copy = {
  uk: ["Завантажити PDF", "Додати тест, календар, щоденник і сад із цього браузера. Тут можуть бути записи інших людей.", "Файл містить приватні дані. Збережи його в безпечному місці."],
  en: ["Download PDF", "Include test, journal, calendar and garden from this browser. This may include other people's entries.", "This file contains private data. Keep it somewhere safe."],
  de: ["PDF herunterladen", "Test, Kalender, Tagebuch und Garten aus diesem Browser hinzufügen. Sie können Einträge anderer Personen enthalten.", "Die Datei enthält private Daten. Bewahre sie sicher auf."],
  pl: ["Pobierz PDF", "Dodaj test, kalendarz, dziennik i ogród z tej przeglądarki. Mogą zawierać wpisy innych osób.", "Plik zawiera prywatne dane. Przechowuj go w bezpiecznym miejscu."],
};

export default function Export({ user }) {
  const { locale, t } = useLanguage();
  const [title, option, notice] = copy[locale];
  const [local, setLocal] = useState(false);
  const [status, setStatus] = useState("");
  const button = useRef(null);
  const busy = status === "busy";
  const syncing = useWorkspace(state => state.owner === user.id && state.status !== "saved");

  async function download() {
    setStatus("busy");
    try {
      const { createReport } = await import("./report");
      const blob = await createReport(user, local, locale, t);
      if (!button.current || useAccount.getState().user?.id !== user.id) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "MentalHub-" + new Date().toISOString().slice(0, 10) + ".pdf";
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      link.click();
      setStatus("");
    } catch {
      setStatus("error");
    }
  }

  return <section className="rounded-xl bg-surfaceSubtle p-4 space-y-3 text-sm">
    <label className="flex items-start gap-2 cursor-pointer">
      <input type="checkbox" className="mt-1 shrink-0" checked={local} disabled={busy}
        onChange={event => setLocal(event.target.checked)} />
      {option}
    </label>
    <button ref={button} onClick={download} disabled={busy || syncing} aria-busy={busy}
      className="w-full rounded-xl border border-default bg-surface p-3 font-semibold disabled:opacity-50">
      {title}{busy && " …"}
    </button>
    <p className="text-xs text-muted">{notice}</p>
    {status === "error" && <p role="alert">{labels[locale].error}</p>}
  </section>;
}
