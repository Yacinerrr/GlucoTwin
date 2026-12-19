/**
 * Glucose units. The backend and the models always work in mg/dL; the app
 * can show g/L, as Algerian labs and doctors usually write it.
 * 1 g/L = 100 mg/dL exactly.
 */
export type GlucoseUnit = "mg/dL" | "g/L";

export function toUnit(mgdl: number, unit: GlucoseUnit): number {
  return unit === "g/L" ? mgdl / 100 : mgdl;
}

export function fromUnit(value: number, unit: GlucoseUnit): number {
  // Round off float noise: 1.1 * 100 is 110.00000000000001.
  return unit === "g/L" ? Math.round(value * 100 * 1000) / 1000 : value;
}

/** mg/dL as a whole number; g/L with two decimals (1.42). */
export function formatGlucose(mgdl: number, unit: GlucoseUnit): string {
  return unit === "g/L" ? (mgdl / 100).toFixed(2) : Math.round(mgdl).toString();
}

/** Input step and placeholder that suit each unit. */
export const UNIT_INPUT: Record<GlucoseUnit, { step: string; placeholder: string }> = {
  "mg/dL": { step: "1", placeholder: "120" },
  "g/L": { step: "0.01", placeholder: "1.20" },
};
