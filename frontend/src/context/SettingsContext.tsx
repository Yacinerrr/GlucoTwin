/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import i18n from "../i18n";
import { loadSettings, saveSettings, type Language, type Settings } from "../lib/settingsStore";
import { formatGlucose, fromUnit, inputGlucose, toUnit } from "../lib/units";

export type { Language, Settings };

interface SettingsValue extends Settings {
  update: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsValue | null>(null);

/** Device-level preferences, saved in this browser only. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);

  const update = useCallback((patch: Partial<Settings>) => {
    // Switch now, so nothing renders a frame in the old language.
    if (patch.language) void i18n.changeLanguage(patch.language);
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  // Keep i18next, the document language and the direction in step.
  useEffect(() => {
    void i18n.changeLanguage(settings.language);
    document.documentElement.lang = settings.language === "ar" ? "ar-DZ" : settings.language;
    document.documentElement.dir = settings.language === "ar" ? "rtl" : "ltr";
  }, [settings.language]);

  const value = useMemo(() => ({ ...settings, update }), [settings, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}

/** Formatting helpers for the chosen glucose unit. */
export function useUnit() {
  const { unit, language } = useSettings();
  return useMemo(
    () => ({
      unit,
      fmt: (mgdl: number) => formatGlucose(mgdl, unit),
      input: (mgdl: number) => inputGlucose(mgdl, unit),
      toUnit: (mgdl: number) => toUnit(mgdl, unit),
      fromUnit: (value: number) => fromUnit(value, unit),
    }),
    // language: display formatting follows it (1.42 / 1,42).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [unit, language],
  );
}
