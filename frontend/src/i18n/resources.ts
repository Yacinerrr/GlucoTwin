import { common } from "./locales/common";
import { glucose } from "./locales/glucose";
import { dashboard } from "./locales/dashboard";
import { ramadan } from "./locales/ramadan";
import { insulin } from "./locales/insulin";
import { meals } from "./locales/meals";
import { profile } from "./locales/profile";
import { auth } from "./locales/auth";

type Bundle = { en: object; fr: object; ar: object };

const bundles: Bundle[] = [common, glucose, dashboard, ramadan, insulin, meals, profile, auth];

function merge(lang: keyof Bundle) {
  return Object.assign({}, ...bundles.map((b) => b[lang]));
}

export const resources = {
  en: { translation: merge("en") },
  fr: { translation: merge("fr") },
  ar: { translation: merge("ar") },
};
