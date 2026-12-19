/** Algerian zellige palette and the eight-pointed star used across the Ramadan page. */
export const ZELLIGE = {
  cobalt: "#2b5c9e",
  emerald: "#1e7a5e",
  saffron: "#d9a441",
  cream: "#f4ead5",
  night: "#0b2530",
  brass: "#b8862f",
};

/** Eight-pointed star (khatam), the base unit of zellige, centred on cx, cy. */
export function starPoints(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.6;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return pts.join(" ");
}
