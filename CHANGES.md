# CHANGES — revival on branch `revive`

Every step is its own commit (`git log main..revive`), so any of them can be
reviewed or reverted separately. Nothing was deleted: unused files were moved
to `_archive/`.

## Moved (`git mv`, history kept)

| From | To | Why |
|---|---|---|
| `glucotwin-backend/` | `backend/` | Shorter, consistent name |
| `front end/glucotwin-frontend/` | `frontend/` | Removes the space in the path and an extra folder level |
| `README.md` | `_archive/README-original.md` | It described Next.js, XGBoost, `run.py` etc. that are not in the code; replaced by a README that matches the code |
| `requirementsyacine.txt` | `_archive/` | Merged into `backend/requirements.txt` |
| `ai/model3/requirements.txt` | `_archive/model3-requirements.txt` | Merged; listed TensorFlow, which is never imported |
| `ai/saved_models.zip` | `_archive/` | Packaged copy of the model1 weights |
| `ai/model3/models_sac/checkpoints/` (12 files) | `_archive/model3-checkpoints/` | Intermediate training checkpoints, not used at runtime |
| `tsconfig.app.tsbuildinfo` | `_archive/` | TypeScript build artifact |
| `front end/readme.md` | `_archive/front-end-readme-empty.md` | Empty file |

Model files (not committed, ignored by git):
- **model1:** extracted from your model1 bundle into `ai/saved_models/` and `ai/data/`.
- **model2:** weights copied to `ai/model2/weights/`.
- **Raw downloads:** the original zips, and a previously double-nested `ai/saved_models/saved_models/`, were moved to `_archive/downloads/`.

## Code and config changes

**Dependencies (`backend/requirements.txt`)**
- **Web stack:** the pins are unchanged from the original freeze.
- **Model1 stack:** numpy 2.4.3, scikit-learn 1.8.0, pandas 3.0.1, joblib 1.5.3 and torch 2.11.0, from the team's last full freeze. They're needed because the model1 scalers were pickled with scikit-learn 1.8.0 on numpy 2. The old numpy 1.24.3 pin couldn't load them.
- **Model3:** stable-baselines3 2.3.2 and gymnasium 0.29.1, the versions recorded inside the SAC model file.
- **Added:** timm, torchvision and pillow. The meal scanner imports them, but no manifest listed them.

**Configuration**
- `config.py` finds `backend/.env` from its own file location, so the server works whatever folder it's started from.
- `database.py` uses the shared settings instead of loading `.env` a second time.
- `declarative_base` is now imported from `sqlalchemy.orm`; the old `sqlalchemy.ext.declarative` import is deprecated.
- A SQLite `DATABASE_URL` now works for local development (`check_same_thread=False`). Postgres behaves exactly as before.
- New `.env.example` files for the backend and frontend. Both `.gitignore` files hid them before, and now let them through.

**Import paths**
- `glucose.py` and `glucose_sac.py` used `sys.path.append(os.path.abspath(".."))`, which only worked when uvicorn was started from the backend folder. The repo root is now worked out from the file's own path.

**Meal scanner (model 2)**
- **Route:** the router is registered in `main.py` again. It was added in `34fa34e` and later dropped, so the frontend's `POST /predict` returned 404.
- **Weights path:** `ai/model2/weights/`, which you can override with `MODEL2_DIR`. The old path, `backend/ai/mealAnalysis/`, never existed.
- **Labels:** `load_dataset("food101")` downloaded the whole roughly 5 GB dataset at startup just to read the class names. It's replaced by the same 101 names in the same order, checked against the Hugging Face dataset card. Both models load with `strict=True`, which confirms the class counts.

**Frontend**
- `MealAnalysis.tsx` uses `VITE_API_URL` instead of a hardcoded `http://localhost:8000`.
- Added `src/vite-env.d.ts`, the standard Vite file that was missing, which caused the `import.meta.env` type errors.
- Fixed three type errors that already existed. They're type-only changes, so the app behaves the same when it runs; see the frontend commit for details.

