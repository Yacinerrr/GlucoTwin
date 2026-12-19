import { useTranslation } from "react-i18next";
import i18n from "../../i18n";
import { DateLine } from "../../components/brand/DateLine";
import { useUnit } from "../../context/SettingsContext";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, LocateFixed, Pencil } from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
import { currentPosition, timesForCity, timesForPosition, type FastTimesResult } from "../../lib/prayerTimes";
import { WILAYAS } from "../../lib/wilayas";
import { motion } from "motion/react";
import { rise } from "../../lib/motion";
import { Crescent, FastArch, Lantern, Stars, StarMark, ZelligeBand } from "./ornaments";
import { useGlucoseData } from "../../context/GlucoseDataContext";
import {
  STATUS_FILL,
  statusLabel,
  STATUS_TEXT,
  classify,
  formatTime,
} from "../../lib/glucose";
import {
  Button,
  EmptyState,
  Notice,
  Panel,
  TextField,
} from "../../components/ui";

const STORAGE_KEY = "glucotwin.ramadan.times";
// Break-the-fast thresholds from the IDF-DAR Diabetes and Ramadan guidelines.
const BREAK_LOW = 70;
const BREAK_HIGH = 300;

interface FastTimes {
  suhur: string; // "HH:MM", when the fast begins
  iftar: string; // "HH:MM", when the fast ends
}

function loadTimes(): FastTimes | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const t = JSON.parse(raw);
    return typeof t?.suhur === "string" && typeof t?.iftar === "string" ? t : null;
  } catch {
    return null;
  }
}

function at(base: Date, hhmm: string, dayOffset = 0): Date {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(base);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(h, m, 0, 0);
  return d;
}

function duration(ms: number) {
  const total = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return i18n.t("ramadan.duration.m", { m });
  return m ? i18n.t("ramadan.duration.hm", { h, m }) : i18n.t("ramadan.duration.h", { h });
}

function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/* ---------------- Times form ---------------- */

function TimesForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: FastTimes | null;
  onSave: (t: FastTimes) => void;
  onCancel?: () => void;
}) {
  const [suhur, setSuhur] = useState(initial?.suhur ?? "");
  const [iftar, setIftar] = useState(initial?.iftar ?? "");
  const [error, setError] = useState<string | null>(null);
  const { city: savedCity, update } = useSettings();
  const [city, setCity] = useState(savedCity);
  const [lookup, setLookup] = useState<"idle" | "location" | "city">("idle");
  const [filled, setFilled] = useState<FastTimesResult | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const { t } = useTranslation();

  const fill = async (kind: "location" | "city") => {
    setLookup(kind);
    setLookupError(null);
    setFilled(null);
    try {
      let r: FastTimesResult;
      if (kind === "location") {
        const pos = await currentPosition();
        r = await timesForPosition(pos.coords.latitude, pos.coords.longitude);
      } else {
        r = await timesForCity(city);
        update({ city: city.trim() });
      }
      setSuhur(r.suhur);
      setIftar(r.iftar);
      setFilled(r);
      setError(null);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : t("ramadan.fill.failed"));
    } finally {
      setLookup("idle");
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!suhur || !iftar) {
      setError(t("ramadan.form.both"));
      return;
    }
    if (iftar <= suhur) {
      setError(t("ramadan.form.order"));
      return;
    }
    onSave({ suhur, iftar });
  };

  return (
    <form onSubmit={submit}>
      <div className="mb-6 rounded-[18px] border border-mint-2 bg-mint/60 p-4">
        <p className="font-medium text-forest">{t("ramadan.fill.title")}</p>
        <p className="mt-1 text-sm text-ink-2">
          {t("ramadan.fill.body")}
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <Button
            variant="secondary"
            busy={lookup === "location"}
            disabled={lookup !== "idle"}
            onClick={() => fill("location")}
            icon={<LocateFixed size={16} aria-hidden />}>
            {t("ramadan.fill.useLocation")}
          </Button>
          <div className="flex min-w-0 flex-1 items-end gap-2">
            <TextField
              label={t("ramadan.fill.city")}
              list="dz-wilayas"
              autoComplete="address-level2"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              containerClassName="min-w-0 flex-1"
            />
            <Button
              variant="secondary"
              busy={lookup === "city"}
              disabled={lookup !== "idle" || city.trim() === ""}
              onClick={() => fill("city")}>
              {t("ramadan.fill.find")}
            </Button>
          </div>
          <datalist id="dz-wilayas">
            {WILAYAS.map((w) => (
              <option key={w} value={w} />
            ))}
          </datalist>
        </div>
        <div aria-live="polite">
          {filled && (
            <p className="mt-3 text-sm text-range-strong">
              {t("ramadan.fill.filled", { place: filled.place, fajr: filled.suhur, maghrib: filled.iftar, imsak: filled.imsak })}
            </p>
          )}
          {lookupError && (
            <Notice tone="error" className="mt-3">
              {lookupError}
            </Notice>
          )}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t("ramadan.form.begins")}
          type="time"
          required
          value={suhur}
          onChange={(e) => setSuhur(e.target.value)}
          hint={t("ramadan.form.beginsHint")}
        />
        <TextField
          label={t("ramadan.form.ends")}
          type="time"
          required
          value={iftar}
          onChange={(e) => setIftar(e.target.value)}
          hint={t("ramadan.form.endsHint")}
        />
      </div>
      {error && (
        <Notice tone="error" className="mt-4">
          {error}
        </Notice>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button type="submit">{t("ramadan.form.save")}</Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            {t("shell.cancel")}
          </Button>
        )}
      </div>
      <p className="mt-3 text-sm text-ink-3">
        {t("ramadan.form.note")}
      </p>
    </form>
  );
}

