import { createContext, useContext, useState, useEffect } from "react";
import { translations } from "../data/translations";

const LanguageContext = createContext();

export const SUPPORTED_LANGUAGES = ["uk", "en", "de", "pl"];

export function LanguageProvider({ children }) {
  const normalizeLocale = (raw) => {
    if (!raw || typeof raw !== "string") return "";
    const lower = raw.toLowerCase().trim();
    if (SUPPORTED_LANGUAGES.includes(lower)) return lower;
    const base = lower.split(/[-_]/)[0];
    return SUPPORTED_LANGUAGES.includes(base) ? base : "";
  };

  const [locale, setLocale] = useState(() => {
    if (typeof window === "undefined") return "uk";
    
    // 1. Check URL search param (?lang=en or ?locale=en)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlLang = normalizeLocale(
        urlParams.get("lang") || urlParams.get("locale") || urlParams.get("lng")
      );
      if (urlLang) {
        return urlLang;
      }
    } catch {
      // Ignore URL parsing errors
    }

    // 2. Check localStorage
    try {
      const saved = normalizeLocale(window.localStorage.getItem("locale"));
      if (saved) {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }

    // 3. Fallback to default
    return "uk";
  });

  // Method to change language across the app, sync storage, URL, and document
  const changeLanguage = (newLocale) => {
    const target = normalizeLocale(newLocale);
    if (!target) {
      console.warn(`[LanguageContext] Unsupported locale: ${newLocale}`);
      return;
    }

    setLocale(target);

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("locale", target);
      } catch {
        // Ignore storage errors
      }
      document.documentElement.lang = target;

      // Update URL query parameter without full reload
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("lang", target);
        window.history.replaceState({}, "", url.toString());
      } catch {
        // Ignore URL update errors
      }
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("locale", locale);
      } catch {
        // Ignore storage errors
      }
      document.documentElement.lang = locale;
      const meta = translations[locale]?.meta || translations.uk?.meta;
      if (meta?.title) {
        document.title = meta.title;
      }
      if (meta?.description) {
        const descEl = document.querySelector('meta[name="description"]');
        if (descEl) descEl.setAttribute("content", meta.description);
      }
    }
  }, [locale]);

  // Listen to popstate for back/forward navigation affecting ?lang=
  useEffect(() => {
    const handleLocationChange = () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const urlLang = normalizeLocale(
          urlParams.get("lang") || urlParams.get("locale") || urlParams.get("lng")
        );
        if (urlLang && urlLang !== locale) {
          setLocale(urlLang);
        }
      } catch {
        // Ignore errors
      }
    };

    window.addEventListener("popstate", handleLocationChange);
    return () => window.removeEventListener("popstate", handleLocationChange);
  }, [locale]);

  const t = (path, params = {}) => {
    const keys = path.split(".");
    let value = translations[locale];
    
    for (const key of keys) {
      if (value && value[key] !== undefined) {
        value = value[key];
      } else {
        // Fallback to uk translation if current locale lacks the key
        let fallbackValue = translations["uk"];
        for (const fk of keys) {
          if (fallbackValue && fallbackValue[fk] !== undefined) {
            fallbackValue = fallbackValue[fk];
          } else {
            fallbackValue = null;
            break;
          }
        }
        value = fallbackValue || path;
        break;
      }
    }

    if (typeof value === "string") {
      // Replace params like {num} or {total}
      let result = value;
      Object.entries(params).forEach(([k, v]) => {
        result = result.replace(new RegExp(`{${k}}`, "g"), v);
      });
      return result;
    }

    return value;
  };

  // i18n compatibility wrapper (conforming to standard i18next patterns like i18n.changeLanguage)
  const i18n = {
    language: locale,
    locale,
    languages: SUPPORTED_LANGUAGES,
    changeLanguage,
  };

  return (
    <LanguageContext.Provider
      value={{
        locale,
        language: locale,
        setLocale,
        changeLanguage,
        setLanguage: changeLanguage,
        supportedLanguages: SUPPORTED_LANGUAGES,
        i18n,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
