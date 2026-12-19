import { motion } from "motion/react";
import { Panel } from "../ui";
import { useTranslation } from "react-i18next";
import { useSettings, type Language } from "../../context/SettingsContext";
import type { GlucoseUnit } from "../../lib/units";
import { cx } from "../../lib/cx";

/** A row of radio buttons styled as a segmented control, with a sliding pill. */
function Segmented<T extends string>({
  name,
  legend,
  hint,
  value,
  options,
  onChange,
}: {
  name: string;
  legend: string;
  hint?: string;
  value: T;
  options: { value: T; label: string; lang?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink">{legend}</legend>
      {hint && <p className="mt-0.5 text-sm text-ink-2">{hint}</p>}
      <div className="mt-2 inline-flex rounded-full border border-mint-2 bg-white/60 p-1">
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <label
              key={o.value}
              lang={o.lang}
              className={cx(
                "relative isolate inline-flex min-h-10 cursor-pointer items-center rounded-full px-4 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest",
                checked ? "text-paper" : "text-ink-2 hover:text-forest",
              )}>
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {checked && (
                <motion.span
                  layoutId={`seg-${name}`}
                  aria-hidden
                  className="absolute inset-0 -z-10 rounded-full bg-forest"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function PreferencesPanel() {
  const { unit, language, update } = useSettings();
  const { t } = useTranslation();
  return (
    <Panel title={t("prefs.title")} description={t("prefs.desc")}>
      <div className="grid gap-6">
        <Segmented<Language>
          name="language"
          legend={t("prefs.language")}
          value={language}
          options={[
            { value: "ar", label: "العربية", lang: "ar" },
            { value: "fr", label: "Français", lang: "fr" },
            { value: "en", label: "English", lang: "en" },
          ]}
          onChange={(v) => update({ language: v })}
        />
        <Segmented<GlucoseUnit>
          name="unit"
          legend={t("prefs.unit")}
          hint={t("prefs.unitHint")}
          value={unit}
          options={[
            { value: "mg/dL", label: "mg/dL" },
            { value: "g/L", label: "g/L" },
          ]}
          onChange={(v) => update({ unit: v })}
        />
      </div>
    </Panel>
  );
}
