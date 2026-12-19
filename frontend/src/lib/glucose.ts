import i18n, { currentLocale } from "../i18n";

// Shared glucose vocabulary: the target range, how a value is classified,
// and small formatting helpers. Every screen reads from here so that
// "in range" means the same thing everywhere.

export const RANGE_LOW = 70;
export const RANGE_HIGH = 180;

// The visible scale of a range band, in mg/dL.
export const SCALE_MIN = 40;
export const SCALE_MAX = 300;

export type RangeStatus = "low" | "in" | "high";

export function classify(value: number): RangeStatus {
  if (value < RANGE_LOW) return "low";
  if (value > RANGE_HIGH) return "high";
  return "in";
}

/** "In range" and friends, in the current language. */
export function statusLabel(s: RangeStatus): string {
  return i18n.t(`status.${s}`);
}

// Tailwind classes per status (text colour that passes AA on white).
export const STATUS_TEXT: Record<RangeStatus, string> = {
  low: "text-low-ink",
  in: "text-range",
  high: "text-high-ink",
};

export const STATUS_FILL: Record<RangeStatus, string> = {
  low: "bg-low",
  in: "bg-range",
  high: "bg-high",
};

export const STATUS_SOFT: Record<RangeStatus, string> = {
  low: "bg-low-soft",
  in: "bg-range-soft",
  high: "bg-high-soft",
};

export const STATUS_HEX: Record<RangeStatus, string> = {
  low: "#c23e2b",
  in: "#1e7a5e",
  high: "#b5761a",
};

/** Position of a value on the band scale, 0-100 (clamped). */
export function scalePercent(value: number): number {
  const p = ((value - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;
  return Math.min(100, Math.max(0, p));
}

export function formatValue(value: number): string {
  return Math.round(value).toString();
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString(currentLocale(), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

/** "just now", "12 min ago", "3 h ago", or a date for older readings. */
export function timeAgo(date: Date, now: Date = new Date()): string {
  const minutes = Math.round((now.getTime() - date.getTime()) / 60000);
  if (minutes < 1) return i18n.t("time.justNow");
  if (minutes < 60) return i18n.t("time.minAgo", { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return i18n.t("time.hAgo", { count: hours });
  return shortDate(date);
}

/** "19 Dec" in the current language. */
export function shortDate(date: Date): string {
  return date.toLocaleDateString(currentLocale(), { day: "numeric", month: "short" });
}

export type Trend = "rising" | "falling" | "steady";

export interface TimedValue {
  value: number;
  at: Date;
}

/**
 * Direction from the two most recent readings, only when they are close
 * enough in time (an hour) for the direction to mean anything.
 */
export function trendOf(readings: TimedValue[]): Trend | null {
  if (readings.length < 2) return null;
  const last = readings[readings.length - 1];
  const prev = readings[readings.length - 2];
  const minutes = (last.at.getTime() - prev.at.getTime()) / 60000;
  if (minutes <= 0 || minutes > 60) return null;
  const perMinute = (last.value - prev.value) / minutes;
  if (perMinute > 1) return "rising";
  if (perMinute < -1) return "falling";
  return "steady";
}

/** Share of readings below, in and above range, as whole percentages. */
export function timeInRange(values: number[]) {
  const total = values.length;
  if (total === 0) return null;
  const low = values.filter((v) => v < RANGE_LOW).length;
  const high = values.filter((v) => v > RANGE_HIGH).length;
  const inRange = total - low - high;
  return {
    total,
    low: Math.round((low / total) * 100),
    in: Math.round((inRange / total) * 100),
    high: Math.round((high / total) * 100),
  };
}

export function firstName(fullName?: string): string {
  return fullName?.trim().split(/\s+/)[0] ?? "";
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 5) return i18n.t("time.greeting.evening");
  if (h < 12) return i18n.t("time.greeting.morning");
  if (h < 18) return i18n.t("time.greeting.afternoon");
  return i18n.t("time.greeting.evening");
}

/**
 * The backend stores UTC times without a timezone suffix
 * ("2026-12-19T11:46:00"). Read those as UTC, not local time.
 */
export function parseServerDate(value: string): Date {
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(value);
  return new Date(hasZone ? value : `${value}Z`);
}
