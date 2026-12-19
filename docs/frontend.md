# Frontend

React 19, Vite 8, TypeScript and Tailwind CSS 4. Animation uses Motion; the home page's 3D molecule uses Three.js through React Three Fiber; charts use Recharts.

## Pages

| Path | Page | Who | Source |
|---|---|---|---|
| `/` | Public home page | anyone | `pages/landing/` |
| `/auth` | Log in and sign up | anyone | `pages/authentification/` |
| `/dashboard` | Today: current reading, chart, forecast. For doctors, the patient list | logged in | `pages/dashboard/` |
| `/food` | Meals: scan a meal photo | logged in | `pages/mealScanner/` |
| `/insights` | Insulin: dose suggestion, dose history, time in range | logged in | `pages/insights/` |
| `/ramadan` | Ramadan: fast countdown, prayer times, readings during the fast, guidance | logged in | `pages/ramadan/` |
| `/profile` | Profile, doctor link or invite code, preferences | logged in | `pages/profile/` |

Any other path redirects to `/`. Pages behind login are wrapped in `ProtectedRoute`, which sends visitors to `/auth`.

**Doctors** see the same pages for one patient at a time. They pick the patient from the list on Today; a tab at the top shows whose data they're viewing.

## Honest data

The app never shows a made-up number. When there's no data, a page says so and tells the person what to do next: "Log your first reading", or "The forecast starts after 48 readings". Glucose readings, doses and time in range never count up from zero, so a screenshot can't catch a value that was never measured.

## Design system

The tokens are in `src/index.css`, under `@theme`.

| Group | Tokens | Use |
|---|---|---|
| Base | `paper`, `surface`, `ink`, `ink-2`, `ink-3`, `mist`, `line` | backgrounds, text, borders |
| Brand | `forest`, `forest-2`, `mint`, `mint-2` | buttons, active menu items, highlights |
| Glucose status | `range` (in range, green), `high` (amber), `low` (red), each with `-ink` and `-soft` variants | every place a reading appears |
| Shape | `radius-control` 12px, `radius-panel` 22px, `shadow-card`, `shadow-float` | |
| Type | IBM Plex Sans and IBM Plex Sans Arabic, self-hosted; `text-reading` for the big current reading | |

**Glucose status** is never shown by color alone: every status has a word ("In range", "High", "Low") next to it.

**The zellige layer.** `components/brand/ZelligeBackdrop.tsx` draws a faint tiled pattern of eight-point stars behind every app page. Cards, the menu and the top bar are frosted glass (`backdrop-blur`), so the pattern shows through softly. The Ramadan page adds a fuller zellige border, brass lanterns and a night-sky banner, drawn in code in `pages/ramadan/ornaments.tsx`.

### Shared components

| Component | File | What it is |
|---|---|---|
| `RangeBand` | `components/glucose/RangeBand.tsx` | A reading's position on the low–in range–high scale |
| `GlucoseChart` | `components/glucose/GlucoseChart.tsx` | Readings plus the forecast, with the target range shaded |
| `ReadingChip` | `components/glucose/ReadingChip.tsx` | The latest reading in the top bar |
| `LogReadingDialog` | `components/glucose/LogReadingDialog.tsx` | The form for logging a reading |
| `Button`, `Panel`, `PageHeader`, `TextField`, `SelectField`, `Notice`, `EmptyState`, `LoadingBlock` | `components/ui/index.tsx` | Basic building blocks |
| `DateLine` | `components/brand/DateLine.tsx` | Today's Gregorian and Hijri dates |

### Motion

- Page titles slide up line by line, then cards appear one after another.
- The menu's highlight slides to the page you pick.
- The range band's marker moves to the reading; dialogs and results fade in.
- Everything respects the system's reduced-motion setting: the app wraps itself in `MotionConfig reducedMotion="user"`.
- The home page's 3D molecule draws a single still frame when reduced motion is on, pauses when scrolled off screen, and is replaced by a still drawing where WebGL isn't available.

## Languages

Arabic, French and English, with [i18next](https://www.i18next.com/).

- Strings are in `src/i18n/locales/`, one file per area (`common`, `glucose`, `dashboard`, `meals`, `insulin`, `ramadan`, `profile`, `auth`). Each exports `en`, `fr` and `ar` objects with the same keys.
- Components use `const { t } = useTranslation()` and `t("area.key")`. Code outside components uses `i18n.t`.
- Plurals use i18next's suffixes: `_one` and `_other` in English, plus `_many` in French, and `_zero`, `_one`, `_two`, `_few`, `_many` and `_other` in Arabic.
- Choosing Arabic sets `<html dir="rtl" lang="ar-DZ">`. Layout uses logical classes (`ms-`, `me-`, `start-`, `end-`, `text-start`), so it mirrors on its own. The range band and the chart are pinned to `dir="ltr"`, because they're number lines.
- Numbers keep Latin digits in Arabic, as Algerian labs and prescriptions write them. French and Arabic use a decimal comma; number fields accept a comma or a dot.
- The first visit follows the browser's language. People can change it under Profile > Preferences, or on the login page.

**To add a string:** add the key to all three languages in the right locale file, then use `t("area.key")`. Keep the three in step; a missing key shows the key itself on screen.

**Not translated:** the public home page, dish names from the meal scanner (they're the model's labels), and error messages that come from the backend.

## Units, dates and prayer times

| Feature | Where | How |
|---|---|---|
| mg/dL or g/L | `lib/units.ts`, `useUnit()` | Values are stored and sent in mg/dL; only display and typed input convert. 1 g/L = 100 mg/dL |
| Hijri date | `lib/hijri.ts` | The browser's `Intl` Islamic calendar (Umm al-Qura). It can be a day off from the date announced in Algeria, and the app says so |
| Prayer times | `lib/prayerTimes.ts` | The free [Aladhan API](https://aladhan.com/prayer-times-api), method 19 (Algeria). Fajr starts the fast and Maghrib ends it. Looked up by wilaya name or by the device's location; only the city name or coordinates rounded to about 1 km are sent |

Settings (language, unit, city) and the Ramadan times are saved in the browser's `localStorage`, not in the database, so they're per device.

## Accessibility

- One `<h1>` per page, and every control has a label.
- Visible keyboard focus everywhere.
- Touch targets of at least 40px on phones.
- Text and status colors were chosen to meet WCAG AA contrast.
- Reduced motion is respected, as described above.

Not yet tested with a screen reader.

## Checks

```powershell
cd frontend
npm run build   # type check and production build
npm run lint    # 6 known errors, in context/Authcontext.tsx and context/CurrentPatientContext.tsx
```
