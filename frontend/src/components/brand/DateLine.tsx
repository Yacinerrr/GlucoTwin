import { Moon } from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
import { gregorianDate, hijriDate } from "../../lib/hijri";
import { cx } from "../../lib/cx";

/** Today's Gregorian and Hijri dates side by side. */
export function DateLine({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  const { language } = useSettings();
  const now = new Date();
  return (
    <span className={cx("inline-flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
      <span>{gregorianDate(now, language)}</span>
      <span
        title="Umm al-Qura calendar. The date announced in Algeria can differ by a day."
        className={cx(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm",
          inverse ? "bg-white/10 text-[#f2c46b]" : "bg-mint text-forest",
        )}>
        <Moon size={13} aria-hidden />
        {hijriDate(now, language)}
      </span>
    </span>
  );
}
