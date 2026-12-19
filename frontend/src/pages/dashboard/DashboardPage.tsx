import { useTranslation } from "react-i18next";
import i18n, { currentLocale } from "../../i18n";
import { DateLine } from "../../components/brand/DateLine";
import { useUnit } from "../../context/SettingsContext";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Camera,
  ChevronLeft,
  Plus,
  Syringe,
} from "lucide-react";
import { useAuth } from "../../context/Authcontext";
import {
  useCurrentPatient,
  type PatientInfo,
} from "../../context/CurrentPatientContext";
import { useGlucoseData, type Reading } from "../../context/GlucoseDataContext";
import {
  glucoseAPI,
  insulinAPI,
  type GlucoseForecastResponse,
} from "../../services/api";
import {
  statusLabel,
  STATUS_SOFT,
  STATUS_TEXT,
  classify,
  firstName,
  formatTime,
  greeting,
  parseServerDate,
  timeAgo,
  trendOf,
  type Trend,
} from "../../lib/glucose";
import {
  FORECAST_INPUT,
  buildForecastRequest,
  forecastPoints,
  type ForecastPoint,
} from "../../lib/forecast";
import { RangeBand } from "../../components/glucose/RangeBand";
import { GlucoseChart } from "../../components/glucose/GlucoseChart";
import {
  Button,
  EmptyState,
  LoadingBlock,
  Notice,
  PageHeader,
  Panel,
  Skeleton,
} from "../../components/ui";

const TREND_ICON: Record<Trend, typeof ArrowRight> = {
  rising: ArrowUpRight,
  falling: ArrowDownRight,
  steady: ArrowRight,
};

/* ---------------- Current reading ---------------- */

