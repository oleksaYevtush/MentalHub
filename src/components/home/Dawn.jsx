import { useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
import "./dawn.css";

const currents = [
  "M-10 726 Q288 581 825 572",
  "M418 746 C-53 641 682 560 835 575",
  "M586 717 Q718 664 845 642",
  "M921 641 C1490 624 1454 512 1110 519",
  "M930 574 C1212 528 871 544 1127 519 S1730 501 1310 462",
];

export default function Dawn() {
  const [paused, setPaused] = useState(false);
  const { t } = useLanguage();
  return (
    <>
      <div className="dawn-landscape" aria-hidden="true" data-paused={paused}>
        <div className="dawn-sun" />
        <div className="dawn-mist" />
        <svg viewBox="0 0 1774 887" preserveAspectRatio="none" width="100%" height="100%">
          {currents.map((d, i) => (
            <g key={d} fill="none" strokeLinecap="round" stroke={i % 2 ? "#fff2bb" : "#c5f7ff"}>
              <path d={d} className="dawn-current" strokeWidth="3" strokeDasharray="1 29 2 73 1 17" />
              <path d={d} className="dawn-current" strokeWidth="2" strokeDasharray="8 119 2 81"
                transform="translate(0 6)" style={{ animationDuration: "12s" }} />
            </g>
          ))}
        </svg>
      </div>
      <div className="dawn-stars" aria-hidden="true" data-paused={paused}>
        {Array.from({ length: 64 }, (_, i) => (
          <i key={i} style={{
            left: `${(i * 61.8) % 100}%`,
            top: `${(i * i * 1.37 + i * 9) % 95}%`,
            animationDelay: `-${i * 1.71}s`,
            animationDuration: `${7 + i % 9}s`,
          }} />
        ))}
      </div>
      <button type="button" className="dawn-toggle" aria-label={t(paused ? "hero.resumeScene" : "hero.pauseScene")}
        onClick={() => setPaused(!paused)}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d={paused ? "M4 2L14 8L4 14Z" : "M3 2H6V14H3ZM10 2H13V14H10Z"} />
        </svg>
      </button>
    </>
  );
}