**Docs**
- New root `README.md`.
- `ai/model3/README.md` no longer points to `d:\GITHUB-REPOS\...` or to the archived requirements file.

## Added after the revival: optional auth for testing

This is a new feature, added on request. It is **off by default**; see the
README section "Testing without logging in".

**Backend**
- `AUTH_DISABLED` and `DEV_AUTH_ROLE` settings.
- `app/utils/dev_auth.py` creates a dev doctor and a dev patient. Their passwords are random and never shown.
- `utils/auth.py`: a request with no token gets the dev user when the switch is on, and the same 401 as before when it is off.
- New `POST /auth/dev-login`, which returns 404 unless the switch is on.

**Frontend**
- `VITE_AUTH_DISABLED` and `VITE_DEV_AUTH_ROLE` make `AuthProvider` sign in through `/auth/dev-login`.
- The login and dev-login paths now share one `completeLogin` helper.

**Checked**
- Switch off: every response is the same as before.
- Switch on: dev users work without a token, real tokens still work, bad tokens are still rejected, and the dashboard opens without logging in.

## Verification (Python 3.11.5, Node 22.14)

- **Backend:** it started, and a scripted check of the full flow passed: register a doctor and a patient, log in, glucose log and latest reading, insulin log and stats, model1 forecast (48 values), model3 SAC dose, and model2 for both `global` and `algerian`.
- **AI scripts:** `ai.model1.test_dataset`, `test_model` and `test_inference` pass. `ai/model3/test_sac_model.py --episodes 2` runs.
- **Frontend:** `npm ci` and `npm run build` pass. `npm run dev` serves the app, the auth page renders, and requests to the backend pass CORS.
- **Lint:** `npm run lint` fails with 17 errors (unused imports, `any`), all of them pre-existing. I left them alone.

## Remaining issues / check manually

1. **Database.** A local SQLite file was used for verification (`backend/.env`, ignored by git). Put your real Postgres or Supabase URL there. I couldn't check whether the original Supabase project still exists.
2. **Model 3 normalization (pre-existing).** It was trained with `VecNormalize(norm_obs=True)`, but `final_vecnormalize.pkl` was never saved to the repo, and `inference.py` feeds raw inputs. Doses may be miscalibrated. The evaluation shows about 18% of readings below 70 mg/dL against the README's target of under 5%. Don't use it for real dosing.
3. **Model 2 has no training code.** Only the weights exist, and the timm version they were trained with is unknown (pinned 1.0.32; the weights load strictly).
4. **Duplicate routes (pre-existing, kept unchanged).** `glucose.py` and `glucose_sac.py` both define the glucose log and history routes, so the same handlers answer at `/glucose/glucose/...` and `/glucose/...`. The frontend uses the second.
5. **`DashboardPage.tsx`.** The self-patient object it stores has no `email`. It's cast to silence the type error, but the object itself is unchanged.
6. **Leftover debug code:** an `/insulin/debug/all-doses` endpoint and many `[DEBUG]` prints in the meal-scanner and insulin routes.
7. **Harmless log noise:** passlib prints "error reading bcrypt version" with bcrypt 4.1.2. Login works.
8. **Large binaries are still in git history** (the SAC checkpoints and `saved_models.zip`). Moving them doesn't shrink the repo, and removing them would mean rewriting history, which I didn't do.

## Frontend redesign (branch `redesign`)

The interface was rebuilt around the 70–180 mg/dL target range, and every
number it shows now comes from the backend. Nothing in the backend, API,
routes or authentication changed.

**Removed because the numbers were invented:** the 145.5 mg/dL fallback
reading, dashboard risk and KPI cards, the Twin Insights scores, ISF chart
and "42,800 data points" banner, the meal page's carbs, macros, safety grade
and recent logs, the Ramadan countdown and "reduce basal by 15%" advice,
the fake doctor-profile save and the login testimonial. Old components are
in `_archive/frontend-legacy/`.

