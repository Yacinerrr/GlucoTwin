import type {
  GlucoseForecastRequest,
  GlucoseForecastResponse,
  InsulinDose,
} from "../services/api";
import type { Reading } from "../context/GlucoseDataContext";
import { parseServerDate } from "./glucose";

/** The forecast model (ai/model1) reads exactly this many past steps. */
export const FORECAST_INPUT = 48;
/** Each predicted step is 10 minutes (see ai/model1/inference.py). */
export const FORECAST_STEP_MIN = 10;

/**
 * Build the model input from the latest 48 real readings and the insulin
 * logged between them. Meals and activity are not logged anywhere in the
 * app yet, so those series are zeros, and the UI says so.
 */
export function buildForecastRequest(
  readings: Reading[],
  doses: InsulinDose[],
): GlucoseForecastRequest | null {
  if (readings.length < FORECAST_INPUT) return null;
  const window = readings.slice(-FORECAST_INPUT);
  const doseTimes = doses.map((d) => ({
    at: parseServerDate(d.recorded_at).getTime(),
    units: d.dose_amount,
  }));

  const insulin = window.map((r, i) => {
    const end = r.at.getTime();
    const start = i === 0 ? end - FORECAST_STEP_MIN * 60000 : window[i - 1].at.getTime();
    return doseTimes
      .filter((d) => d.at > start && d.at <= end)
      .reduce((sum, d) => sum + d.units, 0);
  });

  return {
    glucose_history: window.map((r) => r.value),
    insulin_history: insulin,
    carbs_history: new Array(FORECAST_INPUT).fill(0),
    activity_history: new Array(FORECAST_INPUT).fill(0),
    timestamps: window.map((r) => r.at.toISOString()),
  };
}

export interface ForecastPoint {
  at: Date;
  value: number;
}

export function forecastPoints(
  from: Date,
  res: GlucoseForecastResponse,
): ForecastPoint[] {
  return res.glucose_curve.map((value, i) => ({
    at: new Date(from.getTime() + (i + 1) * FORECAST_STEP_MIN * 60000),
    value,
  }));
}

export const RISK_LABEL: Record<string, string> = {
  safe: "Low risk",
  warning: "Some risk",
  danger: "High risk",
};