/* ---------------- Hero: the night sky, the arch and the lanterns ---------------- */

function RamadanHero({ times, onEdit }: { times: FastTimes | null; onEdit: () => void }) {
  const now = useNow();
  const { t } = useTranslation();
  let progress = 0;
  let body;

  if (!times) {
    body = (
      <>
        <p className="mt-6 text-2xl font-semibold text-paper">{t("ramadan.setTitle")}</p>
        <p className="mt-2 max-w-md text-paper/75">
          {t("ramadan.setBody")}
        </p>
      </>
    );
  } else {
    const start = at(now, times.suhur);
    const end = at(now, times.iftar);
    const fasting = now >= start && now < end;
    const nextStart = now < start ? start : at(now, times.suhur, 1);
    progress = fasting
      ? (now.getTime() - start.getTime()) / (end.getTime() - start.getTime())
      : now >= end
        ? 1
        : 0;

    body = fasting ? (
      <>
        <p className="mt-6 font-medium text-[#f2c46b]">{t("ramadan.fastingNow")}</p>
        <p className="mt-1 text-[clamp(2.6rem,7vw,4rem)] font-semibold leading-none tracking-[-0.03em] text-paper tabular">
          {duration(end.getTime() - now.getTime())}
        </p>
        <p className="mt-2 text-paper/75">{t("ramadan.untilIftar", { time: times.iftar })}</p>
        <div
          className="mt-6 h-2.5 max-w-md overflow-hidden rounded-full bg-white/15"
          role="progressbar"
          aria-label={t("ramadan.fastCompleted")}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}>
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#e39a2d] to-[#f6e3b0] rtl:bg-gradient-to-l"
            initial={{ width: 0 }}
            animate={{ width: `${progress * 100}%` }}
            transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
          />
        </div>
        <div className="mt-2 flex max-w-md justify-between text-sm text-paper/60 tabular">
          <span>{t("ramadan.began", { time: times.suhur })}</span>
          <span>{t("ramadan.iftarAt", { time: times.iftar })}</span>
        </div>
      </>
    ) : (
      <>
        <p className="mt-6 font-medium text-[#f2c46b]">
          {now >= end ? t("ramadan.complete") : t("ramadan.notYet")}
        </p>
        <p className="mt-1 text-[clamp(2.2rem,6vw,3.25rem)] font-semibold leading-none tracking-[-0.03em] text-paper tabular">
          {duration(nextStart.getTime() - now.getTime())}
        </p>
        <p className="mt-2 text-paper/75">{t("ramadan.untilNext", { time: times.suhur })}</p>
      </>
    );
  }

  return (
    <motion.section
      variants={rise}
      aria-labelledby="ramadan-title"
      className="relative isolate overflow-hidden rounded-[28px] bg-[radial-gradient(120%_90%_at_85%_0%,#164a5c_0%,#0b2530_55%,#081c24_100%)] text-paper shadow-float">
      <ZelligeBand height={24} className="block" />
      <Stars className="absolute inset-x-0 top-4 -z-10 h-2/3 w-full" />

      <div className="grid items-end gap-8 px-6 pb-8 pt-6 sm:px-9 md:grid-cols-[minmax(0,1fr)_auto] md:pb-10">
        <div className="relative">
          <div className="flex items-center gap-3">
            <Crescent className="size-9" />
            <p lang="ar" dir="rtl" className="text-lg text-[#f2c46b]">
              رمضان كريم
            </p>
          </div>
          <h1 id="ramadan-title" className="mt-4 text-[2.25rem] font-semibold leading-[1.05] tracking-[-0.03em] md:text-[2.75rem]">
            {t("ramadan.title")}
          </h1>
          <DateLine inverse className="mt-2 text-sm text-paper/70" />
          {body}
          {times && (
            <Button
              variant="secondary"
              onClick={onEdit}
              icon={<Pencil size={15} aria-hidden />}
              className="mt-7 border-white/25 bg-white/5 text-paper hover:bg-white/15">
              {t("ramadan.editTimes")}
            </Button>
          )}
        </div>

        {/* The arch, with lanterns hanging in front of it */}
        <div className="relative mx-auto w-[150px] sm:w-[200px] md:mx-0 md:w-[250px]">
          <FastArch progress={progress} className="w-full drop-shadow-[0_20px_40px_rgb(0_0_0/0.35)]" />
          {times && (
            <p className="absolute inset-x-0 bottom-4 text-center text-xs font-medium text-[#08202a] sm:bottom-6 sm:text-sm">
              <span className="rounded-full bg-[#fbe7b2]/90 px-2.5 py-1 tabular">
                {t("ramadan.percentOfFast", { p: Math.round(progress * 100) })}
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Lanterns hang from the top edge, beside the arch */}
      <Lantern className="pointer-events-none absolute top-3 end-[1.5%] hidden w-16 sm:block" chain={40} delay={0.4} />
      <Lantern className="pointer-events-none absolute top-3 end-[29%] hidden w-14 md:block" chain={18} delay={1.3} swing={4} />
      <Lantern className="pointer-events-none absolute top-3 start-[47%] hidden w-11 lg:block" chain={70} delay={2.1} swing={2.5} />
      <Lantern className="pointer-events-none absolute top-3 end-3 w-12 sm:hidden" chain={20} delay={0.6} />
    </motion.section>
  );
}