**Added, using endpoints that already existed:** a Log reading dialog
(`POST /glucose/log`), the model 1 forecast on the dashboard once 48
readings exist (`POST /glucose/predict/glucose`), a doctor patient roster,
time in range from real readings, a link-to-doctor form
(`/auth/patient/link-doctor`), carbs entered by hand on the meal page and
passed to the dose suggestion, and Ramadan fasting times stored in the
browser.

**Design system:** IBM Plex Sans (self-hosted), tokens in `src/index.css`,
shared components in `src/components/ui`, the range band in
`src/components/glucose/RangeBand.tsx`. Motion (`motion` package) is used
only for state changes; reduced-motion settings are respected.

**Other:** pages load on demand (React.lazy); server times without a
timezone are read as UTC; mobile bottom tab bar; labelled fields and 44px
tap targets throughout. Lint went from 17 errors to 6; the 6 left are in
`Authcontext.tsx` and `CurrentPatientContext.tsx`, which were not changed.

## Algerian features and zellige styling (branch `redesign`)

- **Zellige backdrop:** a faint, fixed line-art zellige lattice behind every app page (`components/brand/ZelligeBackdrop.tsx`). Panels, the sidebar, top bar and mobile tab bar are now frosted glass, so the pattern shows through. The palette moved to `lib/zellige.ts` so the app and the Ramadan page share it.
- **g/L units:** Profile → Preferences switches glucose between mg/dL and g/L (saved on the device, `context/SettingsContext.tsx`, `lib/units.ts`). Every reading, chart axis, range label, threshold and input follows it. The backend and the models still receive mg/dL; inputs are converted on the way in, and the profile's correction factor and target are converted when editing starts and back when saved.
- **Hijri date:** Today and Ramadan show the Gregorian and Hijri dates (`lib/hijri.ts`, `components/brand/DateLine.tsx`), from the browser's Umm al-Qura calendar. Algeria fixes month starts by moon sighting, so the official date can differ by a day.
- **Prayer times:** the Ramadan times form can fill Fajr (fast begins) and Maghrib (iftar) from aladhan.com, method 19 (Algeria), by city or wilaya, or by location rounded to about 1 km (`lib/prayerTimes.ts`, `lib/wilayas.ts`). The form says what is sent to that service. The times are still checked and saved by the user.

## Arabic and French (branch `redesign`)

- The app (every page behind login, plus the login page) is available in Arabic, French and English. Pick it under Profile > Preferences, or on the login page. The first visit follows the browser's language.
- Arabic switches the whole layout to right-to-left. The glucose range band and the chart stay left to right, because they are number lines.
- Times use the 24-hour clock in French and Arabic. Numbers keep Latin digits in Arabic, as Algerian labs and prescriptions write them, and use a decimal comma in French and Arabic (1,42 g/L). Typing a value accepts either a comma or a dot.
- Strings live in `frontend/src/i18n/locales/`, one file per area, each with `en`, `fr` and `ar`. Arabic and French plural forms are included.
- Not translated: the public home page (`/`), dish names returned by the meal scanner (they come from the model's labels), and error messages written by the backend.
- The translations were written by Claude, not by a professional translator. A native Arabic and French speaker, ideally someone medical, should review them before real patients use the app.

## Clean-up for GitHub (branch `redesign`)

- `_archive/` is no longer tracked: it was removed from the repository and added to `.gitignore`. The files are still on the original machine, and the commits before this one still contain them, so nothing is lost.
- New documentation in `docs/`: setup, architecture, API, AI models and frontend. The root `README.md` was rewritten as an overview that links to them.
- `frontend/README.md` replaced the Vite template text with a pointer to the docs.

## Model weights in the repository (branch `main`)

- The weights for model 1 (`glucose_lstm.pt` and its 5 scalers) and model 2 (`food_model_final.pth`, `food_model_algerian_v3.pth`) are now committed, about 39 MB in total, so a fresh clone can run the backend. They were added with `git add -f`; `.gitignore` still ignores other `.pt`, `.pth` and `.pkl` files.
