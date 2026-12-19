# Setup

This guide takes you from a fresh clone to both servers running. Commands are for Windows PowerShell; macOS and Linux equivalents are at the end.

## Requirements

| Tool | Version | Why |
|---|---|---|
| Python | 3.11 | PyTorch 2.5.1 and Stable-Baselines3 2.3.2 are pinned for it |
| Node.js | 20.19+ or 22.12+ | Required by Vite 8 |
| Database | PostgreSQL, or SQLite for local work | Users, readings and doses |

## 1. Model files

The trained weights are in the repository, so a fresh clone has them:

| File | Used by |
|---|---|
| `ai/saved_models/glucose_lstm.pt` | Model 1, glucose forecast |
| `ai/data/processed/scalers/glucose_scaler.pkl`, `glucose_diff_scaler.pkl`, `insulin_scaler.pkl`, `carbs_scaler.pkl`, `activity_scaler.pkl` | Model 1 |
| `ai/model2/weights/food_model_final.pth` | Model 2, international dishes |
| `ai/model2/weights/food_model_algerian_v3.pth` | Model 2, Algerian dishes |

Model 3's weights (`ai/model3/models_sac/best/best_model.zip`) are already in the repository.

The backend loads every model when it starts, so it won't start if any of these files are missing.

The `.gitignore` ignores `.pt`, `.pth` and `.pkl` files, so new training runs aren't committed by accident. These files were added with `git add -f`. To commit a retrained model, replace the file and run `git add -f <path>`.

To regenerate model 1's data and scalers from scratch, run from the repository root:

```powershell
backend\.venv\Scripts\python.exe -m ai.model1.generate_realistic_data
backend\.venv\Scripts\python.exe -m ai.model1.preprocess
```

## 2. Backend

```powershell
cd backend
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
```

`requirements.txt` is the one Python manifest for the backend and all the AI code.

Then edit `backend/.env`:

| Setting | What to put |
|---|---|
| `DATABASE_URL` | A PostgreSQL URL, or `sqlite:///./glucotwin_dev.db` for local use |
| `SECRET_KEY` | A long random string. Generate one with `python -c "import secrets; print(secrets.token_hex(32))"` |
| `ALGORITHM` | Leave as `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | How long a login lasts. Default 30 |
| `MODEL2_DIR` | Optional. A different folder for the meal-scanner weights |
| `AUTH_DISABLED`, `DEV_AUTH_ROLE` | Testing only; see below |

The database tables are created automatically the first time the backend starts.

Start it:

```powershell
$env:PYTHONIOENCODING="utf-8"; .venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

`PYTHONIOENCODING` stops a startup log line that contains a ✓ from crashing on Windows consoles. The API answers at http://localhost:8000, and its interactive docs are at http://localhost:8000/docs.

## 3. Frontend

```powershell
cd frontend
npm ci
copy .env.example .env
npm run dev
```

| Setting in `frontend/.env` | What it does |
|---|---|
| `VITE_API_URL` | The backend's address. Default `http://localhost:8000` |
| `VITE_AUTH_DISABLED`, `VITE_DEV_AUTH_ROLE` | Testing only; see below |

Open http://localhost:5173.

Other frontend commands:

| Command | What it does |
|---|---|
| `npm run build` | Type-checks and builds to `frontend/dist/` |
| `npm run preview` | Serves the built app |
| `npm run lint` | Runs ESLint. 6 errors predate the redesign, in the login context files |

## Testing without logging in

For local testing only. **Never turn this on for a deployed server.**

| File | Setting | Effect |
|---|---|---|
| `backend/.env` | `AUTH_DISABLED=true` | Requests without a token act as a built-in Dev Patient or Dev Doctor, created automatically and linked to each other. `POST /auth/dev-login?role=patient` or `role=doctor` returns a token without a password. |
| `backend/.env` | `DEV_AUTH_ROLE=patient` | Which dev user handles routes open to both roles, such as `/insulin/*` |
| `frontend/.env` | `VITE_AUTH_DISABLED=true` | Skips the login page and signs you in as the dev user |
| `frontend/.env` | `VITE_DEV_AUTH_ROLE=patient` | `patient` or `doctor` |

While it's on, real accounts and tokens still work, an invalid token is still rejected, and the backend prints a warning at startup. While it's off (the default), `/auth/dev-login` returns 404 and a request without a token gets a 401.

Restart both servers after changing these settings. To switch the frontend's dev user, change `VITE_DEV_AUTH_ROLE`, then log out to clear the stored login.

## Tests

There are no automated tests for the backend or the frontend. The AI code has its own scripts; see [ai-models.md](ai-models.md#scripts).

## macOS and Linux

| Windows | macOS / Linux |
|---|---|
| `py -3.11 -m venv .venv` | `python3.11 -m venv .venv` |
| `.venv\Scripts\python.exe` | `.venv/bin/python` |
| `copy .env.example .env` | `cp .env.example .env` |
| `$env:PYTHONIOENCODING="utf-8"; ...` | Not needed |

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Backend exits at startup with `FileNotFoundError` | A model file from step 1 is missing |
| `UnicodeEncodeError` at startup on Windows | Start the backend with `PYTHONIOENCODING=utf-8` |
| The frontend shows "Can't reach the GlucoTwin server" | The backend isn't running, or `VITE_API_URL` points elsewhere |
| Every request returns 401 | You're not logged in, or the login has expired after `ACCESS_TOKEN_EXPIRE_MINUTES` |
| The forecast says it needs more readings | Model 1 needs 48 readings (8 hours at 10-minute intervals) |
