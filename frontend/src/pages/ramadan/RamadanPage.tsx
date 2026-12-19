import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, Pencil } from "lucide-react";
import { useGlucoseData } from "../../context/GlucoseDataContext";
import {
  STATUS_FILL,
  STATUS_LABEL,
  STATUS_TEXT,
  classify,
  formatTime,
  formatValue,
} from "../../lib/glucose";
import {
  Button,
  EmptyState,
  Notice,
  PageHeader,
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
  if (h === 0) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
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

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!suhur || !iftar) {
      setError("Enter both times.");
      return;
    }
    if (iftar <= suhur) {
      setError("Iftar must be later in the day than the end of suhur.");
      return;
    }
    onSave({ suhur, iftar });
  };

  return (
    <form onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Fast begins (end of suhur)"
          type="time"
          required
          value={suhur}
          onChange={(e) => setSuhur(e.target.value)}
          hint="Imsak or Fajr time where you live"
        />
        <TextField
          label="Fast ends (iftar)"
          type="time"
          required
          value={iftar}
          onChange={(e) => setIftar(e.target.value)}
          hint="Maghrib time where you live"
        />
      </div>
      {error && (
        <Notice tone="error" className="mt-4">
          {error}
        </Notice>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button type="submit">Save times</Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
      <p className="mt-3 text-sm text-ink-3">
        Saved on this device only. Times shift by a minute or two each day, so
        update them every few days.
      </p>
    </form>
  );
}

/* ---------------- Fast status ---------------- */

function FastStatus({ times, onEdit }: { times: FastTimes; onEdit: () => void }) {
  const now = useNow();
  const start = at(now, times.suhur);
  const end = at(now, times.iftar);
  const fasting = now >= start && now < end;
  const progress = fasting ? (now.getTime() - start.getTime()) / (end.getTime() - start.getTime()) : 0;
  const nextStart = now < start ? start : at(now, times.suhur, 1);

  return (
    <Panel
      title={fasting ? "Fasting now" : "Not fasting now"}
      action={
        <Button variant="quiet" onClick={onEdit} icon={<Pencil size={15} aria-hidden />}>
          Edit times
        </Button>
      }>
      {fasting ? (
        <>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-5xl font-semibold tracking-[-0.02em] tabular">
              {duration(end.getTime() - now.getTime())}
            </span>
            <span className="text-ink-2">until iftar at {times.iftar}</span>
          </p>
          <div
            className="mt-5 h-3 overflow-hidden rounded-full bg-line"
            role="progressbar"
            aria-label="Fast completed"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}>
            <div className="h-full rounded-full bg-range" style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-sm text-ink-3 tabular">
            <span>Began {times.suhur}</span>
            <span>Iftar {times.iftar}</span>
          </div>
        </>
      ) : (
        <p className="text-ink-2">
          The next fast begins at <span className="font-medium text-ink">{times.suhur}</span>,
          in {duration(nextStart.getTime() - now.getTime())}. Today's fast ran
          from {times.suhur} to {times.iftar}.
        </p>
      )}
    </Panel>
  );
}

/* ---------------- Readings during the fast ---------------- */

function FastReadings({ times }: { times: FastTimes }) {
  const { readings, subjectId, canLog, openLog } = useGlucoseData();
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
      title="Readings during today's fast"
      description={`From ${times.suhur} to ${now < end ? "now" : times.iftar}.`}>
      {subjectId === null ? (
        <EmptyState title="Choose a patient">Use the patient menu at the top.</EmptyState>
      ) : now < start ? (
        <EmptyState title="Today's fast hasn't started">
          Readings logged after {times.suhur} will appear here.
        </EmptyState>
      ) : during.length === 0 ? (
        <EmptyState
          title="No readings during this fast"
          action={canLog ? <Button onClick={openLog}>Log a reading</Button> : undefined}>
          Checking during the fast is allowed and doesn't break it. It's the
          only way to catch a low in time.
        </EmptyState>
      ) : (
        <>
          {(lows > 0 || highs > 0) && (
            <Notice tone="error" icon={<AlertTriangle size={16} />} className="mb-4">
              {lows > 0 && `${lows} ${lows === 1 ? "reading was" : "readings were"} below ${BREAK_LOW} mg/dL. `}
              {highs > 0 && `${highs} ${highs === 1 ? "reading was" : "readings were"} above ${BREAK_HIGH} mg/dL. `}
              Guidelines advise breaking the fast at these levels.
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
                      {formatValue(r.value)}
                    </span>
                    <span className="text-sm text-ink-2">mg/dL</span>
                    <span className="sr-only">{STATUS_LABEL[s]}</span>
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
  return (
    <Panel
      title="Fasting safely with diabetes"
      description="General guidance from the IDF-DAR Diabetes and Ramadan guidelines. It isn't personal advice.">
      <ul className="space-y-3 text-[15px] text-ink">
        <li className="flex gap-3">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-range" aria-hidden />
          Break the fast if glucose falls below {BREAK_LOW} mg/dL or rises
          above {BREAK_HIGH} mg/dL, or if you feel unwell.
        </li>
        <li className="flex gap-3">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-range" aria-hidden />
          Check several times a day: before suhur, mid-morning, mid-afternoon,
          before iftar and two hours after it.
        </li>
        <li className="flex gap-3">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-range" aria-hidden />
          Agree any change to your insulin doses or timing with your doctor
          before Ramadan begins.
        </li>
        <li className="flex gap-3">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-range" aria-hidden />
          Eat suhur as late as possible, and drink plenty of water between
          iftar and suhur.
        </li>
      </ul>
    </Panel>
  );
}

/* ---------------- Page ---------------- */

export function RamadanPage() {
  const [times, setTimes] = useState<FastTimes | null>(loadTimes);
  const [editing, setEditing] = useState(false);

  const save = (t: FastTimes) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
    setTimes(t);
    setEditing(false);
  };

  return (
    <>
      <PageHeader
        title="Ramadan"
        description="Follow your fast alongside your readings, so a low or high doesn't go unnoticed."
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-5">
          {!times || editing ? (
            <Panel
              title={times ? "Edit fasting times" : "Set your fasting times"}
              description="Enter today's times for where you live. The countdown and the readings below use them.">
              <TimesForm
                initial={times}
                onSave={save}
                onCancel={times ? () => setEditing(false) : undefined}
              />
            </Panel>
          ) : (
            <FastStatus times={times} onEdit={() => setEditing(true)} />
          )}
          {times && <FastReadings times={times} />}
        </div>
        <Guidance />
      </div>
    </>
  );
}
