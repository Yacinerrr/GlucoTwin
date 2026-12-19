# AI models

GlucoTwin uses three models. All three load when the backend starts and run on the CPU unless PyTorch finds a GPU.

| | Model 1: forecast | Model 2: meal scanner | Model 3: insulin dose |
|---|---|---|---|
| Question it answers | Where will my glucose be over the next 8 hours? | What dish is in this photo? | How much insulin should I take now? |
| Technique | LSTM | EfficientNet-B0 image classifier | Soft Actor-Critic reinforcement learning |
| Library | PyTorch | PyTorch + timm | Stable-Baselines3 + Gymnasium |
| Code | `ai/model1/` | `backend/app/routes/predict.py` | `ai/model3/` |
| Weights | `ai/saved_models/`, `ai/data/processed/scalers/` (not in git) | `ai/model2/weights/` (not in git) | `ai/model3/models_sac/best/best_model.zip` (in git) |
| Endpoint | `POST /glucose/predict/glucose` | `POST /predict` | `POST /glucose/predict/sac-dose` |
| Status | Works | Works | **Experimental; don't use for real doses** |

Request and response shapes are in [api.md](api.md#ai-models).

## Model 1: glucose forecast

**Input:** the last 48 time steps at 10-minute intervals (8 hours) of seven features:

| Feature | Notes |
|---|---|
| `glucose` | mg/dL |
| `glucose_diff` | change since the previous step, computed from glucose |
| `insulin` | units |
| `carbs` | grams |
| `activity` | activity level |
| `hour_sin`, `hour_cos` | time of day, computed from the timestamps |

Each feature is scaled with the scaler saved during preprocessing (`ai/data/processed/scalers/*.pkl`).

**Output:** the next 48 steps (8 hours) of glucose. The backend adds the peak and lowest points and a risk level (`safe`, `warning` or `danger`).

**Training data:** synthetic, from `generate_realistic_data.py`, which simulates days of glucose with meals, insulin and activity. The model hasn't been validated on real patient data.

**In the app:** the forecast appears on Today once a patient has 48 readings. The app sends zeros for carbs and activity, which it doesn't record yet, so forecasts don't account for meals.

## Model 2: meal scanner

Two EfficientNet-B0 classifiers, chosen by the `food_type` field:

| `food_type` | Weights file | Classes |
|---|---|---|
| `global` | `food_model_final.pth` | the 101 dishes of the Food-101 dataset |
| `algerian` | `food_model_algerian_v3.pth` | the same 101, plus 7 Algerian dishes |

Images are resized and normalized the ImageNet way, then the top class and its probability are returned. The app describes the probability as a confident, likely or uncertain match.

The scanner names the dish but doesn't estimate portion size or carbs; the patient enters those.

The training code for model 2 isn't in this repository, only the weights.

## Model 3: insulin dose

A Soft Actor-Critic agent trained in `glucose_env.py`, a simulated type 1 diabetes patient. Each step it sees recent glucose (the last 12 readings), the current reading and the carbs about to be eaten, and chooses a dose.

A safety layer then:
- returns 0 and `blocked: true` when glucose is below 90 mg/dL;
- otherwise clips the dose to 0–15 units.

### Why it's experimental

The agent was trained with `VecNormalize`, which rescales its inputs, but the saved normalization statistics (`final_vecnormalize.pkl`) were never committed. Inference feeds it raw values instead, so its doses may be miscalibrated. In evaluation with `test_sac_model.py`, about **18%** of simulated readings fell below 70 mg/dL, against the project's own target of under 5%.

To fix it, retrain with `train_sac.py` and keep `final_vecnormalize.pkl`, then load it in `inference.py`.

The app shows the suggestion with an "experimental" label and never logs a dose without the patient confirming it.

## Scripts

### Model 1

Run as modules **from the repository root**, with the backend's Python:

```powershell
backend\.venv\Scripts\python.exe -m ai.model1.generate_realistic_data   # synthetic data into ai/data/raw
backend\.venv\Scripts\python.exe -m ai.model1.preprocess                # features and scalers
backend\.venv\Scripts\python.exe -m ai.model1.train                     # writes ai/saved_models/glucose_lstm.pt
backend\.venv\Scripts\python.exe -m ai.model1.evaluate
backend\.venv\Scripts\python.exe -m ai.model1.test_dataset
backend\.venv\Scripts\python.exe -m ai.model1.test_model
backend\.venv\Scripts\python.exe -m ai.model1.test_inference
```

Training settings (window, horizon, batch size, learning rate, epochs) are in `ai/model1/config.py`.

### Model 3

Run **from `ai/model3/`**:

```powershell
cd ai\model3
..\..\backend\.venv\Scripts\python.exe test_sac_model.py --episodes 5
..\..\backend\.venv\Scripts\python.exe test_scenarios.py
..\..\backend\.venv\Scripts\python.exe train_sac.py
```

`streamlit_test.py` is an interactive demo. It and TensorBoard need packages that aren't in `requirements.txt`:

```powershell
backend\.venv\Scripts\python.exe -m pip install streamlit tensorboard
```

More on model 3's training is in [ai/model3/README.md](../ai/model3/README.md).
