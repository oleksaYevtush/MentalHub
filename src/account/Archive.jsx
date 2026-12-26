import { useEffect, useState } from "react";
import { client } from "./client";
import { useLanguage } from "../context/LanguageContext";
import { labels } from "./labels";
import { formatDate } from "../utils/formatDate";
import { tagKeys } from "../store/useMoodStore";

export default function Archive({ userId }) {
  const { locale, t } = useLanguage();
  const text = labels[locale];
  const [rows, setRows] = useState([]);
  const [limit, setLimit] = useState(10);
  const [revision, refresh] = useState(0);
  const [state, setState] = useState("loading");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data, error } = await client.from("personal_records")
          .select("source_id,kind,value,note,tags,recorded_at").eq("user_id", userId)
          .order("recorded_at", { ascending: false }).order("kind").order("source_id").limit(limit + 1);
        if (!active) return;
        if (error) throw error;
        setRows(data);
        setState("");
      } catch {
        if (active) setState("error");
      }
    }
    load();
    return () => { active = false; };
  }, [userId, limit, revision]);

  async function remove(row) {
    if (!window.confirm(text.sure)) return;
    setState("loading");
    try {
      const { error } = await client.from("personal_records").delete()
        .match({ user_id: userId, kind: row.kind, source_id: row.source_id }).select("source_id").single();
      if (error) throw error;
      setRows(items => items.filter(item => item !== row));
      refresh(n => n + 1);
    } catch {
      setState("error");
    }
  }

  return <section className="space-y-3">
    <h3 className="font-serif font-semibold text-lg">{text.archive}</h3>
    {rows.slice(0, limit).map(row => (
      <article key={row.kind + row.source_id} className="rounded-xl bg-surfaceSubtle p-4 text-sm">
        <time className="text-muted">{formatDate(row.recorded_at, locale)}</time>
        <p className="font-semibold">{row.kind === "stress" ? t("navbar.stressTest") + " · " + row.value + "/40"
          : t("tracker.moodLabels." + row.value)}</p>
        <p>{row.tags.filter(k => tagKeys.includes(k)).map(k => t("tracker.tags." + k)).join(" · ")}</p>
        <p className="whitespace-pre-wrap break-words">{row.note}</p>
        <button disabled={!!state} onClick={() => remove(row)} className="mt-2 text-xs underline">{text.remove}</button>
      </article>
    ))}
    {state === "loading" ? "…" : state === "error" ?
      <button onClick={() => refresh(n => n + 1)}>{text.error} {text.retry}</button> :
      rows.length > limit ? <button onClick={() => setLimit(limit + 10)}>{text.more}</button> :
      !rows.length && <p className="text-sm text-muted">{text.empty}</p>}
  </section>;
}
