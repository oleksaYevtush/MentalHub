import SaveCopy from "../../account/SaveCopy";
import { useState } from "react";
import useMoodStore from "../../store/useMoodStore";
import { formatDate } from "../../utils/formatDate";
import { useLanguage } from "../../context/LanguageContext";

const moodEmojis = {
  1: "🌑",
  2: "🌧️",
  3: "☁️",
  4: "🌤️",
  5: "☀️",
};

export default function MoodHistory() {
  const { locale, t } = useLanguage();
  const { entries, error, damaged, clearEntries, recoverEntries } = useMoodStore();
  const [limit, setLimit] = useState(8);
  const recent = entries.slice(-limit).reverse();

  if (!recent.length && !damaged && !error) return null;

  return (
    <div className="bg-surface border border-default rounded-2xl p-6 sm:p-8 shadow-xs">
      <div className="flex items-center justify-between border-b border-default/70 pb-3 mb-6">
        <span className="text-xs font-mono text-muted uppercase">
          {t("tracker.archiveTag")}
        </span>
        <span className="text-xs font-mono text-muted">
          {t("tracker.totalEntries", { count: entries.length })}
        </span>
      </div>

      <h2 className="text-lg sm:text-xl font-serif font-semibold text-default mb-4">
        {t("tracker.historyTitle")}
      </h2>

      <div className="space-y-3">
        {recent.map((e) => {
          const emoji = moodEmojis[e.mood] || "📝";
          const label = t(`tracker.moodLabels.${e.mood}`);
          const displayNote = [e.tagKeys.map(k => t(`tracker.tags.${k}`)).join(" • "), e.rawNote]
            .filter(Boolean).join(" — ");
          return (
            <div
              key={e.id}
              className="p-4 rounded-xl bg-surfaceSubtle border border-default flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-lg bg-surface border border-default flex items-center justify-center text-xl shrink-0">
                {emoji}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-mono font-bold text-default">
                    {label}
                  </span>
                  <span className="text-[11px] font-mono text-muted">
                    {formatDate(e.date, locale)}
                  </span>
                </div>
                {displayNote && (
                  <p className="text-xs sm:text-sm text-default/90 font-sans leading-relaxed break-words">
                    {displayNote}
                  </p>
                )}
                <SaveCopy record={{
                  kind: "mood", source_id: e.id, recorded_at: e.date,
                  value: e.mood, note: e.rawNote, tags: e.tagKeys,
                }} />
              </div>
            </div>
          );
        })}
      </div>
      {error && <p role="alert">{t("tracker.storageError")}</p>}
      {damaged && <p role="alert">{t("tracker.damaged")}</p>}
      <div className="flex gap-4 mt-4 text-xs text-primary">
        {limit < entries.length && <button onClick={() => setLimit(limit + 8)}>{t("tracker.more")}</button>}
        {damaged && entries.length > 0 && (
          <button onClick={() => window.confirm(t("tracker.recover")) && recoverEntries()}>
            {t("tracker.recover")}
          </button>
        )}
        <button onClick={() => window.confirm(t("tracker.confirm")) && clearEntries()}>
          {t("tracker.clear")}
        </button>
      </div>
    </div>
  );
}
