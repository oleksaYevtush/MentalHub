import { recordActivity } from "../account/activity";
import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import MoodCheckIn from "../components/tracker/MoodCheckIn";
import BreathingExercise from "../components/home/BreathingExercise";
import useMoodStore from "../store/useMoodStore";
import { useLanguage } from "../context/LanguageContext";
import { labels } from "./labels";
import {
  type Entry,
  type Emotion,
  type Species,
  type Weather,
  mapping,
  sample,
  plantAt,
  plantAll,
  plots,
  resolveWeather,
  stage,
  species,
  weather,
  emotions,
} from "./model";
import Scene from "./Scene";
import Picker from "./Picker";
import { Sprite } from "./Sprites";
import "./garden.css";

type Panel = "intro" | "stats" | "history" | "breath" | "add" | "detail" | "edit" | null;
function preference(key: string) {
  try {
    return localStorage.getItem("garden." + key);
  } catch {
    return null;
  }
}
function demoNotes(locale: string) {
  const l = labels(locale);
  return l("moments").split(",").flatMap((moment, i) =>
    l("notes").split(",").map((_, j, notes) => moment + " · " + notes[(j + 5 * i) % notes.length]),
  );
}
export default function Garden() {
  const location = useLocation();
  const demo = new URLSearchParams(location.search).get("demo") === "true";
  return <World key={String(demo)} demo={demo} requested={demo ? "" : location.state?.plant} />;
}
function World({ demo, requested }: { demo: boolean; requested?: string }) {
  const { locale, t, changeLanguage, supportedLanguages } = useLanguage();
  const l = labels(locale);
  const personal = useMoodStore((s) => s.entries);
  const damaged = useMoodStore((s) => s.damaged);
  const [start] = useState(Date.now);
  const [now, time] = useState(start);
  const [fiction, write] = useState<Entry[] | null>(null);
  const examples = useMemo(
    () => (demo ? sample(demoNotes(locale), start) : []),
    [locale, start, demo],
  );
  const entries: Entry[] = demo ? (fiction ?? examples) : personal;
  const plants = useMemo(() => entries.filter((r) => r.plant), [entries]);
  const [island, go] = useState(0);
  const count =
    1 + Math.floor(plants.reduce((max, r) => Math.max(max, r.plant?.slot ?? 0), 0) / plots.length);
  const current = Math.min(island, count - 1);
  const visible = plants.filter((r) => Math.floor((r.plant?.slot ?? 0) / plots.length) === current);
  const target = entries.find((e) => e.id === requested && !e.plant);
  const [panel, open] = useState<Panel>(
    target ? "edit" : demo || preference("visited") ? null : "intro",
  );
  const [id, select] = useState(target?.id);
  const row = entries.find((e) => e.id === id);
  const [emotion, feel] = useState<Emotion>(target?.emotion ?? "neutral");
  const [kind, change] = useState<Species>(target?.plant?.species ?? "sprout");
  const [mode, setMode] = useState<Weather>(
    () => weather.find((v) => v === preference("weather")) ?? "auto",
  );
  const sky = resolveWeather(mode, new Date(now).getHours());
  const [paused, pause] = useState(() => preference("paused") === "true");
  const reduced = useReducedMotion();
  const still = Boolean(paused || reduced);
  const [broken, assetError] = useState(false);
  useEffect(() => {
    let active = true;
    const files = ["garden-base", "objects-spritesheet", "plants-spritesheet"].map((name) => {
      const image = new Image();
      image.onerror = () => {
        if (active) assetError(true);
      };
      image.src = "/garden/" + name + ".png";
      return image;
    });
    return () => {
      active = false;
      files.forEach((image) => {
        image.onerror = null;
      });
    };
  }, []);
  const [error, warn] = useState(false);
  const [dark, theme] = useState(() => document.documentElement.classList.contains("dark"));
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const flowers = l("flowers").split(","),
    names = l("feel").split(",");
  const route = "/garden?lang=" + locale;
  function remember(k: string, v: string) {
    try {
      localStorage.setItem("garden." + k, v);
    } catch {
      warn(true);
    }
  }
  function environment(v: Weather) {
    setMode(v);
    remember("weather", v);
  }
  useEffect(() => {
    const timer = setInterval(() => time(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const node = dialog.current;
    if (panel) {
      node?.showModal();
      title.current?.focus();
      if (node) node.scrollTop = 0;
    } else node?.close();
  }, [panel]);
  function close() {
    if (panel === "intro") remember("visited", "yes");
    open(null);
  }
  function edit(item?: Entry) {
    select(item?.id);
    feel(item?.emotion ?? "neutral");
    change(item?.plant?.species ?? mapping[item?.emotion ?? "neutral"]);
    open(item ? "edit" : "add");
  }
  function details(item: Entry) {
    select(item.id);
    open("detail");
  }
  function update(fn: (rows: Entry[]) => Entry[]) {
    const ok = demo ? true : useMoodStore.getState().updateGarden(fn);
    if (demo) write(fn(entries));
    if (ok && !demo) void recordActivity("garden");
    warn(!ok);
    if (ok) close();
    return ok;
  }
  function save(draft: Pick<Entry, "mood" | "tagKeys" | "rawNote">) {
    const date = new Date().toISOString(),
      uid = row?.id ?? crypto.randomUUID();
    const plant = plantAt(entries, uid, kind, date);
    const result = { ...draft, id: uid, date: row?.date ?? date, plant, emotion };

    const ok = update((rows) =>
      row ? rows.map((e) => (e.id === uid ? result : e)) : [...rows, result],
    );
    if (ok) {
      go(Math.floor(plant.slot / plots.length));
      time(Date.now());
      remember("visited", "yes");
    }
    return ok;
  }
  const demoLink = <Link to={route + "&demo=true"}>{l("demo")}</Link>;
  const bulk = !demo && entries.length > plants.length && (
    <button onClick={() => window.confirm(l("confirm")) && update(plantAll)}>{l("bulk")}</button>
  );
  const warning = (error || (!demo && damaged)) && (
    <p role="alert">
      {t("tracker.storageError")}{" "}
      <Link to={"/tracker?lang=" + locale}>{t("navbar.moodTracker")}</Link>
    </p>
  );
  return (
    <main className={"garden sky-" + sky + (still ? " quiet" : "")}>
      <header>
        <Link to={"/?lang=" + locale}>← MentalHub</Link>
        <h1>{l("title")}</h1>
        <div className="options">
          <select
            aria-label={t("navbar.languageLabel")}
            value={locale}
            onChange={(e) => changeLanguage(e.target.value)}
          >
            {supportedLanguages.map((v) => (
              <option key={v} value={v}>
                {v.toUpperCase()}
              </option>
            ))}
          </select>
          <button
            aria-label={t("common.toggleTheme")}
            onClick={() => {
              document.documentElement.classList.toggle("dark", !dark);
              theme(!dark);
              try {
                localStorage.setItem("theme", dark ? "light" : "dark");
              } catch {
                warn(true);
              }
            }}
          >
            {dark ? "☀" : "☾"}
          </button>
        </div>
      </header>
      <div className="controls">
        {weather.map((v, i) => (
          <button key={v} aria-pressed={mode === v} onClick={() => environment(v)}>
            {l("env").split(",")[i]}
          </button>
        ))}
        <button
          disabled={!!reduced}
          onClick={() => {
            pause(!paused);
            remember("paused", String(!paused));
          }}
        >
          {still ? "▷ " + l("play") : "Ⅱ " + l("pause")}
        </button>
      </div>
      {demo && (
        <div className="banner">
          {l("demoLabel")} <Link to={route}>{l("own")} →</Link>
        </div>
      )}
      {!panel && warning}
      {broken && (
        <button className="gardenNotice" onClick={() => window.location.reload()}>
          {l("retry")}
        </button>
      )}
      <Scene
        mode={sky}
        still={still}
        now={now}
        l={l}
        rows={visible}
        select={details}
        open={(key) => (key === "add" ? edit() : open(key))}
        light={() => environment(sky === "night" ? "day" : "night")}
      />
      <div className="pages">
        {count > 1 && (
          <>
            <button disabled={!current} onClick={() => go(current - 1)}>
              ←
            </button>
            {l("island")} {current + 1} / {count}
            <button disabled={current === count - 1} onClick={() => go(current + 1)}>
              →
            </button>
          </>
        )}
        {count === 1 && l("empty")}
      </div>
      <nav>
        <button className="mainAction" onClick={() => edit()}>
          ＋ {l("add")}
        </button>
        <button onClick={() => open("history")}>{l("history")}</button>
        <button onClick={() => open("stats")}>{l("stats")}</button>
        <button onClick={() => open("breath")}>{l("breath")}</button>
        {!demo && demoLink}
      </nav>
      <dialog
        ref={dialog}
        className={panel === "intro" ? "garden-intro" : undefined}
        aria-labelledby="gardenTitle"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        data-lenis-prevent
      >
        <button className="dismiss" aria-label={l("back")} onClick={close}>
          ×
        </button>
        <h2 id="gardenTitle" tabIndex={-1} ref={title}>
          {panel && l(panel === "intro" ? "title" : panel === "detail" ? "history" : panel)}
        </h2>
        {warning}
        {panel === "intro" && (
          <div className="actions">
            <p>{l("intro")}</p>
            <button
              className="mainAction"
              onClick={() => {
                remember("visited", "yes");
                edit();
              }}
            >
              {l("first")}
            </button>
            {bulk}
            {demoLink}
          </div>
        )}
        {panel === "breath" && <BreathingExercise demo={demo} />}
        {panel === "stats" && (
          <div className="actions">
            <p>
              {l("plants")} · {plants.length} / {entries.length} {l("history")}
            </p>
            {species.map((s, i) => {
              const n = plants.filter((r) => r.plant?.species === s).length;
              return n ? (
                <p key={s}>
                  {flowers[i]} · {n}
                </p>
              ) : null;
            })}
            {bulk}
            <button onClick={() => open("history")}>{l("history")}</button>
          </div>
        )}
        {panel === "history" && (
          <div className="actions">
            {bulk}
            <button onClick={() => edit()}>{l("add")}</button>
            {entries
              .slice()
              .reverse()
              .map((e) => (
                <button key={e.id} onClick={() => details(e)}>
                  {new Date(e.date).toLocaleDateString(locale)} ·{" "}
                  {e.plant ? flowers[species.indexOf(e.plant.species)] : l("plant")}{" "}
                  {e.rawNote.slice(0, 45)}
                </button>
              ))}
          </div>
        )}
        {panel === "detail" && row && (
          <div className="actions">
            {row.plant && (
              <>
                <div className="portrait">
                  <Sprite name={row.plant.species} />
                </div>
                <strong>
                  {flowers[species.indexOf(row.plant.species)]} ·{" "}
                  {l("stages").split(",")[stage(row.plant.created, now)]}
                </strong>
              </>
            )}
            <p>
              {names[emotions.indexOf(row.emotion ?? "neutral")]} · {row.mood}/5 ·{" "}
              {new Date(row.date).toLocaleDateString(locale)}
            </p>
            <p>{row.tagKeys.map((k) => t("tracker.tags." + k)).join(" · ")}</p>
            <p style={{ whiteSpace: "pre-wrap" }}>{row.rawNote}</p>
            <button onClick={() => edit(row)}>{l(row.plant ? "edit" : "plant")}</button>
            {row.plant && (
              <button
                onClick={() =>
                  window.confirm(l("remove") + "?") &&
                  update((rows) => rows.map((e) => (e.id === id ? { ...e, plant: undefined } : e)))
                }
              >
                {l("remove")}
              </button>
            )}
            <button
              onClick={() =>
                window.confirm(l("delete") + "?") &&
                update((rows) => rows.filter((e) => e.id !== id))
              }
            >
              {l("delete")}
            </button>
          </div>
        )}
        {(panel === "edit" || panel === "add") && (
          <MoodCheckIn
            initial={row}
            action={row?.plant ? t("tracker.save") : l("plant")}
            onSave={save}
          >
            {(note) => (
              <Picker
                note={note}
                demo={demo}
                emotion={emotion}
                kind={kind}
                choose={(e) => {
                  feel(e);
                  change(mapping[e]);
                }}
                change={change}
              />
            )}
          </MoodCheckIn>
        )}
      </dialog>
    </main>
  );
}