function ReadingHero() {
  const { latest, readings, status, error, canLog, openLog } = useGlucoseData();
  const { fmt, unit } = useUnit();
  const { t } = useTranslation();

  if (status === "loading" && !latest) {
    return (
      <Panel>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-4 h-20 w-56" />
        <Skeleton className="mt-6 h-3 w-full" />
      </Panel>
    );
  }

  if (status === "error") {
    return (
      <Panel>
        <Notice tone="error">{error}</Notice>
      </Panel>
    );
  }

  if (!latest) {
    return (
      <Panel>
        <p className="text-sm font-medium text-ink-2">{t("dashboard.currentReading")}</p>
        <p className="mt-3 text-2xl font-semibold text-ink">{t("dashboard.noReadings")}</p>
        <p className="mt-2 max-w-lg text-ink-2">
          {canLog
            ? t("dashboard.emptyPatient")
            : t("dashboard.emptyDoctor")}
        </p>
        <RangeBand value={null} className="mt-6" />
        {canLog && (
          <Button onClick={openLog} icon={<Plus size={16} />} className="mt-6">
            {t("dashboard.logFirst")}
          </Button>
        )}
      </Panel>
    );
  }

  const s = classify(latest.value);
  const trend = trendOf(readings);
  const TrendIcon = trend ? TREND_ICON[trend] : null;

  return (
    <Panel className="relative isolate overflow-hidden bg-gradient-to-br from-surface via-surface to-mint">
      {/* Slow rings behind the number, the same motif as the home page */}
      <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 -z-10 hidden size-[420px] sm:block">
        <motion.div
          className="absolute inset-0 rounded-full border border-mint-2"
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="absolute inset-16 rounded-full border border-mint-2" />
        <div className="absolute inset-32 rounded-full bg-mint/70" />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="text-sm font-medium text-ink-2">{t("dashboard.currentReading")}</p>
        <p className="text-sm text-ink-3">
          {formatTime(latest.at)}, {timeAgo(latest.at)}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-3">
        <motion.p
          key={latest.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-baseline gap-2">
          <span className="text-reading font-semibold tracking-[-0.04em] tabular text-forest">
            {fmt(latest.value)}
          </span>
          <span className="text-lg text-ink-2">{unit}</span>
        </motion.p>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex min-h-8 items-center rounded-full px-3 text-sm font-medium ${STATUS_SOFT[s]} ${STATUS_TEXT[s]}`}>
            {statusLabel(s)}
          </span>
          {trend && TrendIcon && (
            <span className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line px-3 text-sm text-ink-2">
              <TrendIcon size={15} aria-hidden className="rtl:-scale-x-100" />
              {t(`dashboard.trend.${trend}`)}
            </span>
          )}
        </div>
      </div>

      <RangeBand value={latest.value} animate className="mt-6" />
      <p className="mt-1 text-sm text-ink-3">{t("dashboard.targetRange", { low: fmt(70), high: fmt(180), unit })}</p>
    </Panel>
  );
}

/* ---------------- History and forecast ---------------- */

type ForecastState =
  | { kind: "insufficient"; have: number }
  | { kind: "loading" }
  | { kind: "ready"; res: GlucoseForecastResponse; points: ForecastPoint[] }
  | { kind: "error"; message: string };

function useForecast(readings: Reading[], subjectId: number | null, isPatient: boolean) {
  const [state, setState] = useState<ForecastState>({ kind: "insufficient", have: 0 });
  const enough = readings.length >= FORECAST_INPUT;
  const latestId = readings.length ? readings[readings.length - 1].id : null;

  useEffect(() => {
    if (!enough || subjectId === null) {
      setState({ kind: "insufficient", have: readings.length });
      return;
    }
    let cancelled = false;
    (async () => {
      setState({ kind: "loading" });
      try {
        const first = readings[readings.length - FORECAST_INPUT].at;
        const days = Math.min(
          90,
          Math.max(1, Math.ceil((Date.now() - first.getTime()) / 864e5) + 1),
        );
        const doses = isPatient
          ? await insulinAPI.getHistory(days)
          : await insulinAPI.getPatientHistory(subjectId, days);
        const req = buildForecastRequest(readings, doses);
        if (!req) return;
        const res = await glucoseAPI.predictGlucose(req);
        if (!cancelled) {
          setState({
            kind: "ready",
            res,
            points: forecastPoints(readings[readings.length - 1].at, res),
          });
        }
      } catch (err) {
        console.error("Forecast failed:", err);
        if (!cancelled) {
          setState({
            kind: "error",
            message: i18n.t("dashboard.forecastError"),
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // Re-run only when a new reading arrives or the patient changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enough, latestId, subjectId, isPatient]);

  return state;
}

function hoursLabel(h: number) {
  const minutes = Math.round(h * 60);
  if (minutes < 60) return i18n.t("dashboard.duration.m", { m: minutes });
  const hh = Math.floor(minutes / 60);
  const mm = minutes % 60;
  return mm
    ? i18n.t("dashboard.duration.hm", { h: hh, m: mm })
    : i18n.t("dashboard.duration.h", { h: hh });
}

function TrendPanel() {
  const { readings, latest, status, subjectId, canLog } = useGlucoseData();
  const { fmt } = useUnit();
  const { t } = useTranslation();
  const forecast = useForecast(readings, subjectId, canLog);
  const [mountedAt] = useState(Date.now);

  // Show the 24 hours up to the latest reading.
  const recent = useMemo(() => {
    if (!latest) return [];
    const from = latest.at.getTime() - 24 * 3.6e6;
    return readings.filter((r) => r.at.getTime() >= from);
  }, [readings, latest]);

  if (status !== "ready" || !latest) return null;

  const points = forecast.kind === "ready" ? forecast.points : [];
  const stale = mountedAt - latest.at.getTime() > 24 * 3.6e6;

  return (
    <Panel
      title={t("dashboard.chartTitle")}
      description={
        stale
          ? t("dashboard.chartStale", { date: latest.at.toLocaleDateString(currentLocale()) })
          : t("dashboard.chartDesc")
      }>
      {recent.length < 2 ? (
        <EmptyState title={t("dashboard.oneReadingTitle")}>
          {t("dashboard.oneReadingBody")}
        </EmptyState>
      ) : (
        <GlucoseChart readings={recent} forecast={points} />
      )}

      <div className="mt-5 border-t border-line pt-4">
        {forecast.kind === "insufficient" && (
          <div>
            <p className="font-medium text-ink">
              {t("dashboard.forecastStarts", { n: FORECAST_INPUT })}
            </p>
            <p className="mt-1 text-sm text-ink-2">
              {t("dashboard.forecastHave", { count: forecast.have })}{" "}
              {t("dashboard.forecastHow", { n: FORECAST_INPUT })}
            </p>
            <div
              className="mt-3 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-line"
              role="progressbar"
              aria-label={t("dashboard.forecastProgress")}
              aria-valuemin={0}
              aria-valuemax={FORECAST_INPUT}
              aria-valuenow={forecast.have}>
              <div
                className="h-full rounded-full bg-range"
                style={{ width: `${(forecast.have / FORECAST_INPUT) * 100}%` }}
              />
            </div>
          </div>
        )}
        {forecast.kind === "loading" && (
          <p className="text-sm text-ink-2" role="status">
            {t("dashboard.forecastLoading")}
          </p>
        )}
        {forecast.kind === "error" && <Notice tone="warning">{forecast.message}</Notice>}
        {forecast.kind === "ready" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-ink-2">{t("dashboard.highest")}</p>
              <p className="mt-0.5 text-xl font-semibold tabular">
                {fmt(forecast.res.peak_glucose)}{" "}
                <span className="text-sm font-normal text-ink-2">
                  {t("dashboard.inTime", { time: hoursLabel(forecast.res.peak_time_hours) })}
                </span>
              </p>
            </div>
            <div>
              <p className="text-sm text-ink-2">{t("dashboard.lowest")}</p>
              <p className="mt-0.5 text-xl font-semibold tabular">
                {fmt(forecast.res.nadir_glucose)}{" "}
                <span className="text-sm font-normal text-ink-2">
                  {t("dashboard.inTime", { time: hoursLabel(forecast.res.nadir_time_hours) })}
                </span>
              </p>
            </div>
            <div>
              <p className="text-sm text-ink-2">{t("dashboard.assessment")}</p>
              <p className="mt-0.5 text-xl font-semibold">
                {t(`dashboard.risk.${forecast.res.risk_level}`, { defaultValue: forecast.res.risk_level })}
              </p>
            </div>
            <p className="text-sm text-ink-3 sm:col-span-3">
              {t("dashboard.forecastNote", { n: FORECAST_INPUT })}
            </p>
          </div>
        )}
      </div>
    </Panel>
  );
}

/* ---------------- Next steps ---------------- */

function NextSteps() {
  const { canLog, openLog } = useGlucoseData();
  const { t } = useTranslation();
  if (!canLog) return null;
  const linkClass =
    "group flex min-h-16 items-center gap-3 rounded-panel border border-line bg-surface px-4 transition-colors hover:border-ink-3";
  return (
    <nav aria-label={t("dashboard.next.label")} className="grid gap-3 sm:grid-cols-3">
      <Link to="/food" className={linkClass}>
        <Camera size={20} className="text-range" aria-hidden />
        <span className="flex-1">
          <span className="block font-medium text-ink">{t("dashboard.next.scan")}</span>
          <span className="block text-sm text-ink-2">{t("dashboard.next.scanHint")}</span>
        </span>
      </Link>
      <Link to="/insights" className={linkClass}>
        <Syringe size={20} className="text-range" aria-hidden />
        <span className="flex-1">
          <span className="block font-medium text-ink">{t("dashboard.next.dose")}</span>
          <span className="block text-sm text-ink-2">{t("dashboard.next.doseHint")}</span>
        </span>
      </Link>
      <button type="button" onClick={openLog} className={`${linkClass} text-start`}>
        <Plus size={20} className="text-range" aria-hidden />
        <span className="flex-1">
          <span className="block font-medium text-ink">{t("dashboard.next.log")}</span>
          <span className="block text-sm text-ink-2">{t("dashboard.next.logHint")}</span>
        </span>
      </button>
    </nav>
  );
}

/* ---------------- Doctor: patient roster ---------------- */

interface RosterRow {
  patient: PatientInfo;
  latest: { value: number; at: Date } | null;
}

function PatientRoster({ onOpen }: { onOpen: () => void }) {
  const { patients, isLoadingPatients, setCurrentPatient } = useCurrentPatient();
  const { fmt, unit } = useUnit();
  const { t } = useTranslation();
  const [rows, setRows] = useState<RosterRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const results = await Promise.allSettled(
        patients.map((p) => glucoseAPI.getPatientLatestGlucose(p.id)),
      );
      if (cancelled) return;
      setRows(
        patients.map((patient, i) => {
          const r = results[i];
          return {
            patient,
            latest:
              r.status === "fulfilled"
                ? { value: r.value.glucose_value, at: parseServerDate(r.value.recorded_at) }
                : null,
          };
        }),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [patients]);

  if (isLoadingPatients || (patients.length > 0 && !rows)) {
    return <LoadingBlock label={t("shell.loadingPatients")} />;
  }

  if (patients.length === 0) {
    return (
      <EmptyState title={t("dashboard.roster.emptyTitle")}>
        {t("dashboard.roster.emptyBody")}
      </EmptyState>
    );
  }

  // Out-of-range patients first, then the rest by most recent reading.
  const sorted = [...(rows ?? [])].sort((a, b) => {
    const rank = (r: RosterRow) =>
      r.latest ? (classify(r.latest.value) === "in" ? 1 : 0) : 2;
    return rank(a) - rank(b);
  });

  return (
    <Panel title={t("dashboard.roster.title")} description={t("dashboard.roster.desc")}>
      <ul className="-mx-2 divide-y divide-line">
        {sorted.map(({ patient, latest }) => {
          const s = latest ? classify(latest.value) : null;
          return (
            <li key={patient.id}>
              <button
                type="button"
                onClick={() => {
                  setCurrentPatient(patient);
                  onOpen();
                }}
                className="grid w-full grid-cols-1 items-center gap-x-6 gap-y-2 rounded-control px-2 py-4 text-start transition-colors hover:bg-paper sm:grid-cols-[minmax(10rem,1fr)_7rem_minmax(8rem,1.4fr)]">
                <span>
                  <span className="block font-medium text-ink">{patient.full_name}</span>
                  <span className="block text-sm text-ink-2">
                    {[
                      patient.diabetes_type
                        ? t("dashboard.roster.type", { n: patient.diabetes_type.replace("type", "") })
                        : null,
                      patient.age ? t("dashboard.roster.years", { count: patient.age }) : null,
                    ]
                      .filter(Boolean)
                      .join(t("listSep")) || t("dashboard.roster.noDetails")}
                  </span>
                </span>
                {latest && s ? (
                  <span>
                    <span className={`text-lg font-semibold tabular ${STATUS_TEXT[s]}`}>
                      {fmt(latest.value)}
                    </span>{" "}
                    <span className="text-sm text-ink-2">{unit}</span>
                    <span className="block text-sm text-ink-3">{timeAgo(latest.at)}</span>
                  </span>
                ) : (
                  <span className="text-sm text-ink-3">{t("dashboard.roster.noReadings")}</span>
                )}
                <RangeBand value={latest?.value ?? null} size="sm" showScale={false} />
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/* ---------------- Page ---------------- */

export function DashboardPage() {
  const { user } = useAuth();
  const { currentPatient } = useCurrentPatient();
  const isDoctor = user?.role === "doctor";
  const { t } = useTranslation();
  // Doctors start on the roster. The patient context auto-selects the first
  // patient, so the page keeps its own roster/patient view instead of relying
  // on an empty selection. Picking a patient in the top bar opens their view.
  const [showRoster, setShowRoster] = useState(true);
  const lastPatientId = useRef<number | undefined>(currentPatient?.id);
  useEffect(() => {
    const id = currentPatient?.id;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follow the top-bar patient picker
    if (lastPatientId.current !== undefined && id !== undefined && id !== lastPatientId.current) setShowRoster(false);
    lastPatientId.current = id;
  }, [currentPatient?.id]);

  if (isDoctor && (showRoster || !currentPatient)) {
    return (
      <>
        <PageHeader
          title={`${greeting()}${t("listSep")}${firstName(user?.full_name)}`}
          description={t("dashboard.roster.intro")}
        />
        <PatientRoster onOpen={() => setShowRoster(false)} />
      </>
    );
  }

  return (
    <>
      {isDoctor ? (
        <div className="mb-6">
          <button
            type="button"
            onClick={() => setShowRoster(true)}
            className="-ms-2 inline-flex min-h-11 items-center gap-1 rounded-control px-2 text-sm text-ink-2 hover:bg-line hover:text-ink">
            <ChevronLeft size={16} aria-hidden className="rtl:rotate-180" /> {t("dashboard.roster.allPatients")}
          </button>
          <h1 className="mt-1 text-[1.75rem] font-semibold tracking-[-0.01em] md:text-[2rem]">
            {currentPatient?.full_name}
          </h1>
        </div>
      ) : (
        <PageHeader
          title={`${greeting()}${t("listSep")}${firstName(user?.full_name)}`}
          description={<DateLine />}
        />
      )}
      <div className="grid gap-5">
        <ReadingHero />
        <TrendPanel />
        <NextSteps />
      </div>
    </>
  );
}
