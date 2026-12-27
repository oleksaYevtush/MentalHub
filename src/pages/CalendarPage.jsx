import { useWorkspace } from "../store/workspace";
import { useEffect, useRef, useState } from "react";
import Button from "../components/ui/Button";
import { useLanguage } from "../context/LanguageContext";
import { Sprite } from "../garden/Sprites";
import { mapping } from "../garden/model";
import { labels } from "../garden/labels";
import { maxNoteLength } from "../store/useMoodStore";
import { dayKey, monthDays, moods, palette, readDay, writeDay } from "../store/calendar";

const control = "rounded-xl border border-default bg-surface px-3 py-2 hover:bg-periwinkle/10";
const card = "rounded-3xl border border-default bg-surface shadow-sm p-3 sm:p-6";

function Mood({ mood }) {
  const { t } = useLanguage();
  return <>
    <span className="size-3 shrink-0 rounded-full" style={{ background: palette[mood] }} />
    {t("calendar." + mood)}
  </>;
}

function DayEditor({ date, entry, close, save }) {
  const { locale, t } = useLanguage();
  const dialog = useRef(null);
  const [mood, setMood] = useState(entry?.mood || "");
  const [note, setNote] = useState(entry?.note || "");
  const [error, setError] = useState(false);
  useEffect(() => {
    dialog.current.showModal();
  }, []);

  function commit(value) {
    if (save(value)) dialog.current.close();
    else setError(true);
  }

  return <dialog ref={dialog} aria-labelledby="calendar-date" onClose={close} data-lenis-prevent=""
    className="fixed inset-0 m-auto w-[min(28rem,92vw)] max-h-[90dvh] overflow-y-auto rounded-3xl bg-surface text-default p-5 sm:p-7 shadow-xl backdrop:bg-black/40">
    <h2 id="calendar-date" className="font-serif text-xl font-semibold">
      {date.toLocaleDateString(locale, { dateStyle: "long" })}
    </h2>
    <div className="grid grid-cols-2 gap-2 my-4 text-xs sm:text-sm">
      {moods.map(key => <button key={key} aria-pressed={mood === key} onClick={() => setMood(key)}
        className={control + " !px-2 flex items-center gap-2 aria-pressed:ring-2 aria-pressed:ring-periwinkle"}>
        <Mood mood={key} />
      </button>)}
    </div>
    <textarea rows={4} value={note} onChange={e => setNote(e.target.value)} maxLength={maxNoteLength}
      className="w-full border border-default rounded-xl p-3 bg-surfaceSubtle text-sm"
      aria-label={t("tracker.placeholder")} placeholder={t("tracker.placeholder")} />
    {error && <p role="alert">{t("tracker.storageError")}</p>}
    <div className="flex flex-wrap gap-2 mt-4 text-sm">
      <button disabled={!mood} onClick={() => commit({ mood, note })}
        className="rounded-xl px-4 py-3 bg-atlantis text-white font-semibold disabled:opacity-50">{t("tracker.save")}</button>
      <button className={control} onClick={() => dialog.current.close()}>{labels(locale)("cancel")}</button>
    </div>
    {entry && <button className="mt-4 text-sm text-muted underline underline-offset-4"
      onClick={() => window.confirm(t("calendar.confirm")) && commit(null)}>{t("calendar.remove")}</button>}
  </dialog>;
}

