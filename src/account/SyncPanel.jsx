import { useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { useWorkspace } from "../store/workspace";
import { disconnect, sync } from "./sync";
import { labels } from "./labels";

const messages = {
  uk: ["Синхронізація", "Календар, щоденник і сад зберігатимуться в акаунті без наскрізного шифрування та в кеші пристрою. PDF формується на пристрої.", "Для першої синхронізації додати записи цього браузера. Вони можуть належати іншим людям.", "Увімкнути", "Синхронізовано", "Оновити", "Вимкнути й очистити кеш", "Версії різняться. Обрана версія замінить іншу повністю.", "Взяти з хмари", "Взяти з пристрою", "Зміни ще не синхронізовано"],
  en: ["Sync", "Calendar, journal and garden will be kept in your account without end-to-end encryption and cached on this device. PDFs are generated on device.", "Include browser records on first sync only. They may belong to other people.", "Enable sync", "Synced", "Refresh", "Disable and clear cache", "Versions differ. Your choice will replace the other version completely.", "Keep cloud version", "Keep device version", "Changes not yet synced"],
  de: ["Synchronisierung", "Kalender, Tagebuch und Garten werden im Konto ohne Ende-zu-Ende-Verschlüsselung und lokal gespeichert. PDFs entstehen lokal.", "Beim ersten Abgleich Browserdaten übernehmen. Sie können anderen gehören.", "Aktivieren", "Synchronisiert", "Aktualisieren", "Deaktivieren und Cache leeren", "Versionen weichen ab. Die gewählte ersetzt die andere vollständig.", "Cloud behalten", "Gerät behalten", "Noch nicht synchronisiert"],
  pl: ["Synchronizacja", "Kalendarz, dziennik i ogród będą zapisane na koncie bez szyfrowania end-to-end i w pamięci urządzenia. PDF powstaje lokalnie.", "Przy pierwszej synchronizacji dodaj dane przeglądarki. Mogą należeć do innych osób.", "Włącz", "Zsynchronizowano", "Odśwież", "Wyłącz i wyczyść pamięć podręczną", "Wersje się różnią. Wybrana wersja całkowicie zastąpi drugą.", "Zachowaj chmurę", "Zachowaj urządzenie", "Nie zsynchronizowano zmian"],
};

export default function SyncPanel({ id }) {
  const { locale } = useLanguage();
  const [include, setInclude] = useState(false);
  const { owner, status } = useWorkspace();
  const [title, notice, option, enable, saved, refresh, off, conflict, cloud, device, pending] = messages[locale];
  const button = "border border-default rounded-xl bg-surface px-3 py-2 disabled:opacity-50";
  return <section className="space-y-3 text-sm">
    <h3 className="font-serif text-lg font-semibold">{title}</h3>
    <p className="text-muted">{notice}</p>
    {!owner && <label className="flex gap-2 items-start">
      <input type="checkbox" checked={include} onChange={e => setInclude(e.target.checked)} />
      {option}
    </label>}
    {status === "error" && <p role="alert">{owner ? pending : labels[locale].error}</p>}
    {status === "saved" && <p role="status">{saved}</p>}
    {status === "conflict" ? <>
      <p role="alert">{conflict}</p>
      {[[cloud, "restore"], [device, "replace"]].map(([name, action]) =>
        <button className={button} key={action} onClick={() => window.confirm(conflict + " " + name + "?") && sync(id, action)}>{name}</button>)}
    </> : <div className="flex flex-wrap gap-2">
      <button className={button} disabled={status === "busy" || status === "pending"}
        onClick={() => sync(id, !owner && include ? "import" : "refresh")}>
        {status === "busy" ? "…" : owner ? refresh : enable}
      </button>
      {owner && status === "saved" && <button className={button} onClick={() => disconnect(id)}>{off}</button>}
    </div>}
  </section>;
}
