# API reference

The backend serves interactive docs at http://localhost:8000/docs, generated from the code. This page is a map of the endpoints and how the app uses them.

- Base URL: `http://localhost:8000` locally (`VITE_API_URL` in the frontend).
- Authentication: `Authorization: Bearer <token>` from `POST /auth/login`, unless noted.
- Glucose values are always in **mg/dL**.
- Times are ISO 8601, for example `2026-12-19T12:46:00Z`.

## Authentication and profiles

| Method | Path | Who | Body / params | Returns |
|---|---|---|---|---|
| POST | `/auth/doctor/register` | anyone | JSON: `email`, `password`, `full_name`, optional `specialty`, `hospital`, `phone` | the doctor |
| POST | `/auth/patient/register` | anyone | JSON: `email`, `password`, `full_name`, optional `age`, `weight_kg`, `diabetes_type`, `doctor_invite_code` | the patient |
| POST | `/auth/login` | anyone | **form** fields `username` (the email) and `password` | `access_token`, `token_type`, `role`, `user_id`, `full_name` |
| POST | `/auth/dev-login?role=patient` | anyone, **testing only** | `role`: `patient` or `doctor` | a token for the dev user; 404 unless `AUTH_DISABLED=true` |
| GET | `/auth/doctor/me` | doctor | | the doctor's profile |
| GET | `/auth/doctor/invite-code` | doctor | | the current invite code |
| POST | `/auth/doctor/regenerate-code` | doctor | | a new invite code; the old one stops working |
| GET | `/auth/doctor/patients` | doctor | | the linked patients |
| GET | `/auth/patient/me` | patient | | the patient's profile and insulin settings |
| PUT | `/auth/patient/me` | patient | JSON: any of `full_name`, `age`, `weight_kg`, `diabetes_type`, `insulin_ratio`, `sensitivity`, `target_glucose`, `is_ramadan_mode` | the updated profile |
| POST | `/auth/patient/link-doctor?invite_code=AB12CD` | patient | `invite_code` as a query parameter | a confirmation message; 409 if you're already linked |
| GET | `/auth/patient/my-doctor` | patient | | the linked doctor's public details |

## Glucose readings

| Method | Path | Who | Body / params | Returns |
|---|---|---|---|---|
| POST | `/glucose/log` | patient | JSON: `glucose_value` (40–400), `recorded_at` | the saved reading |
| GET | `/glucose/history/me` | patient | | the patient's readings |
| GET | `/glucose/latest/me` | patient | | the most recent reading; 404 if there are none |
| GET | `/glucose/history/{patient_id}` | doctor | | a linked patient's readings; 404 if the patient isn't linked to you |
| GET | `/glucose/latest/{patient_id}` | doctor | | a linked patient's most recent reading |

A reading looks like this:

```json
{ "id": 12, "patient_id": 3, "glucose_value": 142, "recorded_at": "2026-12-19T12:46:00Z", "created_at": "2026-12-19T12:46:03Z" }
```

## Insulin doses

| Method | Path | Who | Body / params | Returns |
|---|---|---|---|---|
| POST | `/insulin/log` | patient | JSON: `dose_amount`, `dose_type` (`bolus`, `correction` or `basal`), `recorded_at`, optional `current_glucose`, `carbs_intake`, `notes`, `is_recommended` | the saved dose |
| GET | `/insulin/history/me` | patient | | the patient's doses |
| GET | `/insulin/history/{patient_id}` | doctor | | a linked patient's doses |
| GET | `/insulin/stats/me` | patient | | totals and averages |
| GET | `/insulin/daily-summary/me` | patient | | per-day totals |
| GET | `/insulin/daily-summary/{patient_id}` | doctor | | per-day totals for a linked patient |
| GET | `/insulin/debug/all-doses` | | | a leftover debugging route; remove it before deploying |

## AI models

### Glucose forecast (model 1)

`POST /glucose/predict/glucose`

Every list must have exactly 48 values, oldest first, at 10-minute intervals:

```json
{
  "glucose_history":  [118, 121, "... 48 values in mg/dL"],
  "insulin_history":  [0, 0, "... units"],
  "carbs_history":    [0, 0, "... grams"],
  "activity_history": [0, 0, "..."],
  "timestamps":       ["2026-12-19T04:50:00Z", "... 48 ISO times"]
}
```

Returns the next 8 hours:

```json
{
  "glucose_curve": ["... 48 values in mg/dL"],
  "peak_glucose": 186.2, "peak_time_hours": 2.5,
  "nadir_glucose": 104.8, "nadir_time_hours": 7.2,
  "confidence_interval": 18.4,
  "risk_score": 0.31, "risk_level": "warning"
}
```

`risk_level` is `safe`, `warning` or `danger`, based on the forecast curve.

### Insulin dose (model 3)

`POST /glucose/predict/sac-dose?current_glucose=180&carbs_intake=45`

`carbs_intake` defaults to 0. Returns:

```json
{ "recommended_dose": 3.4, "raw_dose": 3.4, "blocked": false, "current_glucose": 180, "carbs_intake": 45 }
```

`blocked` is `true`, with a dose of 0, when glucose is below 90 mg/dL. **This model is experimental**; see [ai-models.md](ai-models.md#model-3-insulin-dose).

### Meal scanner (model 2)

`POST /predict`, multipart form, no token needed:

| Field | Value |
|---|---|
| `file` | the photo (JPG, PNG or WebP) |
| `food_type` | `global` for the 101 international dishes, `algerian` for those plus 7 Algerian dishes |

Returns:

```json
{ "food_name": "couscous", "confidence": 0.9132, "food_type": "algerian" }
```

## Health check

`GET /health` returns `{"status": "ok"}` when the server is up.

## Errors

Errors use FastAPI's usual shape, `{"detail": "..."}`:

| Status | Meaning |
|---|---|
| 400 | A bad value, such as an unknown `food_type` |
| 401 | Missing, invalid or expired token |
| 403 | The wrong role for this route |
| 404 | Not found, or a patient who isn't linked to you |
| 409 | A conflict, such as linking to a second doctor |
| 422 | The body didn't match the expected shape; `detail` lists the fields |
| 500 | A model failed; `detail` says which |
