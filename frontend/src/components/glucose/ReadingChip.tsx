import { useTranslation } from "react-i18next";
import { currentLocale } from "../../i18n";
import { useUnit } from "../../context/SettingsContext";
import { useGlucoseData } from "../../context/GlucoseDataContext";
import {
  STATUS_FILL,
  statusLabel,
  classify,
  timeAgo,
} from "../../lib/glucose";

/** Compact latest-reading summary for the top bar. Never shows a value it doesn't have. */
export function ReadingChip() {
  const { latest, status, subjectId } = useGlucoseData();
  const { fmt, unit } = useUnit();
  const { t } = useTranslation();

  if (subjectId === null) return null;

  if (status === "loading" && !latest) {
    return <span className="text-sm text-ink-3">Loading reading</span>;
  }

  if (status === "error") {
    return <span className="text-sm text-low-ink">Readings unavailable</span>;
  }

  if (!latest) {
    return <span className="text-sm text-ink-2">No reading yet</span>;
  }

  const s = classify(latest.value);
  return (
    <span
      className="inline-flex items-center gap-2 text-sm"
      title={t("glucose.recorded", { status: statusLabel(s), when: latest.at.toLocaleString(currentLocale(), { hourCycle: "h23" }) })}>
      <span className={`size-2.5 rounded-full ${STATUS_FILL[s]}`} aria-hidden />
      <span className="font-semibold tabular text-ink">
        {fmt(latest.value)}
      </span>
      <span className="text-ink-2">{unit}</span>
      <span className="hidden text-ink-3 sm:inline">{timeAgo(latest.at)}</span>
      <span className="sr-only">{statusLabel(s)}</span>
    </span>
  );
}
