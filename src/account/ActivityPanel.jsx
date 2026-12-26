import { useEffect, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { client } from "./client";
import { labels } from "./labels";
import { isRecording, setRecording, useActivity } from "./activity";

const pageSize = 8;
const kinds = ["stress", "journal", "garden", "breathing"];
const control = "rounded-lg border border-default bg-surface px-3 py-2 text-xs font-semibold disabled:opacity-50";

export default function ActivityPanel({ userId }) {
  const { locale } = useLanguage();
  const text = labels[locale];
  const [enabled, setEnabled] = useState(() => isRecording(userId));
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState("loading");
  const [retry, refresh] = useState(0);
  const { revision, failed } = useActivity();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

  useEffect(() => {
    let active = true;
    async function load() {
      setStatus("loading");
      try {
        const from = page * pageSize;
        const history = await client.from("activity_events").select("id,kind,recorded_at")
          .eq("user_id", userId).order("recorded_at", { ascending: false })
          .order("id", { ascending: false }).range(from, from + pageSize);
        if (!active) return;
        if (history.error) throw history.error;
        setRows(history.data);
        setStatus("");
      } catch {
        if (active) setStatus("error");
      }
    }
    load();
    return () => { active = false; };
  }, [page, userId, retry, revision]);

  useEffect(() => {
    let active = true;
    async function loadReport() {
      try {
        const { data, error } = await client.rpc("site_activity_summary");
        if (error) throw error;
        if (active) setStats(data);
      } catch {
        if (active) setStats("error");
      }
    }
    loadReport();
    return () => { active = false; };
  }, [userId, retry, revision]);

  async function clear() {
    if (!window.confirm(text.confirmClear)) return;
    setStatus("loading");
    try {
      const { error } = await client.from("activity_events").delete().eq("user_id", userId);
      if (error) throw error;
      setPage(0);
      refresh(n => n + 1);
    } catch {
      setStatus("error");
    }
  }

  const retryButton = <button className={control} onClick={() => refresh(n => n + 1)}>
    {text.error} {text.retry}
  </button>;

  return <section aria-label={text.activity} className="space-y-3 text-sm">
    <h3 className="font-serif text-lg font-semibold">{text.activity}</h3>
    <div className="rounded-xl bg-surfaceSubtle p-3">
      <label className="flex items-center gap-2 font-semibold cursor-pointer">
        <input type="checkbox" checked={enabled} onChange={() => {
          if (setRecording(userId, !enabled)) setEnabled(!enabled);
          else setStatus("error");
        }} />
        {text.enableActivity}
      </label>
      <p className="mt-2 text-xs text-muted">{text.notice}</p>
    </div>
    {failed && <p role="alert">{text.missed}</p>}
    {status === "loading" ? <p role="status">…</p> : status === "error" ? retryButton : <>
      {!rows.length && <p className="text-muted">{text.noActivity}</p>}
      <ol className="divide-y divide-periwinkle/30">
        {rows.slice(0, pageSize).map(row => <li key={row.id} className="flex flex-wrap justify-between items-center gap-1 py-2">
          <span>{text[row.kind]}</span>
          <time className="text-xs text-muted" dateTime={row.recorded_at}>{date.format(new Date(row.recorded_at))}</time>
        </li>)}
      </ol>
      <div className="flex flex-wrap gap-2">
        {page > 0 && <button className={control} onClick={() => setPage(page - 1)}>{text.newer}</button>}
        {rows.length > pageSize && <button className={control} onClick={() => setPage(page + 1)}>{text.older}</button>}
        {!!rows.length && <button className="text-xs underline" onClick={clear}>{text.clearActivity}</button>}
      </div>
    </>}
    {stats === "error" && status !== "error" && retryButton}
    {Array.isArray(stats) && <details className="rounded-xl border border-default p-3">
      <summary className="cursor-pointer font-semibold">{text.stats}</summary>
      <p className="my-2 text-xs text-muted">{text.threshold}</p>
      {!stats.length && <p>{text.noStats}</p>}
      {Array.from(new Set(stats.map(row => row.month))).map(month => (
        <div key={month} className="mt-3">
          <h4 className="font-semibold">{new Date(month + "-01T00:00:00Z").toLocaleDateString(locale,
            { month: "long", year: "numeric", timeZone: "UTC" })}</h4>
          {kinds.map(kind => {
            const row = stats.find(item => item.month === month && item.kind === kind);
            return row && <div key={kind} className="flex justify-between gap-3 py-1">
              <span>{text[kind]}</span><strong>{row.total}</strong>
            </div>;
          })}
        </div>
      ))}
    </details>}
  </section>;
}
