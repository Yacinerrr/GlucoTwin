import i18n from "../i18n";

/**
 * Fasting times from Aladhan (aladhan.com), a free prayer-times service,
 * using method 19, the Algerian Ministry of Religious Affairs calculation.
 * The fast begins at Fajr and ends at Maghrib.
 */
const BASE = "https://api.aladhan.com/v1";
const METHOD = 19;

export interface FastTimesResult {
  suhur: string; // Fajr, "HH:MM"
  iftar: string; // Maghrib, "HH:MM"
  imsak: string; // Precautionary stop, ~10 min before Fajr
  place: string;
}

function today() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
}

async function call(url: string, place: string): Promise<FastTimesResult> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new Error(i18n.t("ramadan.fill.offline"));
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || body?.code !== 200) {
    const detail = typeof body?.data === "string" ? ` ${body.data}` : "";
    throw new Error(`${i18n.t("ramadan.fill.serviceError")}${detail}`);
  }
  const t = body.data.timings as Record<string, string>;
  const hhmm = (v: string) => v.slice(0, 5);
  return { suhur: hhmm(t.Fajr), iftar: hhmm(t.Maghrib), imsak: hhmm(t.Imsak), place };
}

/** By coordinates, rounded to two decimals (about 1 km) before sending. */
export function timesForPosition(lat: number, lon: number) {
  const la = lat.toFixed(2);
  const lo = lon.toFixed(2);
  return call(
    `${BASE}/timings/${today()}?latitude=${la}&longitude=${lo}&method=${METHOD}`,
    i18n.t("ramadan.fill.yourLocation"),
  );
}

/** By city or wilaya name, in Algeria. */
export function timesForCity(city: string) {
  const c = encodeURIComponent(city.trim());
  return call(
    `${BASE}/timingsByCity/${today()}?city=${c}&country=Algeria&method=${METHOD}`,
    city.trim(),
  );
}

export function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error(i18n.t("ramadan.fill.noGeo")));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, () =>
      reject(new Error(i18n.t("ramadan.fill.geoDenied"))),
      { maximumAge: 3600_000, timeout: 15_000 },
    );
  });
}
