# MobilityIQ
**Transit demand prediction and decision support**

Research prototype: **historical ridership -> demand prediction -> expected range -> service recommendation**.
The evaluation uses the BMRCL hourly station ridership dataset, compiled by Vonter and released under ODbL-1.0.

## Run locally

Install the lightweight API dependencies and start Flask:

```powershell
python -m pip install -r requirements.txt
python src/app.py
```

Open http://localhost:5000. The API provides `/api/meta`, `/api/predict`, `/api/day`, `/api/network`, and `/api/analysis`.
The deployed predictor loads the exported tree models from `models/bundle.json.gz` and historical records from
`data/processed/clean_hourly.csv`. It runs the Historical baseline, Random Forest, and XGBoost without loading the
large training libraries in the web function.

## Train and export models

Training requires the full ML dependencies:

```powershell
python -m pip install -r requirements-train.txt
python src/train.py
python src/analysis.py
```

`src/train.py` rebuilds the processed data, fits and evaluates the Random Forest and XGBoost models, writes
`models/bundle.json.gz` for lightweight inference, and updates `results/metrics.json`. The chronological test set is
kept separate from model selection. `src/analysis.py` writes worked examples and sensitivity results to
`results/analysis.json`.

Run API tests from the project root:

```powershell
python -m unittest discover -s tests -v
```

## Frontend

The React/Vite dashboard is in `frontend/`. Build the Vercel output with:

```powershell
npm run build
```

For frontend development, use `npm --prefix frontend run dev`. The Vite server proxies `/api` to Flask on port 5000.
The production dashboard is generated into `dist/`; `static/` is the generated dashboard served by Flask locally.

## Deployment

Vercel builds the frontend and serves Flask from `api/index.py`. `requirements.txt` intentionally contains only the
small runtime dependency; `requirements-train.txt` contains the larger training stack. The function includes the
CSV dataset, compressed tree bundle, metrics, and analysis results.

## Method and limitations

- Target: ridership for one station and hour. Features use lagged counts (1/2/3/24/168 hours), weekday/time,
  peak/holiday flags, and a historical profile. Missing lag values fall back to the training-period profile.
- Prediction intervals use validation residuals grouped by predicted-demand bin. They are empirical, not guarantees.
- Service levels use station-specific historical P50/P75/P90 values because capacity figures are unavailable.
- Data contains 48 days, with no records for 19-31 August 2025; weather and traffic are not modeled.
- Forecasts are decision support, not operational instructions. Actual future accuracy is not guaranteed.
