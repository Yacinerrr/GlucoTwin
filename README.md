# GlucoTwin

A diabetes-management web app: patients and doctors, glucose and insulin
logging, and three AI models:

| Model | What it does | Code | Weights (not in git) |
|---|---|---|---|
| 1 | LSTM glucose forecast (next 8 h) | `ai/model1/` | `ai/saved_models/glucose_lstm.pt` + `ai/data/processed/scalers/*.pkl` |
| 2 | Meal photo → dish (Food-101 + 7 Algerian dishes), EfficientNet-B0 | `backend/app/routes/predict.py` | `ai/model2/weights/*.pth` |
| 3 | SAC reinforcement-learning insulin dose | `ai/model3/` | `ai/model3/models_sac/best/best_model.zip` (in git) |

> Not a medical device. Recommendations are advisory only.
> The original project pitch is kept in `_archive/README-original.md`.

## Structure

```
GlucoTwin/
├── backend/                FastAPI API (Python 3.11)
│   ├── app/                main.py, config.py, database.py, models/, schemas/, routes/, utils/
│   ├── requirements.txt    the single Python manifest (backend + all AI code)
│   └── .env.example
├── frontend/               React 19 + Vite 8 + TypeScript + Tailwind 4
│   └── .env.example
├── ai/
│   ├── model1/             LSTM: data generation, preprocessing, training, inference
│   ├── model2/weights/     meal-scanner weights (you provide)
│   ├── model3/             SAC env, training, evaluation, Streamlit demo
│   ├── saved_models/       model1 weights (you provide)
│   └── data/               model1 data + scalers (you provide)
├── _archive/               files moved out of the way (nothing was deleted)
└── CHANGES.md
```

## Requirements

- Python **3.11** (on Windows: `py -3.11`)
- Node.js **20.19+ or 22.12+** (Vite 8)
- A PostgreSQL database, or SQLite for local development

## Setup

### 1. Model files

These are not in git. Put them here:

- `ai/saved_models/glucose_lstm.pt` (from the model1 `saved_models.zip`)
- `ai/data/processed/scalers/*.pkl` (from the model1 `data.zip`)
- `ai/model2/weights/food_model_final.pth` and `food_model_algerian_v3.pth`

The backend refuses to start if model1 or model2 files are missing.

### 2. Backend

```powershell
cd backend
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env`: set `DATABASE_URL` (your Postgres/Supabase URL, or
`sqlite:///./glucotwin_dev.db` for local use) and a random `SECRET_KEY`.
Tables are created automatically on first start.

### 3. Frontend

```powershell
cd frontend
npm ci
copy .env.example .env
```

## Run

Backend (http://localhost:8000, API docs at http://localhost:8000/docs):

```powershell
cd backend; .venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

Frontend (http://localhost:5173):

```powershell
cd frontend; npm run dev
```

## Testing without logging in (optional)

For local testing only. **Never turn this on for a deployed server.**

| File | Setting | Effect |
|---|---|---|
| `backend/.env` | `AUTH_DISABLED=true` | Requests without a token act as a built-in **Dev Patient** or **Dev Doctor**, created automatically and linked to each other. `POST /auth/dev-login?role=patient\|doctor` returns a token without a password. |
| `backend/.env` | `DEV_AUTH_ROLE=patient` | Which dev user handles routes open to both roles (e.g. `/insulin/*`) |
| `frontend/.env` | `VITE_AUTH_DISABLED=true` | Skips the login page and signs you in as the dev user |
| `frontend/.env` | `VITE_DEV_AUTH_ROLE=patient` | `patient` or `doctor` |

With the switch on:
- Real accounts and tokens still work.
- An invalid token is still rejected.
- The backend prints a warning at startup.

With it off (the default), `/auth/dev-login` returns 404 and a missing token gives the usual 401.

Restart both servers after changing these settings. To switch the frontend's dev user, change `VITE_DEV_AUTH_ROLE` and log out first, which clears the stored login.

## AI scripts

Model 1 runs as modules **from the repo root**:

```powershell
backend\.venv\Scripts\python.exe -m ai.model1.test_inference
```

Others: `ai.model1.generate_realistic_data`, `ai.model1.preprocess`,
`ai.model1.train`, `ai.model1.evaluate`, `ai.model1.test_dataset`,
`ai.model1.test_model`.

Model 3 scripts run **from `ai/model3/`**:

```powershell
cd ai\model3; ..\..\backend\.venv\Scripts\python.exe test_sac_model.py --episodes 5
```

`train_sac.py`, `test_scenarios.py` and `streamlit_test.py` also live there.
The Streamlit demo and TensorBoard need `pip install streamlit tensorboard`;
they are not in `requirements.txt`.

## Main API endpoints

| Method | Path | Notes |
|---|---|---|
| POST | `/auth/doctor/register`, `/auth/patient/register` | JSON body |
| POST | `/auth/login` | form fields `username` (email), `password` → JWT |
| GET | `/auth/doctor/me`, `/auth/patient/me`, `/auth/doctor/patients` | Bearer token |
| POST/GET | `/glucose/log`, `/glucose/latest/me`, `/glucose/history/me` | patient |
| POST | `/glucose/predict/glucose` | model 1, 48-step histories |
| POST | `/glucose/predict/sac-dose?current_glucose=&carbs_intake=` | model 3 |
| POST | `/predict` | model 2, multipart `file` + `food_type` (`global`/`algerian`) |
| POST/GET | `/insulin/log`, `/insulin/history/me`, `/insulin/stats/me`, `/insulin/daily-summary/me` | patient |

Full list: http://localhost:8000/docs
