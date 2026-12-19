/**
 * Ramadan ornaments, all drawn in code: zellige tilework, brass lanterns
 * (fanous), a horseshoe arch, a crescent and stars. Colours follow Algerian
 * zellige: cobalt, emerald, saffron and lime-washed cream.
 */
import { useId } from "react";
import { motion } from "motion/react";
import { EASE } from "../../lib/motion";
import { ZELLIGE, starPoints } from "../../lib/zellige";

/** One repeating zellige tile: a star, crossed by cobalt diamonds at its corners. */
export function ZelligePattern({
  id,
  size = 40,
  tone = "full",
}: {
  id: string;
  size?: number;
  /** full: glazed tiles; night: faint light lines; warm: tile shadows on a lit surface. */
  tone?: "full" | "night" | "warm";
}) {
  const s = size;
  const h = s / 2;
  const c =
    tone === "night"
      ? { bg: "transparent", star: "rgb(244 234 213 / 0.10)", diamond: "rgb(244 234 213 / 0.06)", dot: "rgb(217 164 65 / 0.22)" }
      : tone === "warm"
        ? { bg: "transparent", star: "rgb(150 95 20 / 0.16)", diamond: "rgb(43 92 158 / 0.12)", dot: "rgb(255 255 255 / 0.35)" }
        : { bg: ZELLIGE.cream, star: ZELLIGE.emerald, diamond: ZELLIGE.cobalt, dot: ZELLIGE.saffron };
  const diamond = (x: number, y: number) =>
    `${x},${y - s * 0.2} ${x + s * 0.2},${y} ${x},${y + s * 0.2} ${x - s * 0.2},${y}`;
  return (
    <pattern id={id} width={s} height={s} patternUnits="userSpaceOnUse">
      <rect width={s} height={s} fill={c.bg} />
      <polygon points={starPoints(h, h, s * 0.36)} fill={c.star} />
      <circle cx={h} cy={h} r={s * 0.08} fill={c.dot} />
      {[
        [0, 0],
        [s, 0],
        [0, s],
        [s, s],
      ].map(([x, y]) => (
        <polygon key={`${x}-${y}`} points={diamond(x, y)} fill={c.diamond} />
      ))}
    </pattern>
  );
}

/** A narrow strip of tilework, like the dado band along a courtyard wall. */
export function ZelligeBand({ className, height = 14 }: { className?: string; height?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg aria-hidden className={className} width="100%" height={height} preserveAspectRatio="none">
      <defs>
        <ZelligePattern id={`zb-${id}`} size={height} />
      </defs>
      <rect width="100%" height={height} fill={`url(#zb-${id})`} />
    </svg>
  );
}

/** Small eight-pointed star, used as a list bullet. */
export function StarMark({ className, color = ZELLIGE.saffron }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden>
      <polygon points={starPoints(10, 10, 9)} fill={color} />
      <circle cx="10" cy="10" r="2.4" fill="#fff" opacity="0.85" />
    </svg>
  );
}

/**
 * Brass lantern on a chain. It sways from the top of its chain, and its
 * light breathes. Reduced-motion users get a still lantern (Motion drops the
 * sway; the glow is a gentle opacity change).
 */
export function Lantern({
  className,
  chain = 40,
  delay = 0,
  swing = 3,
}: {
  className?: string;
  chain?: number;
  delay?: number;
  swing?: number;
}) {
  const id = useId().replace(/:/g, "");
  const top = chain;
  return (
    <motion.svg
      aria-hidden
      viewBox={`0 0 60 ${top + 104}`}
      className={className}
      style={{ transformOrigin: "50% 0%", overflow: "visible" }}
      animate={{ rotate: [-swing, swing, -swing] }}
      transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay }}>
      <defs>
        <radialGradient id={`glass-${id}`} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#fff4cf" />
          <stop offset="45%" stopColor="#ffd27a" />
          <stop offset="100%" stopColor="#e39a2d" />
        </radialGradient>
        <radialGradient id={`glow-${id}`}>
          <stop offset="0%" stopColor="#ffcf6b" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#ffcf6b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`brass-${id}`} x1="0" x2="1">
          <stop offset="0%" stopColor="#7a5418" />
          <stop offset="50%" stopColor="#d6a650" />
          <stop offset="100%" stopColor="#7a5418" />
        </linearGradient>
      </defs>

      {/* Light thrown around the lantern */}
      <motion.circle
        cx="30"
        cy={top + 44}
        r="46"
        fill={`url(#glow-${id})`}
        animate={{ opacity: [0.55, 0.9, 0.6, 0.85, 0.55] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay }}
      />

      {/* Chain */}
      <line x1="30" y1="0" x2="30" y2={top - 4} stroke="#d6a650" strokeWidth="1.6" strokeDasharray="3 2.5" />
      <circle cx="30" cy={top} r="4" fill="none" stroke={`url(#brass-${id})`} strokeWidth="2" />

      {/* Dome cap and finial */}
      <path
        d={`M18 ${top + 18} Q30 ${top + 2} 42 ${top + 18} Z`}
        fill={`url(#brass-${id})`}
      />
      <rect x="14" y={top + 17} width="32" height="4" rx="1.5" fill="#8d6320" />

      {/* Glass body: a tapering hexagonal lantern with three visible panes */}
      <path
        d={`M16 ${top + 21} L44 ${top + 21} L48 ${top + 40} L42 ${top + 72} L18 ${top + 72} L12 ${top + 40} Z`}
        fill={`url(#glass-${id})`}
      />
      {/* Pointed-arch windows cut into the panes */}
      {[19, 30, 41].map((x) => (
        <path
          key={x}
          d={`M${x - 3.6} ${top + 66} V${top + 36} Q${x} ${top + 27} ${x + 3.6} ${top + 36} V${top + 66} Z`}
          fill="#fff6dc"
          opacity="0.55"
        />
      ))}
      {/* Brass frame */}
      <path
        d={`M16 ${top + 21} L44 ${top + 21} L48 ${top + 40} L42 ${top + 72} L18 ${top + 72} L12 ${top + 40} Z M24.5 ${top + 21} L23.5 ${top + 72} M35.5 ${top + 21} L36.5 ${top + 72} M12 ${top + 40} L48 ${top + 40}`}
        fill="none"
        stroke="#5b3d12"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="16" y={top + 71} width="28" height="4" rx="1.5" fill="#8d6320" />

      {/* Base cone and hanging star */}
      <path d={`M20 ${top + 75} L40 ${top + 75} L30 ${top + 88} Z`} fill={`url(#brass-${id})`} />
      <line x1="30" y1={top + 88} x2="30" y2={top + 94} stroke="#d6a650" strokeWidth="1.4" />
      <polygon points={starPoints(30, top + 99, 5)} fill="#e0603a" />
    </motion.svg>
  );
}

