import { useTranslation } from "react-i18next";
import { currentLocale } from "../../i18n";
import { useUnit } from "../../context/SettingsContext";
import { useMemo } from "react";
import { useReducedMotion } from "motion/react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RANGE_HIGH, RANGE_LOW, formatTime, shortDate } from "../../lib/glucose";
import type { Reading } from "../../context/GlucoseDataContext";
import type { ForecastPoint } from "../../lib/forecast";

interface Props {
  readings: Reading[];
  forecast?: ForecastPoint[];
  height?: number;
}

interface Row {
  t: number;
  actual?: number;
  forecast?: number;
}

const INK_3 = "#5c6870";

/** Readings as a line over the target band, with the forecast continuing it as a dashed line. */
export function GlucoseChart({ readings, forecast = [], height = 260 }: Props) {
  const reduce = useReducedMotion();
  const { fmt: fmtGlucose, unit } = useUnit();
  const { t } = useTranslation();

  const { rows, yMax, nowT } = useMemo(() => {
    const r: Row[] = readings.map((p) => ({ t: p.at.getTime(), actual: p.value }));
    if (forecast.length && readings.length) {
      // Join the two lines at the latest reading.
      r[r.length - 1] = { ...r[r.length - 1], forecast: r[r.length - 1].actual };
      forecast.forEach((p) => r.push({ t: p.at.getTime(), forecast: p.value }));
    }
    const all = [...readings.map((p) => p.value), ...forecast.map((p) => p.value)];
    const max = Math.max(250, ...all);
    return {
      rows: r,
      yMax: max > 300 ? 400 : 300,
      nowT: readings.length ? readings[readings.length - 1].at.getTime() : undefined,
    };
  }, [readings, forecast]);

  const spanHours = rows.length > 1 ? (rows[rows.length - 1].t - rows[0].t) / 3.6e6 : 0;
  const fmt = (t: number) =>
    spanHours > 30
      ? shortDate(new Date(t))
      : formatTime(new Date(t));

  return (
    <div style={{ height }} className="w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <ReferenceArea
            y1={RANGE_LOW}
            y2={RANGE_HIGH}
            fill="#1e7a5e"
            fillOpacity={0.08}
            stroke="none"
            ifOverflow="extendDomain"
          />
          <ReferenceLine y={RANGE_LOW} stroke="#1e7a5e" strokeOpacity={0.45} />
          <ReferenceLine y={RANGE_HIGH} stroke="#1e7a5e" strokeOpacity={0.45} />
          <CartesianGrid vertical={false} stroke="#e5e9e6" />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={["dataMin", "dataMax"]}
            tickFormatter={fmt}
            tick={{ fill: INK_3, fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "#dce2de" }}
            minTickGap={36}
          />
          <YAxis
            domain={[40, yMax]}
            ticks={[70, 180, yMax]}
            tickFormatter={(v) => fmtGlucose(Number(v))}
            tick={{ fill: INK_3, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          {forecast.length > 0 && nowT !== undefined && (
            <ReferenceLine
              x={nowT}
              stroke="#5c6870"
              strokeDasharray="2 4"
              label={{ value: t("glucose.latest"), position: "insideTopLeft", fill: INK_3, fontSize: 12 }}
            />
          )}
          <Tooltip
            labelFormatter={(t) => new Date(Number(t)).toLocaleString(currentLocale(), { weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}
            formatter={(value, name) => [
              `${fmtGlucose(Number(value))} ${unit}`,
              name === "forecast" ? t("glucose.forecast") : t("glucose.reading"),
            ]}
            contentStyle={{
              borderRadius: 6,
              border: "1px solid #dce2de",
              fontSize: 13,
              boxShadow: "0 8px 24px rgb(21 34 44 / 0.12)",
            }}
          />
          <Line
            type="monotone"
            dataKey="actual"
            stroke="#15222c"
            strokeWidth={2.25}
            dot={readings.length < 30 ? { r: 3, fill: "#15222c", strokeWidth: 0 } : false}
            activeDot={{ r: 5 }}
            connectNulls
            isAnimationActive={!reduce}
            animationDuration={900}
          />
          <Line
            type="monotone"
            dataKey="forecast"
            stroke="#1e7a5e"
            strokeWidth={2.25}
            strokeDasharray="6 5"
            dot={false}
            connectNulls
            isAnimationActive={!reduce}
            animationBegin={700}
            animationDuration={900}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
