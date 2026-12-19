import { starPoints } from "../../lib/zellige";

/**
 * A faint zellige lattice behind the whole app, drawn as line work so it
 * reads like tiles seen through frosted glass. Fixed, decorative, and
 * hidden from assistive technology.
 */
export function ZelligeBackdrop() {
  const s = 84;
  const h = s / 2;
  const diamond = (x: number, y: number, r: number) =>
    `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 [mask-image:radial-gradient(120%_80%_at_85%_0%,#000_0%,rgb(0_0_0/0.55)_45%,transparent_85%)]">
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="zellige-backdrop" width={s} height={s} patternUnits="userSpaceOnUse">
            {/* Eight-pointed stars at the centre and corners, outlined */}
            {[
              [h, h],
              [0, 0],
              [s, 0],
              [0, s],
              [s, s],
            ].map(([x, y]) => (
              <polygon
                key={`${x}-${y}`}
                points={starPoints(x, y, s * 0.3)}
                fill="none"
                stroke="#1e7a5e"
                strokeOpacity="0.42"
                strokeWidth="1"
              />
            ))}
            {/* Cobalt and saffron chips between the stars */}
            {[
              [h, 0],
              [0, h],
              [s, h],
              [h, s],
            ].map(([x, y]) => (
              <polygon key={`d${x}-${y}`} points={diamond(x, y, s * 0.09)} fill="#2b5c9e" fillOpacity="0.16" />
            ))}
            <circle cx={h} cy={h} r={s * 0.05} fill="#d9a441" fillOpacity="0.3" />
            {/* Interlace lines joining star tips across tiles */}
            <path
              d={`M${h} ${h - s * 0.3} L${h} 0 M${h} ${h + s * 0.3} L${h} ${s} M${h - s * 0.3} ${h} L0 ${h} M${h + s * 0.3} ${h} L${s} ${h}`}
              stroke="#1e7a5e"
              strokeOpacity="0.24"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#zellige-backdrop)" />
      </svg>
    </div>
  );
}
