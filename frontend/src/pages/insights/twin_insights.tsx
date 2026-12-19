import { useTranslation } from "react-i18next";
import i18n, { currentLocale } from "../../i18n";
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
import { formatTime, shortDate, timeAgo, timeInRange } from "../../lib/glucose";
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

  const { unit, fmt, input, fromUnit, toUnit } = useUnit();
  const { t } = useTranslation();
  // Typed in the chosen unit; sent to the model in mg/dL.
  const [glucose, setGlucose] = useState<string>(latest ? input(latest.value) : "");
  const [carbs, setCarbs] = useState<string>(params.get("carbs") ?? "");
  const [prediction, setPrediction] = useState<SacPrediction | null>(null);
  const [loading, setLoading] = useState(false);
  const [logging, setLogging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logged, setLogged] = useState<number | null>(null);

  // Pre-fill from the latest reading once it arrives, unless already typed.
  useEffect(() => {
    if (latest && glucose === "") setGlucose(input(latest.value));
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
      setError(i18n.t("insulin.dose.error"));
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
    const timer = setTimeout(fetchPrediction, 400);
    return () => clearTimeout(timer);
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
      setError(typeof detail === "string" ? detail : t("insulin.dose.logError"));
    } finally {
      setLogging(false);
    }
  };

  return (
    <Panel
      title={t("insulin.dose.title")}
      description={t("insulin.dose.desc")}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t("insulin.dose.glucose")}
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
              ? t("insulin.dose.latest", { value: fmt(latest.value), unit, time: formatTime(latest.at), ago: timeAgo(latest.at) })
              : t("insulin.dose.noLatest")
          }
        />
        <TextField
          label={t("insulin.dose.carbs")}
          type="number"
          inputMode="decimal"
          min={0}
          max={400}
          value={carbs}
          placeholder="0"
          onChange={(e) => setCarbs(e.target.value)}
          suffix="g"
          hint={params.get("carbs") ? t("insulin.dose.fromScan") : t("insulin.dose.correctionOnly")}
        />
      </div>

      <div className="mt-6 rounded-panel bg-paper p-5" aria-live="polite">
        {!valid ? (
          <p className="text-ink-2">
            {t("insulin.dose.enterGlucose", { min: fmt(40), max: fmt(400), unit })}
          </p>
        ) : loading && !prediction ? (
          <p className="text-ink-2">{t("insulin.dose.calculating")}</p>
        ) : prediction ? (
          <div className={loading ? "opacity-60 transition-opacity" : ""}>
            <p className="text-sm text-ink-2">{t("insulin.dose.suggested")}</p>
            <p className="mt-1 flex items-baseline gap-2">
              <motion.span
                key={prediction.recommended_dose}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="text-5xl font-semibold tracking-[-0.03em] tabular text-forest">
                {prediction.recommended_dose.toFixed(1)}
              </motion.span>
              <span className="text-lg text-ink-2">{t("insulin.dose.units")}</span>
            </p>
            {prediction.blocked && (
              <Notice tone="warning" icon={<AlertTriangle size={16} />} className="mt-4">
                {t("insulin.dose.blocked")}
              </Notice>
            )}
            <RangeBand value={g} size="sm" className="mt-5 max-w-md" />
          </div>
        ) : null}
      </div>

      <p className="mt-4 flex items-start gap-2 text-sm text-ink-2">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
        {t("insulin.dose.experimental")}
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
              {t("insulin.dose.logged", { dose: logged.toFixed(1) })}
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
            {t("insulin.dose.log")}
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

function InsulinHistory() {
  const { user } = useAuth();
  const { currentPatient } = useCurrentPatient();
  const { t } = useTranslation();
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
      setError(i18n.t("insulin.history.error"));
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
    body = <EmptyState title={t("insulin.choosePatient")}>{t("insulin.choosePatientBody")}</EmptyState>;
  } else if (loading) {
    body = <LoadingBlock />;
  } else if (error) {
    body = <Notice tone="error">{error}</Notice>;
  } else if (days.length === 0) {
    body = (
      <EmptyState title={t("insulin.history.empty")}>
        {t("insulin.history.emptyBody")}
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
                  {date.toLocaleDateString(currentLocale(), { weekday: "short" })}
                </span>
                <span className="text-ink-3">
                  {shortDate(date)}
                </span>
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-line" aria-hidden>
                <span
                  className="block h-full rounded-full bg-ink"
                  style={{ width: `${(day.total_dose / max) * 100}%` }}
                />
              </span>
              <span className="text-end text-sm">
                <span className="block font-semibold tabular text-ink">
                  {t("insulin.history.unitShort", { dose: day.total_dose.toFixed(1) })}
                </span>
                <span className="text-ink-3">
                  {[
                    ...Object.keys(day.dose_types).map((k) =>
                      t(`insulin.history.types.${k}`, { defaultValue: k }),
                    ),
                    t("insulin.history.doses", { count: day.count }),
                  ].join(t("listSep"))}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Panel title={t("insulin.history.title")} description={t("insulin.history.desc")}>
      {body}
    </Panel>
  );
}

/* ---------------- Time in range ---------------- */

function TimeInRangePanel() {
  const { readings, subjectId, status } = useGlucoseData();
  const { fmt } = useUnit();
  const { t } = useTranslation();
  const [mountedAt] = useState(Date.now);
  const week = useMemo(() => {
    const from = mountedAt - 7 * 864e5;
    return readings.filter((r) => r.at.getTime() >= from).map((r) => r.value);
  }, [readings, mountedAt]);
  const tir = timeInRange(week);

  let body;
  if (subjectId === null) {
    body = <EmptyState title={t("insulin.choosePatient")}>{t("insulin.choosePatientBody")}</EmptyState>;
  } else if (status === "loading") {
    body = <LoadingBlock />;
  } else if (!tir) {
    body = (
      <EmptyState title={t("insulin.tir.empty")}>
        {t("insulin.tir.emptyBody")}
      </EmptyState>
    );
  } else {
    const rows = [
      { key: "low", label: t("insulin.tir.below", { v: fmt(70) }), value: tir.low, fill: "bg-low" },
      { key: "in", label: t("insulin.tir.between", { low: fmt(70), high: fmt(180) }), value: tir.in, fill: "bg-range" },
      { key: "high", label: t("insulin.tir.above", { v: fmt(180) }), value: tir.high, fill: "bg-high" },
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
          <span className="text-ink-2">{t("insulin.tir.ofReadings")}</span>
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
          {t("insulin.tir.from", { count: tir.total })}
          {tir.total < 20 && ` ${t("insulin.tir.rough")}`}
        </p>
      </>
    );
  }

  return (
    <Panel title={t("insulin.tir.title")} description={t("insulin.tir.desc")}>
      {body}
    </Panel>
  );
}

/* ---------------- Page ---------------- */

export function TwinInsightsPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t("insulin.title")} description={t("insulin.desc")} />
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