/* ---------------- Readings during the fast ---------------- */

function FastReadings({ times }: { times: FastTimes }) {
  const { readings, subjectId, canLog, openLog } = useGlucoseData();
  const { fmt, unit } = useUnit();
  const { t } = useTranslation();
  const now = useNow();
  const start = at(now, times.suhur);
  const end = at(now, times.iftar);

  const during = useMemo(
    () =>
      readings.filter(
        (r) => r.at >= start && r.at <= (now < end ? now : end),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [readings, times, now.toDateString(), now < end],
  );

  const lows = during.filter((r) => r.value < BREAK_LOW).length;
  const highs = during.filter((r) => r.value > BREAK_HIGH).length;

  return (
    <Panel
      title={t("ramadan.readings.title")}
      description={t("ramadan.readings.range", { from: times.suhur, to: now < end ? t("ramadan.readings.now") : times.iftar })}>
      {subjectId === null ? (
        <EmptyState title={t("ramadan.readings.choosePatient")}>{t("ramadan.readings.choosePatientBody")}</EmptyState>
      ) : now < start ? (
        <EmptyState title={t("ramadan.readings.notStarted")}>
          {t("ramadan.readings.notStartedBody", { time: times.suhur })}
        </EmptyState>
      ) : during.length === 0 ? (
        <EmptyState
          title={t("ramadan.readings.none")}
          action={canLog ? <Button onClick={openLog}>{t("ramadan.readings.logReading")}</Button> : undefined}>
          {t("ramadan.readings.noneBody")}
        </EmptyState>
      ) : (
        <>
          {(lows > 0 || highs > 0) && (
            <Notice tone="error" icon={<AlertTriangle size={16} />} className="mb-4">
              {lows > 0 && `${t("ramadan.readings.lows", { count: lows, value: fmt(BREAK_LOW), unit })} `}
              {highs > 0 && `${t("ramadan.readings.highs", { count: highs, value: fmt(BREAK_HIGH), unit })} `}
              {t("ramadan.readings.advise")}
            </Notice>
          )}
          <ul className="divide-y divide-line">
            {[...during].reverse().map((r) => {
              const s = classify(r.value);
              return (
                <li key={r.id} className="flex items-center justify-between gap-4 py-3">
                  <span className="text-ink-2 tabular">{formatTime(r.at)}</span>
                  <span className="flex items-center gap-2">
                    <span className={`size-2.5 rounded-full ${STATUS_FILL[s]}`} aria-hidden />
                    <span className={`font-semibold tabular ${STATUS_TEXT[s]}`}>
                      {fmt(r.value)}
                    </span>
                    <span className="text-sm text-ink-2">{unit}</span>
                    <span className="sr-only">{statusLabel(s)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Panel>
  );
}

/* ---------------- General guidance ---------------- */

function Guidance() {
  const { fmt, unit } = useUnit();
  const { t } = useTranslation();
  return (
    <Panel
      className="overflow-hidden pt-0 md:pt-0"
      title={
        <>
          <ZelligeBand height={14} className="-mx-5 mb-5 block w-[calc(100%+2.5rem)] md:-mx-6 md:w-[calc(100%+3rem)]" />
          {t("ramadan.guide.title")}
        </>
      }
      description={t("ramadan.guide.desc")}>
      <ul className="space-y-3 text-[15px] text-ink">
        <li className="flex gap-3">
          <StarMark className="mt-0.5 size-4 shrink-0" />
          {t("ramadan.guide.break", { low: fmt(BREAK_LOW), high: fmt(BREAK_HIGH), unit })}
        </li>
        <li className="flex gap-3">
          <StarMark className="mt-0.5 size-4 shrink-0" />
          {t("ramadan.guide.check")}
        </li>
        <li className="flex gap-3">
          <StarMark className="mt-0.5 size-4 shrink-0" />
          {t("ramadan.guide.doctor")}
        </li>
        <li className="flex gap-3">
          <StarMark className="mt-0.5 size-4 shrink-0" />
          {t("ramadan.guide.eat")}
        </li>
      </ul>
    </Panel>
  );
}

/* ---------------- Page ---------------- */

export function RamadanPage() {
  const [times, setTimes] = useState<FastTimes | null>(loadTimes);
  const [editing, setEditing] = useState(false);
  const { t } = useTranslation();

  const save = (t: FastTimes) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
    setTimes(t);
    setEditing(false);
  };

  return (
    <>
      <RamadanHero times={times} onEdit={() => setEditing(true)} />
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-5">
          {(!times || editing) && (
            <Panel
              title={times ? t("ramadan.form.editTitle") : t("ramadan.form.setTitle")}
              description={t("ramadan.form.desc")}>
              <TimesForm
                initial={times}
                onSave={save}
                onCancel={times ? () => setEditing(false) : undefined}
              />
            </Panel>
          )}
          {times && <FastReadings times={times} />}
        </div>
        <Guidance />
      </div>
    </>
  );
}
