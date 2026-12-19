import { useUnit } from "../../context/SettingsContext";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Check, Info } from "lucide-react";
import { AxiosError } from "axios";
import { glucoseAPI, insulinAPI } from "../../services/api";
import { useAuth } from "../../context/Authcontext";
import { useCurrentPatient } from "../../context/CurrentPatientContext";
import { useGlucoseData } from "../../context/GlucoseDataContext";
import { formatTime, timeAgo, timeInRange } from "../../lib/glucose";
import { RangeBand } from "../../components/glucose/RangeBand";
import {
  Button,
  EmptyState,
  LoadingBlock,
  Notice,
  PageHeader,
  Panel,
  TextField,
} from "../../components/ui";

interface SacPrediction {
  recommended_dose: number;
  raw_dose: number;
  blocked: boolean;
  current_glucose: number;
  carbs_intake: number;
}

/* ---------------- Dose suggestion ---------------- */

function DoseCalculator() {
  const { user } = useAuth();
  const { latest } = useGlucoseData();
  const [params] = useSearchParams();
  const isPatient = user?.role === "patient";

  const { unit, fmt, fromUnit, toUnit } = useUnit();
  // Typed in the chosen unit; sent to the model in mg/dL.
  const [glucose, setGlucose] = useState<string>(latest ? fmt(latest.value) : "");
  const [carbs, setCarbs] = useState<string>(params.get("carbs") ?? "");
  const [prediction, setPrediction] = useState<SacPrediction | null>(null);
  const [loading, setLoading] = useState(false);
  const [logging, setLogging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logged, setLogged] = useState<number | null>(null);

  // Pre-fill from the latest reading once it arrives, unless already typed.
  useEffect(() => {
    if (latest && glucose === "") setGlucose(fmt(latest.value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latest]);

  const g = fromUnit(Number(glucose));
  const c = carbs === "" ? 0 : Number(carbs);
  const valid = glucose !== "" && g >= 40 && g <= 400 && c >= 0 && c <= 400;

  const fetchPrediction = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setLogged(null);
      const result = await glucoseAPI.predictSacDose(g, c);
      setPrediction(result);
    } catch (err) {
      console.error("Error fetching insulin prediction:", err);
      setError("Couldn't get a dose suggestion. Check that the server is running.");
      setPrediction(null);
    } finally {
      setLoading(false);
    }
  }, [g, c]);

  // Recalculate shortly after the inputs settle.
  useEffect(() => {
    if (!valid) {
      setPrediction(null);
      return;
    }
    const t = setTimeout(fetchPrediction, 400);
    return () => clearTimeout(t);
  }, [valid, fetchPrediction]);

  const handleLogDose = async () => {
    if (!prediction) return;
    try {
      setLogging(true);
      setError(null);
      await insulinAPI.logDose({
        dose_amount: prediction.recommended_dose,
        dose_type: "bolus",
        current_glucose: g,
        carbs_intake: c,
        is_recommended: true,
        recorded_at: new Date().toISOString(),
      });
      setLogged(prediction.recommended_dose);
      window.dispatchEvent(new Event("glucotwin:insulin-logged"));
    } catch (err) {
      const detail = (err as AxiosError<{ detail?: unknown }>).response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Couldn't log the dose. Try again.");
    } finally {
      setLogging(false);
    }
  };

  return (
    <Panel
      title="Dose suggestion"
      description="A bolus suggestion for your current glucose and the carbs you're about to eat.">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Current glucose"
          type="number"
          inputMode="decimal"
          min={toUnit(40)}
          max={toUnit(400)}
          step="any"
          value={glucose}
          onChange={(e) => setGlucose(e.target.value)}
          suffix={unit}
          hint={
            latest
              ? `Your latest reading: ${fmt(latest.value)} ${unit} at ${formatTime(latest.at)}, ${timeAgo(latest.at)}`
              : "No reading logged yet"
          }
        />
        <TextField
          label="Carbs"
          type="number"
          inputMode="decimal"
          min={0}
          max={400}
          value={carbs}
          placeholder="0"
          onChange={(e) => setCarbs(e.target.value)}
          suffix="g"
          hint={params.get("carbs") ? "From your meal scan" : "Leave empty for a correction only"}
        />
      </div>

      <div className="mt-6 rounded-panel bg-paper p-5" aria-live="polite">
        {!valid ? (
          <p className="text-ink-2">
            Enter a glucose value between {fmt(40)} and {fmt(400)} {unit} to see a suggestion.
          </p>
        ) : loading && !prediction ? (
          <p className="text-ink-2">Calculating</p>
        ) : prediction ? (
          <div className={loading ? "opacity-60 transition-opacity" : ""}>
            <p className="text-sm text-ink-2">Suggested dose</p>
            <p className="mt-1 flex items-baseline gap-2">
              <motion.span
                key={prediction.recommended_dose}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="text-5xl font-semibold tracking-[-0.03em] tabular text-forest">
                {prediction.recommended_dose.toFixed(1)}
              </motion.span>
              <span className="text-lg text-ink-2">units</span>
            </p>
            {prediction.blocked && (
              <Notice tone="warning" icon={<AlertTriangle size={16} />} className="mt-4">
                Insulin is blocked because glucose is low. Treat the low first,
                then check again.
              </Notice>
            )}
            <RangeBand value={g} size="sm" className="mt-5 max-w-md" />
          </div>
        ) : null}
      </div>

      <p className="mt-4 flex items-start gap-2 text-sm text-ink-2">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
        This suggestion comes from an experimental model. Check it against the
        plan from your care team before you inject.
      </p>

      {error && (
        <Notice tone="error" className="mt-4">
          {error}
        </Notice>
      )}

      <AnimatePresence>
        {logged !== null && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4">
            <Notice tone="success" icon={<Check size={16} />}>
              Dose logged: {logged.toFixed(1)} units, bolus.
            </Notice>
          </motion.div>
        )}
      </AnimatePresence>

      {isPatient && (
        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            onClick={handleLogDose}
            busy={logging}
            disabled={!prediction || loading || prediction.blocked}>
            Log this dose
          </Button>
        </div>
      )}
    </Panel>
  );
}

