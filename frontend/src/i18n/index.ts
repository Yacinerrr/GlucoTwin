import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { loadSettings, type Language } from "../lib/settingsStore";
import { resources } from "./resources";

/**
 * Formatting locales. French uses fr-FR for the 24-hour clock Algerians
 * read; Arabic uses ar-DZ, which keeps Latin digits as in Algeria.
 */
export const LOCALE: Record<Language, string> = { en: "en-GB", fr: "fr-FR", ar: "ar-DZ" };

void i18n.use(initReactI18next).init({
  resources,
  lng: loadSettings().language,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export function currentLanguage(): Language {
  const l = i18n.resolvedLanguage ?? i18n.language;
  return l === "fr" || l === "ar" ? l : "en";
}

export function currentLocale() {
  return LOCALE[currentLanguage()];
}

export default i18n;