/** Crescent moon. */
export function Crescent({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 60 60" className={className} aria-hidden>
      <defs>
        <mask id={`cm-${id}`}>
          <rect width="60" height="60" fill="#fff" />
          <circle cx="40" cy="24" r="20" fill="#000" />
        </mask>
      </defs>
      <circle cx="30" cy="30" r="22" fill="#f6e3b0" mask={`url(#cm-${id})`} />
    </svg>
  );
}

/** A scatter of stars that twinkle out of step with each other. */
export function Stars({ className }: { className?: string }) {
  const stars = [
    [8, 18, 1.4], [22, 62, 1], [35, 28, 1.8], [52, 12, 1.1], [64, 48, 1.3],
    [78, 22, 1.6], [88, 66, 1], [12, 82, 1.2], [46, 78, 1], [94, 36, 1.2],
  ];
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      {stars.map(([x, y, r], i) => (
        <motion.circle
          key={i}
          cx={x}
          cy={y}
          r={r * 0.35}
          fill="#f6e3b0"
          animate={{ opacity: [0.25, 1, 0.25] }}
          transition={{ duration: 2.6 + (i % 4) * 0.7, repeat: Infinity, ease: "easeInOut", delay: i * 0.37 }}
        />
      ))}
    </svg>
  );
}

/**
 * Horseshoe arch, the doorway shape of Algiers' mosques and courtyards. It
 * fills from the bottom with the share of the fast already completed.
 */
export function FastArch({ progress, className }: { progress: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const H = 240;
  const p = Math.min(1, Math.max(0, progress));
  const arch = "M20.6 240 V110 A80 80 0 1 1 179.4 110 V240 Z";
  return (
    <svg viewBox="0 0 200 248" className={className} aria-hidden>
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={arch} />
        </clipPath>
        <linearGradient id={`day-${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#e39a2d" />
          <stop offset="60%" stopColor="#f2c46b" />
          <stop offset="100%" stopColor="#fbe7b2" />
        </linearGradient>
        <ZelligePattern id={`tile-${id}`} size={22} tone="night" />
        <ZelligePattern id={`lit-${id}`} size={22} tone="warm" />
      </defs>

      {/* Night inside the doorway, with faint tilework */}
      <path d={arch} fill="#08202a" />
      <path d={arch} fill={`url(#tile-${id})`} />

      {/* The day, rising as the fast goes on */}
      <g clipPath={`url(#clip-${id})`}>
        <motion.rect
          x="0"
          width="200"
          fill={`url(#day-${id})`}
          initial={{ attrY: H, height: 0 }}
          animate={{ attrY: H - H * p, height: H * p }}
          transition={{ duration: 1.6, ease: EASE, delay: 0.3 }}
        />
        <motion.rect
          x="0"
          width="200"
          fill={`url(#lit-${id})`}
          initial={{ attrY: H, height: 0 }}
          animate={{ attrY: H - H * p, height: H * p }}
          transition={{ duration: 1.6, ease: EASE, delay: 0.3 }}
        />
      </g>

      {/* Frame: a saffron outline with a cobalt inner rule */}
      <path d={arch} fill="none" stroke={ZELLIGE.saffron} strokeWidth="5" />
      <path
        d="M30 240 V110 A70 70 0 1 1 170 110 V240"
        fill="none"
        stroke={ZELLIGE.cobalt}
        strokeOpacity="0.7"
        strokeWidth="1.5"
      />
      {/* Keystone star */}
      <polygon points={starPoints(100, 20, 9)} fill={ZELLIGE.saffron} />
      <rect x="8" y="240" width="184" height="8" rx="2" fill={ZELLIGE.saffron} />
    </svg>
  );
}
