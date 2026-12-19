import type { GlucoseUnit } from "./units";

export type Language = "en" | "fr" | "ar";

export interface Settings {
  unit: GlucoseUnit;
  language: Language;
  /** City or wilaya used for prayer times on the Ramadan page. */
  city: string;
}

export const SETTINGS_KEY = "glucotwin.settings";

/** French or Arabic browsers start in that language; everyone else in English. */
function browserLanguage(): Language {
  const l = (navigator.language || "en").toLowerCase();
  if (l.startsWith("ar")) return "ar";
  if (l.startsWith("fr")) return "fr";
  return "en";
}

export function loadSettings(): Settings {
  const fallback: Settings = { unit: "mg/dL", language: browserLanguage(), city: "" };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return fallback;
    const s = JSON.parse(raw);
    return {
      unit: s.unit === "g/L" ? "g/L" : "mg/dL",
      language: s.language === "fr" || s.language === "ar" || s.language === "en" ? s.language : fallback.language,
      city: typeof s.city === "string" ? s.city : "",
    };
  } catch {
    return fallback;
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}
