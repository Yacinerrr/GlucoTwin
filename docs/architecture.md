# Architecture

GlucoTwin is a single-page React app talking to a FastAPI backend over JSON. The backend stores data in PostgreSQL through SQLAlchemy and runs three AI models in the same process.

```
 Browser
 ┌──────────────────────────────┐
 │ frontend/  React 19 + Vite   │
 │  pages, i18n, settings       │
 └──────────────┬───────────────┘
                │ HTTPS, JSON, Bearer token (axios)
 ┌──────────────▼───────────────┐      ┌───────────────────────┐
 │ backend/  FastAPI            │─────▶│ PostgreSQL or SQLite  │
 │  routes → schemas → models   │      └───────────────────────┘
 │                              │
 │  ai/model1  forecast (LSTM)  │
 │  ai/model2  meal scanner     │──── outbound: none
 │  ai/model3  dose agent (SAC) │
 └──────────────────────────────┘

 The Ramadan page also calls api.aladhan.com directly from the browser for prayer times.
```

## Folders

```
GlucoTwin/
├── backend/
│   ├── app/
│   │   ├── main.py          creates the app, CORS, registers routers, creates tables
│   │   ├── config.py        reads backend/.env (pydantic-settings)
│   │   ├── database.py      SQLAlchemy engine and session
│   │   ├── models/          tables: Doctor, Patient, GlucoseReading, InsulinDose
│   │   ├── schemas/         request and response shapes (Pydantic)
│   │   ├── routes/          auth, glucose, glucose_sac, insulin, predict
│   │   └── utils/           password hashing, JWT, the testing-only dev login
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/           one folder per page
│       ├── components/      layout, glucose widgets, shared UI, brand, settings
│       ├── context/         auth, settings, current patient, glucose data
│       ├── services/api.ts  every backend call
│       ├── lib/             glucose ranges, units, Hijri dates, prayer times, zellige patterns
│       └── i18n/            Arabic, French and English strings
├── ai/
│   ├── model1/              glucose forecast
│   ├── model2/weights/      meal-scanner weights (the code is in backend/app/routes/predict.py)
│   └── model3/              insulin-dose agent
└── docs/
```

## Data model

All glucose values are stored in **mg/dL**. The frontend converts to g/L for display only.

| Table | Main columns |
|---|---|
| `doctors` | email, full_name, hashed_password, specialty, hospital, phone, invite_code |
| `patients` | email, full_name, hashed_password, age, weight_kg, diabetes_type, insulin_ratio, sensitivity, target_glucose, is_ramadan_mode, doctor_id |
| `glucose_readings` | patient_id, glucose_value (40–400 mg/dL), recorded_at |
| `insulin_doses` | patient_id, dose_amount (units), dose_type (`bolus`, `correction`, `basal`), current_glucose, carbs_intake, is_recommended, notes, recorded_at |

A patient belongs to at most one doctor (`patients.doctor_id`). The link is made when the patient enters the doctor's invite code, at sign-up or later from their profile. A doctor can create a new code, which stops the old one working.

There are no migrations: `main.py` calls `Base.metadata.create_all()` at startup, which creates missing tables but doesn't change existing ones.

## Authentication

- `POST /auth/login` takes an email and password as form fields and returns a JWT signed with `SECRET_KEY`. The token carries the user's id and role (`doctor` or `patient`).
- The frontend stores the token in `localStorage` and sends it as `Authorization: Bearer <token>`.
- Routes check the role. A doctor can read a linked patient's data through the `/{patient_id}` routes; a patient only reaches their own data through the `/me` routes.
- The testing-only switch `AUTH_DISABLED` is described in [setup.md](setup.md#testing-without-logging-in).

## Request flow: logging a reading

1. The patient submits the Log reading dialog. If they use g/L, the value is converted to mg/dL first.
2. `POST /glucose/log` checks the token, validates the value (40–400 mg/dL) and inserts a row.
3. The frontend's glucose data context refetches the history, and every page showing glucose updates.

## Request flow: the forecast

1. The dashboard takes the last 48 readings. Below 48, it shows how many more are needed.
2. It calls `POST /glucose/predict/glucose` with 48-step histories of glucose, insulin, carbs and activity, plus timestamps. Carbs and activity are sent as zeros, because the app doesn't record them.
3. Model 1 returns a 48-step curve (8 hours at 10-minute steps), the peak and lowest points, and a risk level.

## Frontend state

| Context | Holds |
|---|---|
| `AuthContext` | The logged-in user and token |
| `SettingsContext` | Language, glucose unit and city, saved in `localStorage` under `glucotwin.settings` |
| `CurrentPatientContext` | For doctors, which patient they're viewing |
| `GlucoseDataContext` | The current patient's readings, shared by every page |

Pages load on demand (`React.lazy`), so the first download only includes what the opening page needs. The public home page's 3D molecule loads separately, after its text has appeared.
