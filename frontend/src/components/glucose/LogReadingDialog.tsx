import { useTranslation } from "react-i18next";
import { useUnit } from "../../context/SettingsContext";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { AxiosError } from "axios";
import { useGlucoseData } from "../../context/GlucoseDataContext";
import { glucoseAPI } from "../../services/api";
import { Button, Notice, TextField } from "../ui";
import { RangeBand } from "./RangeBand";

function localNow(): string {
  const d = new Date();
  d.setSeconds(0, 0);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
}

/** Native <dialog> for logging a glucose reading (keyboard and focus handled by the browser). */
export function LogReadingDialog() {
  const { isLogOpen, closeLog, refresh } = useGlucoseData();
  const ref = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState("");
  const [time, setTime] = useState(localNow);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (isLogOpen && !dialog.open) {
      setValue("");
      setTime(localNow());
      setError(null);
      dialog.showModal();
      // The form mounts before the dialog opens, so autoFocus can miss.
      requestAnimationFrame(() => dialog.querySelector("input")?.focus());
    } else if (!isLogOpen && dialog.open) {
      dialog.close();
    }
  }, [isLogOpen]);

  const { unit, fmt, fromUnit, toUnit } = useUnit();
  const { t } = useTranslation();
  // Typed in the chosen unit; stored and checked in mg/dL.
  const numeric = fromUnit(Number(value));
  const valid = value !== "" && numeric >= 40 && numeric <= 400;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) {
      setError(t("glucose.rangeError", { min: fmt(40), max: fmt(400), unit }));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await glucoseAPI.logReading({
        glucose_value: numeric,
        recorded_at: new Date(time).toISOString(),
      });
      await refresh();
      closeLog();
    } catch (err) {
      const detail = (err as AxiosError<{ detail?: unknown }>).response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : t("glucose.saveError"),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={closeLog}
      aria-labelledby="log-reading-title"
      className="m-auto w-[min(100%-2rem,26rem)] rounded-panel bg-surface p-0 text-ink shadow-[0_24px_60px_rgb(21_34_44/0.25)]">
      {isLogOpen && (
        <motion.form
          onSubmit={submit}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="log-reading-title" className="text-lg font-semibold">
                {t("glucose.dialogTitle")}
              </h2>
              <p className="mt-1 text-sm text-ink-2">
                {t("glucose.dialogHint", { unit })}
              </p>
            </div>
            <button
              type="button"
              onClick={closeLog}
              aria-label={t("shell.close")}
              className="-m-2 grid size-11 place-items-center rounded-control text-ink-2 hover:bg-line">
              <X size={18} />
            </button>
          </div>

          <div className="space-y-4">
            <TextField
              label={t("glucose.field")}
              type="number"
              inputMode="decimal"
              min={toUnit(40)}
              max={toUnit(400)}
              step="any"
              required
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              suffix={unit}
              className="text-lg"
            />
            <RangeBand value={valid ? numeric : null} size="sm" showScale />
            <TextField
              label={t("glucose.time")}
              type="datetime-local"
              required
              value={time}
              max={localNow()}
              onChange={(e) => setTime(e.target.value)}
            />
            {error && <Notice tone="error">{error}</Notice>}
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={closeLog}>
              {t("shell.cancel")}
            </Button>
            <Button type="submit" busy={saving}>
              {t("glucose.save")}
            </Button>
          </div>
        </motion.form>
      )}
    </dialog>
  );
}
