import type { Language } from "../context/SettingsContext";

const LOCALE: Record<Language, string> = { en: "en-GB", fr: "fr-DZ", ar: "ar-DZ" };

/** Gregorian date in the app language, e.g. "Saturday 19 December 2026". */
export function gregorianDate(d: Date, lang: Language) {
  return new Intl.DateTimeFormat(LOCALE[lang], {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

/**
 * Hijri date from the Umm al-Qura calendar built into the browser, e.g.
 * "10 Rajab 1448". Algeria fixes month starts by moon sighting, so the
 * official date can differ by a day.
 */
export function hijriDate(d: Date, lang: Language) {
  return new Intl.DateTimeFormat(`${LOCALE[lang]}-u-ca-islamic-umalqura`, {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
    .format(d)
    .replace(/\s?(AH|هـ)$/, "");
}
