/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { formatGlucose, fromUnit, toUnit, type GlucoseUnit } from "../lib/units";

export type Language = "en" | "fr" | "ar";

export interface Settings {
  unit: GlucoseUnit;
  language: Language;
  /** City or wilaya used for prayer times on the Ramadan page. */
  city: string;
}

const STORAGE_KEY = "glucotwin.settings";
const DEFAULTS: Settings = { unit: "mg/dL", language: "en", city: "" };

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const s = JSON.parse(raw);
    return {
      unit: s.unit === "g/L" ? "g/L" : "mg/dL",
      language: s.language === "fr" || s.language === "ar" ? s.language : "en",
      city: typeof s.city === "string" ? s.city : "",
    };
  } catch {
    return DEFAULTS;
  }
}

interface SettingsValue extends Settings {
  update: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsValue | null>(null);

/** Device-level preferences, saved in this browser only. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  // Keep the document language and direction in step with the setting.
  useEffect(() => {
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
  const { unit } = useSettings();
  return useMemo(
    () => ({
      unit,
      fmt: (mgdl: number) => formatGlucose(mgdl, unit),
      toUnit: (mgdl: number) => toUnit(mgdl, unit),
      fromUnit: (value: number) => fromUnit(value, unit),
    }),
    [unit],
  );
}
