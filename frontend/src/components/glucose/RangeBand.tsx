import { useUnit } from "../../context/SettingsContext";
import { motion } from "motion/react";
import {
  RANGE_HIGH,
  RANGE_LOW,
  STATUS_HEX,
  classify,
  scalePercent,
} from "../../lib/glucose";

interface RangeBandProps {
  /** The value to mark on the band, or null when there is no reading. */
  value: number | null;
  size?: "lg" | "sm";
  /** Show the 70 / 180 labels under the band. */
  showScale?: boolean;
  /** Animate the marker into place when it first appears. */
  animate?: boolean;
  className?: string;
}

/**
 * The signature element: the target range drawn as a band on a 40-300 mg/dL
 * scale, with the current value as a marker. The band carries the meaning,
 * so the marker colour only changes when the value leaves the range.
 */
export function RangeBand({
  value,
  size = "lg",
  showScale = size === "lg",
  animate = false,
  className,
}: RangeBandProps) {
  const { fmt } = useUnit();
  const lo = scalePercent(RANGE_LOW);
  const hi = scalePercent(RANGE_HIGH);
  const lg = size === "lg";
  const track = lg ? "h-3" : "h-1.5";
  const marker = lg ? 22 : 12;
  const status = value === null ? null : classify(value);
  const pos = value === null ? null : scalePercent(value);

  return (
    <div className={className} dir="ltr">
      <div className={`relative ${lg ? "py-[5px]" : "py-[3px]"}`}>
        <div className={`relative ${track} rounded-full bg-mist/70`}>
          <div
            className="absolute inset-y-0 rounded-full bg-range/25"
            style={{ left: `${lo}%`, width: `${hi - lo}%` }}
          />
          <div
            className="absolute inset-y-0 w-px bg-range/60"
            style={{ left: `${lo}%` }}
          />
          <div
            className="absolute inset-y-0 w-px bg-range/60"
            style={{ left: `${hi}%` }}
          />
        </div>
        {pos !== null && status && (
          <motion.div
            aria-hidden
            className="absolute top-1/2 rounded-full border-paper"
            style={{
              width: marker,
              height: marker,
              marginLeft: -marker / 2,
              marginTop: -marker / 2,
              background: STATUS_HEX[status],
              borderWidth: lg ? 4 : 2,
              boxShadow: "0 0 0 1px rgb(21 34 44 / 0.12)",
            }}
            initial={animate ? { left: `${lo}%`, opacity: 0 } : false}
            animate={{ left: `${pos}%`, opacity: 1 }}
            transition={{ type: "spring", stiffness: 120, damping: 20, mass: 0.9 }}
          />
        )}
      </div>
      {showScale && (
        <div className="relative mt-1.5 h-4 text-xs text-ink-3 tabular" aria-hidden>
          <span className="absolute -translate-x-1/2" style={{ left: `${lo}%` }}>
            {fmt(RANGE_LOW)}
          </span>
          <span className="absolute -translate-x-1/2" style={{ left: `${hi}%` }}>
            {fmt(RANGE_HIGH)}
          </span>
        </div>
      )}
    </div>
  );
}
