import { useTranslation } from "react-i18next";
import { useSettings, type Language } from "../../context/SettingsContext";
import { cx } from "../../lib/cx";

const LANGUAGES: { value: Language; label: string }[] = [
  { value: "ar", label: "العربية" },
  { value: "fr", label: "Français" },
  { value: "en", label: "English" },
];

/** Compact language picker for pages without the Preferences panel. */
export function LanguageSwitch({ className }: { className?: string }) {
  const { language, update } = useSettings();
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t("auth.language")} className={cx("flex flex-wrap gap-1", className)}>
      {LANGUAGES.map((l) => (
        <button
          key={l.value}
          type="button"
          lang={l.value}
          aria-pressed={language === l.value}
          onClick={() => update({ language: l.value })}
          className={cx(
            "min-h-10 rounded-full px-3 text-sm transition-colors",
            language === l.value ? "bg-mint font-medium text-forest" : "text-ink-2 hover:bg-mint/60 hover:text-forest",
          )}>
          {l.label}
        </button>
      ))}
    </div>
  );
}