/* ---------------- Insulin history ---------------- */

interface InsulinDailySummaryRecord {
  date: string;
  total_dose: number;
  count: number;
  dose_types: Record<string, number>;
}

const DOSE_TYPE_LABEL: Record<string, string> = {
  bolus: "Bolus",
  correction: "Correction",
  basal: "Basal",
};

function InsulinHistory() {
  const { user } = useAuth();
  const { currentPatient } = useCurrentPatient();
  const [history, setHistory] = useState<InsulinDailySummaryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      if (user?.role === "doctor") {
        if (!currentPatient) {
          setHistory([]);
          return;
        }
        setHistory(await insulinAPI.getPatientDailySummary(currentPatient.id, 7));
      } else {
        setHistory(await insulinAPI.getDailySummary(7));
      }
    } catch (err) {
      console.error("Error fetching insulin history:", err);
      setError("Couldn't load insulin history.");
    } finally {
      setLoading(false);
    }
  }, [user?.role, currentPatient]);

  useEffect(() => {
    fetchHistory();
    window.addEventListener("glucotwin:insulin-logged", fetchHistory);
    return () => window.removeEventListener("glucotwin:insulin-logged", fetchHistory);
  }, [fetchHistory]);

  const days = history.filter((d) => d.count > 0);
  const max = Math.max(1, ...days.map((d) => d.total_dose));

  let body;
  if (user?.role === "doctor" && !currentPatient) {
    body = <EmptyState title="Choose a patient">Use the patient menu at the top.</EmptyState>;
  } else if (loading) {
    body = <LoadingBlock />;
  } else if (error) {
    body = <Notice tone="error">{error}</Notice>;
  } else if (days.length === 0) {
    body = (
      <EmptyState title="No insulin logged this week">
        Doses you log from the suggestion above appear here.
      </EmptyState>
    );
  } else {
    body = (
      <ul className="divide-y divide-line">
        {days.map((day) => {
          const date = new Date(day.date + "T00:00:00");
          return (
            <li key={day.date} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-4 py-3">
              <span className="text-sm">
                <span className="block font-medium text-ink">
                  {date.toLocaleDateString([], { weekday: "short" })}
                </span>
                <span className="text-ink-3">
                  {date.toLocaleDateString([], { day: "numeric", month: "short" })}
                </span>
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-line" aria-hidden>
                <span
                  className="block h-full rounded-full bg-ink"
                  style={{ width: `${(day.total_dose / max) * 100}%` }}
                />
              </span>
              <span className="text-right text-sm">
                <span className="block font-semibold tabular text-ink">
                  {day.total_dose.toFixed(1)} u
                </span>
                <span className="text-ink-3">
                  {Object.keys(day.dose_types)
                    .map((t) => DOSE_TYPE_LABEL[t] ?? t)
                    .join(", ")}
                  , {day.count} {day.count === 1 ? "dose" : "doses"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Panel title="Insulin this week" description="Total units per day.">
      {body}
    </Panel>
  );
}

/* ---------------- Time in range ---------------- */

function TimeInRangePanel() {
  const { readings, subjectId, status } = useGlucoseData();
  const [mountedAt] = useState(Date.now);
  const week = useMemo(() => {
    const from = mountedAt - 7 * 864e5;
    return readings.filter((r) => r.at.getTime() >= from).map((r) => r.value);
  }, [readings, mountedAt]);
  const tir = timeInRange(week);

  let body;
  if (subjectId === null) {
    body = <EmptyState title="Choose a patient">Use the patient menu at the top.</EmptyState>;
  } else if (status === "loading") {
    body = <LoadingBlock />;
  } else if (!tir) {
    body = (
      <EmptyState title="No readings in the last 7 days">
        Time in range is calculated from logged readings.
      </EmptyState>
    );
  } else {
    const rows = [
      { key: "low", label: "Below 70", value: tir.low, fill: "bg-low" },
      { key: "in", label: "70 to 180", value: tir.in, fill: "bg-range" },
      { key: "high", label: "Above 180", value: tir.high, fill: "bg-high" },
    ];
    body = (
      <>
        <p className="flex items-baseline gap-2">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="text-5xl font-semibold tracking-[-0.03em] tabular text-forest">
            {tir.in}%
          </motion.span>
          <span className="text-ink-2">of readings in range</span>
        </p>
        <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-line" aria-hidden>
          {rows.map((r) =>
            r.value > 0 ? (
              <motion.span
                key={r.key}
                className={r.fill}
                initial={{ width: 0 }}
                animate={{ width: `${r.value}%` }}
                transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
              />
            ) : null,
          )}
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
          {rows.map((r) => (
            <div key={r.key}>
              <dt className="flex items-center gap-1.5 text-ink-2">
                <span className={`size-2 rounded-full ${r.fill}`} aria-hidden />
                {r.label}
              </dt>
              <dd className="mt-0.5 font-semibold tabular text-ink">{r.value}%</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-ink-3">
          From {tir.total} {tir.total === 1 ? "reading" : "readings"} in the last 7 days.
          {tir.total < 20 && " A few readings give only a rough picture."}
        </p>
      </>
    );
  }

  return (
    <Panel title="Time in range" description="Last 7 days. The usual goal is above 70%.">
      {body}
    </Panel>
  );
}

/* ---------------- Page ---------------- */

export function TwinInsightsPage() {
  return (
    <>
      <PageHeader
        title="Insulin"
        description="Dose suggestions, what you've logged, and how much time you've spent in range."
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <DoseCalculator />
        <div className="grid content-start gap-5">
          <TimeInRangePanel />
          <InsulinHistory />
        </div>
      </div>
    </>
  );
}
