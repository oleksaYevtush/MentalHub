import { recordActivity } from "../../account/activity";
import { Link } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import EmojiScale from "./EmojiScale";
import useMoodStore, { tagKeys, maxNoteLength } from "../../store/useMoodStore";
import { useLanguage } from "../../context/LanguageContext";

/** @param {{ initial?: import("../../garden/model").Entry, onSave?: (draft: Pick<import("../../garden/model").Entry, "mood"|"rawNote"|"tagKeys">)=>boolean, children?: (note:string)=>import("react").ReactNode, action?: string }} props */
export default function MoodCheckIn({ initial, onSave, children, action } = {}) {
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const { locale, t } = useLanguage();
  const [mood, setMood] = useState(initial?.mood ?? 0);
  const [note, setNote] = useState(initial?.rawNote ?? "");
  const [selectedTagKeys, setSelectedTagKeys] = useState(initial?.tagKeys ?? []);
  const [savedId, remember] = useState("");
  const [isSavedRecently, setIsSavedRecently] = useState(false);
  const addEntry = useMoodStore(state => state.addEntry);

  const toggleTag = (key) => {
    setSelectedTagKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSave = () => {
    if (!mood) return;
    setIsSavedRecently(false);
    const draft = { mood, tagKeys: selectedTagKeys, rawNote: note };
    if (onSave) {
      onSave(draft);
      return;
    }
    const id = crypto.randomUUID();
    if (!addEntry({ ...draft, id, date: new Date().toISOString() })) return;
    void recordActivity("journal");
    remember(id);
    setMood(0);
    setNote("");
    setSelectedTagKeys([]);
    setIsSavedRecently(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsSavedRecently(false), 3000);
  };

  const dateLocaleMap = {
    uk: "uk-UA",
    en: "en-US",
    de: "de-DE",
    pl: "pl-PL",
  };
  const dateLocaleString = dateLocaleMap[locale] || "uk-UA";

  return (
    <div className="bg-surface border border-default rounded-2xl p-6 sm:p-8 shadow-xs">
      <div className="flex items-center justify-between border-b border-default/70 pb-3 mb-5">
        <span className="text-xs font-mono text-muted uppercase">
          {t("tracker.newEntry")}
        </span>
        <span className="text-xs font-mono text-primary">
          {new Date().toLocaleDateString(dateLocaleString, { weekday: "short", day: "numeric", month: "short" })}
        </span>
      </div>

      <h2 className="text-lg sm:text-xl font-serif font-semibold text-default mb-4">
        {t("tracker.title")}
      </h2>

      {/* Emoji Scale */}
      <EmojiScale selected={mood} onSelect={setMood} />

      {/* Quick context tags */}
      <div className="mt-5">
        <div className="text-[11px] font-mono text-muted uppercase mb-2">
          {t("tracker.contextTitle")}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {tagKeys.map((key) => {
            const isSelected = selectedTagKeys.includes(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleTag(key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-sans transition-all cursor-pointer ${
                  isSelected
                    ? "bg-primary/15 text-primary border border-primary/30 font-medium"
                    : "bg-surfaceSubtle hover:bg-border text-muted border border-default"
                }`}
              >
                {t(`tracker.tags.${key}`)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Note input */}
      <div className="mt-4">
        <textarea
          className="w-full border border-default rounded-xl p-3.5 text-sm text-default bg-surfaceSubtle resize-none placeholder:text-muted focus:outline-none focus:border-primary transition-colors font-sans"
          aria-label={t("tracker.placeholder")}
          rows={3}
          maxLength={maxNoteLength}
          placeholder={t("tracker.placeholder")}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      {children?.(note)}
      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          onClick={handleSave}
          disabled={!mood}
          className={`flex-1 py-3 px-6 rounded-xl font-mono font-semibold text-sm transition-all cursor-pointer ${
            mood
              ? "bg-primary hover:bg-primary-hover text-white shadow-xs"
              : "bg-surfaceSubtle text-muted border border-default cursor-not-allowed opacity-60"
          }`}
        >
          {action || t("tracker.save")}
        </button>

        {isSavedRecently && (
          <span className="text-xs font-mono text-primary animate-pulse">
            ✓ {t("tracker.saved")}
          </span>
        )}
      </div>
      {savedId && <Link className="block text-primary mt-3 underline" to={`/garden?lang=${locale}`} state={{ plant: savedId }}>
        {t("plantCTA")}
      </Link>}
    </div>
  );
}
