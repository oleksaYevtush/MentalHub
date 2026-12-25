import { clearModel } from "./cache";
import { useState, useEffect, useRef } from "react";
import { useLanguage } from "../context/LanguageContext";
import { labels } from "./labels";
import { emotions, mapping, species, type Emotion, type Species } from "./model";
import { uncertain } from "./similarity";
import { Sprite } from "./Sprites";

export default function Picker({
  note,
  demo,
  emotion,
  kind,
  choose,
  change,
}: {
  note: string;
  demo: boolean;
  emotion: Emotion;
  kind: Species;
  choose: (e: Emotion) => void;
  change: (s: Species) => void;
}) {
  const { locale } = useLanguage(),
    l = labels(locale);
  const worker = useRef<Worker>();
  const [busy, status] = useState("");
  const [results, show] = useState<Emotion[]>([]);
  const [hint, msg] = useState<"manual" | "example" | "error" | "cleared" | null>(null);
  const names = l("feel").split(","),
    flowers = l("flowers").split(",");
  function cancel() {
    worker.current?.terminate();
    worker.current = undefined;
    status("");
  }
  useEffect(() => {
    show([]);
    msg(null);
    status("");
    return () => {
      if (worker.current?.onmessage) {
        worker.current.terminate();
        worker.current = undefined;
      }
    };
  }, [note, locale]);
  useEffect(() => () => worker.current?.terminate(), []);
  function run() {
    msg(null);
    show([]);
    if (demo) {
      msg("example");
      show(["joy", "pride", "hope"]);
      return;
    }
    if (uncertain(note)) {
      msg("manual");
      return;
    }
    if (!worker.current && !window.confirm(l("privacy"))) return;
    function fail() {
      cancel();
      msg("error");
    }
    try {
      const w = (worker.current ??= new Worker(new URL("./emotion.worker.ts", import.meta.url), {
        type: "module",
      }));
      status(l("busy"));
      w.onerror = fail;
      w.onmessage = ({ data }) => {
        if (worker.current !== w) return;
        if (data.error) {
          fail();
          return;
        }
        if (data.result) {
          status("");
          show(data.result);
          if (!data.result.length) msg("manual");
          w.onmessage = null;
        } else status(data.progress === 100 ? l("busy") : `${data.file || ""} ${data.progress}%`);
      };
      w.postMessage({ note, locale });
    } catch {
      fail();
    }
  }
  return (
    <div className="pick">
      {import.meta.env.VITE_GARDEN_AI !== "off" && (
        <button disabled={!note && !demo} onClick={busy ? cancel : run}>
          {busy ? l("cancel") : l("ai")}
        </button>
      )}
      {!demo && import.meta.env.VITE_GARDEN_AI !== "off" && (
        <button
          onClick={async () => {
            if (!window.confirm(l("clearModel") + "?")) return;
            cancel();
            show([]);
            try {
              await clearModel();
              msg("cleared");
            } catch {
              msg("error");
            }
          }}
        >
          {l("clearModel")}
        </button>
      )}
      <span role="status">
        {busy}
        {hint && l(hint)}
      </span>
      {results.map((e) => (
        <button key={e} onClick={() => choose(e)}>
          {names[emotions.indexOf(e)]} · {flowers[species.indexOf(mapping[e])]}
        </button>
      ))}
      <label>
        {l("emotion")}
        <select value={emotion} onChange={(e) => choose(emotions[e.target.selectedIndex])}>
          {emotions.map((v, i) => (
            <option key={v} value={v}>
              {names[i]}
            </option>
          ))}
        </select>
      </label>
      <label>
        {l("species")}
        <select value={kind} onChange={(e) => change(species[e.target.selectedIndex])}>
          {species.map((v, i) => (
            <option key={v} value={v}>
              {flowers[i]}
            </option>
          ))}
        </select>
      </label>
      <div style={{ width: 65 }}>
        <Sprite name={kind} />
      </div>
    </div>
  );
}