function Month({ year, month, move, today }) {
  const { locale, t } = useLanguage();
  const dates = monthDays(year, month);
  const load = () => Object.fromEntries(dates.map(date => [dayKey(date), readDay(dayKey(date))]));
  const [entries, setEntries] = useState(load);
  const [selected, select] = useState(null);
  const filled = Object.values(entries).filter(Boolean);
  const counts = moods.map(mood => filled.filter(entry => entry.mood === mood).length);
  const frequent = moods.filter((_, i) => counts[i] && counts[i] === Math.max(...counts));
  const offset = (dates[0].getDay() + 6) % 7;

  function save(value) {
    const key = dayKey(selected.date);
    const current = readDay(key);
    if (current === undefined || current?.note !== selected.entry?.note || current?.mood !== selected.entry?.mood) {
      setEntries(load());
      return false;
    }
    try {
      writeDay(key, value);
      setEntries({ ...entries, [key]: value });
      return true;
    } catch {
      return false;
    }
  }

  return <div className="grid min-w-0 md:grid-cols-[minmax(0,1fr)_16rem] gap-5 items-start">
    <section className={card + " min-w-0"}>
      <div className="flex items-center justify-between mb-5">
        <button className={control} aria-label={t("calendar.prev")} onClick={() => move(-1)}>←</button>
        <h2 aria-live="polite" className="font-serif text-lg sm:text-2xl font-semibold first-letter:uppercase">
          {dates[0].toLocaleDateString(locale, { month: "long", year: "numeric" })}
        </h2>
        <button className={control} aria-label={t("calendar.next")} onClick={() => move(1)}>→</button>
      </div>
      <div className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-1 sm:gap-2 text-center text-sm">
        {Array.from({ length: 7 }, (_, i) => <span key={i} className="pb-2 text-xs text-muted font-mono uppercase">
          {new Date(2024, 0, 1 + i).toLocaleDateString(locale, { weekday: "short" })}
        </span>)}
        {dates.map((date, i) => {
          const key = dayKey(date);
          const entry = entries[key];
          const color = palette[entry?.mood];
          const name = date.toLocaleDateString(locale, { dateStyle: "long" });
          return <button key={key} disabled={entry === undefined} onClick={() => select({ date, entry })}
            aria-label={entry ? name + ", " + t("calendar." + entry.mood) : name}
            aria-current={key === dayKey(today) ? "date" : undefined}
            style={{ gridColumnStart: i ? undefined : offset + 1, backgroundColor: color && color + "38" }}
            className="flex flex-col items-center justify-center gap-1 min-h-11 aspect-square w-full bg-surfaceSubtle rounded-lg sm:rounded-2xl hover:ring-1 ring-periwinkle aria-[current=date]:ring-2 disabled:opacity-40">
            {i + 1}
            <span className="w-3 h-1.5 rounded-full" style={{ backgroundColor: color }} />
          </button>;
        })}
      </div>
      {Object.values(entries).includes(undefined) && <p role="alert">{t("tracker.damaged")}</p>}
    </section>
    <aside className={card + " space-y-4 text-sm"}>
      <dl className="space-y-3" aria-live="polite">
        <div className="flex justify-between items-center gap-2">
          <dt className="text-muted">{t("calendar.days")}</dt>
          <dd className="font-mono font-semibold">{filled.length} / {dates.length}</dd>
        </div>
        <div className="border-t border-default pt-4">
          <dt className="text-muted">{t("calendar.frequent")}</dt>
          <dd className="mt-2 flex items-center gap-3 font-serif text-lg font-semibold">
            <span className="block w-14 shrink-0 [&>.sprite]:block [&>.sprite]:bg-no-repeat">
              <Sprite name={frequent.length === 1 ? mapping[frequent[0]] : "sprout"} />
            </span>
            {frequent.map(key => t("calendar." + key)).join(", ") || "—"}
          </dd>
        </div>
      </dl>
      <ul className="border-t border-default pt-4 grid grid-cols-2 md:grid-cols-1 gap-3">
        {moods.map((key, i) => <li key={key} className="flex items-center gap-2">
          <Mood mood={key} /><span className="ml-auto text-muted font-mono">{counts[i]}</span>
        </li>)}
      </ul>
    </aside>
    {selected && <DayEditor date={selected.date} entry={selected.entry} close={() => select(null)} save={save} />}
  </div>;
}

export default function CalendarPage() {
  const { t } = useLanguage();
  const version = useWorkspace(state => state.version);
  const today = new Date();
  const [view, setView] = useState(today);
  const year = view.getFullYear();
  const month = view.getMonth();
  return <main className="paper-texture min-h-screen px-3 sm:px-8 py-8 sm:py-12">
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <Button to="/" variant="ghost" size="sm">← {t("navbar.home")}</Button>
        <button className={control + " text-sm"} onClick={() => setView(today)}>{t("calendar.today")}</button>
      </div>
      <header>
        <h1 className="font-serif font-semibold text-3xl sm:text-4xl tracking-tight">{t("calendar.title")}</h1>
        <p className="text-muted mt-2 text-sm">{t("calendar.hint")}</p>
      </header>
      <Month key={year + "-" + month + "-" + version} year={year} month={month} today={today}
        move={step => setView(new Date(year, month + step, 1))} />
      <p className="text-xs text-muted">{t("tracker.confidentiality")}</p>
    </div>
  </main>;
}
