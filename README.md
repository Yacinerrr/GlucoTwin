# GlucoTwin

A diabetes companion for Algerian patients and their doctors. Patients log glucose readings and insulin doses, see where each reading sits in their target range, get an 8-hour glucose forecast, scan a meal photo to identify the dish, and follow their fast safely during Ramadan. Doctors link to their patients and follow the same data.

> **Not a medical device.** GlucoTwin is a research prototype. Forecasts and dose suggestions are advisory and must not replace a care team's judgment.

## Features

**For patients**
- **Today:** the latest reading on a range band (70–180 mg/dL), a 24-hour chart, and the forecast once there's enough history.
- **Log a reading** from any page.
- **Meals:** take a photo and the scanner names the dish, from 101 international dishes or 7 Algerian dishes (couscous, chakhchoukha, rechta, tajine, lham lahlou and more).
- **Insulin:** a dose suggestion, dose history, and time in range.
- **Ramadan:** a countdown to iftar, suhur and iftar times filled from your wilaya or location, readings taken during the fast, and safety guidance.
- **Profile:** personal details, insulin settings, and a link to your doctor by invite code.

**For doctors**
- A patient list sorted by who needs attention, with each patient's data one click away.
- An invite code that patients enter to link to you.

**Made for Algeria**
- Arabic (right-to-left), French and English.
- Glucose in g/L, as Algerian labs write it, or in mg/dL.
- The Hijri date next to the Gregorian one.
- A zellige-inspired visual style.

## How it fits together

```
frontend/   React 19 + Vite + TypeScript + Tailwind  ──HTTP/JSON──▶  backend/   FastAPI + SQLAlchemy
                                                                         │
                                                                         ├── PostgreSQL (or SQLite locally)
                                                                         └── ai/  three models, loaded at startup
```

| Model | What it does | Technique |
|---|---|---|
| 1 | Forecasts glucose 8 hours ahead from the last 8 hours | LSTM (PyTorch) |
| 2 | Names the dish in a meal photo | EfficientNet-B0 (timm), two classifiers |
| 3 | Suggests an insulin dose | Soft Actor-Critic reinforcement learning (Stable-Baselines3) |

More detail: [docs/architecture.md](docs/architecture.md) and [docs/ai-models.md](docs/ai-models.md).

## Quick start

You need **Python 3.11**, **Node.js 20.19+ or 22.12+**, and the model weight files (they aren't in git; see [docs/setup.md](docs/setup.md#1-model-files)).

**Backend**, from the repository root:

```powershell
cd backend
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

Set `DATABASE_URL` and `SECRET_KEY` in `backend/.env` before starting. For local use, `DATABASE_URL=sqlite:///./glucotwin_dev.db` works without installing Postgres.

**Frontend**, in a second terminal:

```powershell
cd frontend
npm ci
copy .env.example .env
npm run dev
```

Open http://localhost:5173. The API's interactive docs are at http://localhost:8000/docs.

On macOS or Linux, use `python3.11`, `.venv/bin/python` and `cp` instead.

## Documentation

| Document | What's in it |
|---|---|
| [docs/setup.md](docs/setup.md) | Full setup, configuration, and testing without logging in |
| [docs/architecture.md](docs/architecture.md) | Folders, data flow, database tables, authentication |
| [docs/api.md](docs/api.md) | Every API endpoint |
| [docs/ai-models.md](docs/ai-models.md) | The three models: inputs, outputs, files, scripts, limitations |
| [docs/frontend.md](docs/frontend.md) | Pages, design system, languages, units and settings |
| [CHANGES.md](CHANGES.md) | What changed when the project was revived and redesigned |

## Project structure

```
GlucoTwin/
├── backend/        FastAPI app, the single Python requirements file, .env.example
├── frontend/       React app, .env.example
├── ai/
│   ├── model1/     glucose forecast: data, training, inference
│   ├── model2/     meal-scanner weights (you provide them)
│   └── model3/     insulin-dose agent: environment, training, evaluation
├── docs/           project documentation
└── CHANGES.md
```

## Known limitations

- **Dose suggestions are unreliable.** Model 3 was trained on normalized inputs, but the normalization file was never saved. In evaluation, 18% of readings fell below 70 mg/dL, against a target of under 5%. The app labels the suggestion as experimental.
- **The forecast ignores meals and activity.** The app doesn't record either, so it sends zero for both.
- **The meal scanner doesn't estimate carbs.** It names the dish; the patient enters the carbs.
- **Translations haven't been reviewed** by a native Arabic or French speaker.
- **No automated tests for the backend or frontend.** Model 1 and model 3 have their own test scripts.

## License

No license has been chosen yet. Until one is added, all rights are reserved by the authors.
