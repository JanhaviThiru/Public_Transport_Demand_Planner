"""Vercel-compatible Flask API for the trained MobilityIQ prototype."""
import json
import gzip
import os
import re
import csv
import bisect
from datetime import datetime, timedelta
from functools import lru_cache
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

ROOT = Path(__file__).resolve().parents[1]
app = Flask(__name__, static_folder=str(ROOT / "static"), static_url_path="")
META = json.loads((ROOT / "results/metrics.json").read_text())
ROWS = []
with (ROOT / "data/processed/clean_hourly.csv").open(newline="", encoding="utf-8") as source:
    for row in csv.DictReader(source):
        ts = datetime.fromisoformat(row["ts"].replace("Z", "+00:00").replace(" UTC", ""))
        ROWS.append((row["Station"], ts, float(row["Ridership"])))
STATIONS = sorted({row[0] for row in ROWS})
STATION_CODES = {station: index for index, station in enumerate(STATIONS)}
HIST = {(station, ts): ridership for station, ts, ridership in ROWS}

BUNDLE = None


def get_bundle():
    global BUNDLE
    if BUNDLE is None:
        path = ROOT / "models/bundle.json.gz"
        if not path.exists():
            raise RuntimeError("Exported model bundle is missing.")
        with gzip.open(path, "rt", encoding="utf-8") as source:
            BUNDLE = json.load(source)
    return BUNDLE

train = [row for row in ROWS if row[1].date() <= datetime(2025, 9, 10).date()]
profile_totals = {}
profile_counts = {}
for station, ts, ridership in train:
    key = (station, int(ts.weekday() >= 5), ts.hour)
    profile_totals[key] = profile_totals.get(key, 0.0) + ridership
    profile_counts[key] = profile_counts.get(key, 0) + 1
profile = {key: total / profile_counts[key] for key, total in profile_totals.items()}

thresholds = {}
operating_values = {station: [] for station in STATIONS}
for station, ts, ridership in train:
    if ts.hour >= 5:
        operating_values[station].append(ridership)
for station in STATIONS:
    values = sorted(operating_values[station])
    thresholds[station] = [
        float(values[int((len(values) - 1) * q)])
        for q in (0.5, 0.75, 0.9)
    ]


class BadInput(ValueError):
    pass


@app.errorhandler(BadInput)
def bad(error):
    return jsonify(error=str(error)), 400


def parse(args):
    station = args.get("station", "")
    if station not in STATIONS:
        raise BadInput(f"Unknown station '{station}'.")
    date_text = args.get("date", "")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date_text):
        raise BadInput("Date must be YYYY-MM-DD.")
    try:
        datetime.strptime(date_text, "%Y-%m-%d")
    except ValueError:
        raise BadInput("Invalid calendar date.")
    model = args.get("model", "Random Forest")
    if model not in ("Historical baseline", "Random Forest", "XGBoost"):
        raise BadInput(f"Unknown model '{model}'.")
    return station, date_text, model


def profile_value(station, ts):
    weekend = ts.weekday() >= 5
    key = f"{station}|{int(weekend)}|{ts.hour}"
    return max(0.0, float(get_bundle()["profile"].get(key, profile.get((station, int(weekend), ts.hour), 0.0))))


def lag_value(station, ts, hours):
    return HIST.get((station, ts - timedelta(hours=hours)))


def level_idx(value, station):
    station_thresholds = get_bundle()["thresholds"]
    station_thresholds = station_thresholds.get(station, thresholds[station])
    return sum(value > threshold for threshold in station_thresholds)


def recommend(station, prediction, low, high):
    point_level = level_idx(prediction, station)
    upper_level = level_idx(high, station)
    final_level = min(max(point_level, upper_level), point_level + 1)
    levels = ["Low", "Medium", "High", "Very high"]
    actions = [
        "Normal or low service",
        "Normal service",
        "Increase service frequency",
        "Consider additional service",
    ]
    monitor = final_level > point_level
    return {
        "point_level": levels[point_level],
        "upper_level": levels[upper_level],
        "level": levels[final_level],
        "level_idx": final_level,
        "action": actions[final_level],
        "monitor": monitor,
        "note": "Upper bound crosses a higher threshold - monitor uncertainty." if monitor else "",
    }


def predict_forest(nodes_by_tree, features):
    total = 0.0
    for nodes in nodes_by_tree:
        node_index = 0
        while nodes[node_index]["l"] != nodes[node_index]["r"]:
            node = nodes[node_index]
            node_index = node["l"] if features[node["f"]] <= node["t"] else node["r"]
        total += nodes[node_index]["v"]
    return total / len(nodes_by_tree) if nodes_by_tree else 0.0


def predict_xgb(trees, features, base_score=0.5):
    def walk(node):
        if "leaf" in node:
            return float(node["leaf"])
        split = str(node["split"])
        feature_index = int(split[1:]) if split.startswith("f") else int(split)
        value = features[feature_index]
        child_id = int(node["yes"] if value < float(node["split_condition"]) else node["no"])
        child = next(child for child in node["children"] if int(child["nodeid"]) == child_id)
        return walk(child)

    total = base_score
    for tree in trees:
        total += walk(tree)
    return total


def predict_row(station, ts, model):
    baseline = profile_value(station, ts)
    lags = {hours: lag_value(station, ts, hours) for hours in (1, 2, 3, 24, 168)}
    available = [value for value in lags.values() if value is not None]

    if model == "Historical baseline":
        prediction = baseline
    else:
        bundle = get_bundle()
        hour = ts.hour
        dow = ts.weekday()
        is_weekend = int(dow >= 5)
        lag_1 = lags[1] if lags[1] is not None else profile_value(station, ts - timedelta(hours=1))
        lag_2 = lags[2] if lags[2] is not None else profile_value(station, ts - timedelta(hours=2))
        lag_3 = lags[3] if lags[3] is not None else profile_value(station, ts - timedelta(hours=3))
        lag_24 = lags[24] if lags[24] is not None else profile_value(station, ts - timedelta(hours=24))
        lag_168 = lags[168] if lags[168] is not None else profile_value(station, ts - timedelta(hours=168))
        features = [[
            STATION_CODES.get(station, -1),
            hour,
            dow,
            is_weekend,
            int(dow < 5 and hour in (7, 8, 9, 10, 17, 18, 19, 20)),
            int(ts.strftime("%Y-%m-%d") in ("2025-08-15",)),
            lag_1,
            lag_2,
            lag_3,
            (lag_1 + lag_2 + lag_3) / 3,
            lag_24,
            lag_168,
            baseline,
        ]]
        features = features[0]
        if model == "Random Forest":
            prediction = max(0.0, predict_forest(bundle["forest"], features))
        else:
            prediction = max(0.0, predict_xgb(
                bundle["xgboost"],
                features,
                bundle.get("xgboost_base_score", 0.5),
            ))

        margins = bundle["margins"][model]
        edges = margins["edges"]
        margin_values = margins["margins"]
        bin_index = bisect.bisect_right(edges, prediction)
        margin = float(margin_values[min(bin_index, len(margin_values) - 1)])
        low = max(0.0, prediction - margin)
        high = prediction + margin

    if model == "Historical baseline":
        margin = max(82.0, prediction * 0.15)
        low = max(0.0, prediction - margin)
        high = prediction + margin

    actual = int(HIST[(station, ts)]) if (station, ts) in HIST else None

    result = {
        "station": station,
        "hour": ts.hour,
        "pred": round(prediction),
        "low": round(low),
        "high": round(high),
        "baseline": round(baseline),
        "actual": actual,
        "thresholds": [round(value) for value in get_bundle()["thresholds"][station]],
        "history_used": bool(available),
        "model": model,
    }
    result.update(recommend(station, prediction, low, high))
    return result


@app.get("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.get("/api/meta")
def meta():
    dates = [ts.date() for _, ts, _ in ROWS]
    final_model = get_bundle()["final"]
    return jsonify(
        stations=STATIONS,
        models=["Historical baseline", "Random Forest", "XGBoost"],
        final=final_model,
        prediction_note=(
            "Vercel predictions use the trained, serialized Random Forest or XGBoost model "
            "when a lagged value is available, with the historical profile used to fill gaps."
        ),
        metrics=META,
        date_min=str(min(dates)),
        date_max=str(max(dates)),
        missing=["2025-08-%02d" % day for day in range(19, 32)],
    )


@app.get("/api/analysis")
def analysis():
    path = ROOT / "results/analysis.json"
    if not path.exists():
        return jsonify(error="Run analysis.py first."), 404
    return jsonify(json.loads(path.read_text()))


@app.get("/api/predict")
def predict():
    station, date_text, model = parse(request.args)
    try:
        hour = int(request.args.get("hour", ""))
    except (TypeError, ValueError):
        raise BadInput("Hour must be an integer 0-23.")
    if not 0 <= hour <= 23:
        raise BadInput("Hour must be between 0 and 23.")
    ts = datetime.strptime(date_text, "%Y-%m-%d") + timedelta(hours=hour)
    return jsonify(predict_row(station, ts, model))


@app.get("/api/day")
def day():
    station, date_text, model = parse(request.args)
    return jsonify(day_cached(station, date_text, model))


@lru_cache(maxsize=512)
def day_cached(station, date_text, model):
    start = datetime.strptime(date_text, "%Y-%m-%d")
    return [
        predict_row(station, start + timedelta(hours=hour), model)
        for hour in range(24)
    ]


@app.get("/api/network")
def network():
    _, date_text, model = parse({**request.args, "station": STATIONS[0]})
    try:
        hour = int(request.args.get("hour", ""))
    except (TypeError, ValueError):
        raise BadInput("Hour must be an integer 0-23.")
    if not 0 <= hour <= 23:
        raise BadInput("Hour must be between 0 and 23.")
    ts = datetime.strptime(date_text, "%Y-%m-%d") + timedelta(hours=hour)
    rows = sorted(
        (predict_row(station, ts, model) for station in STATIONS),
        key=lambda row: -row["high"],
    )
    return jsonify(rows[:12])


if __name__ == "__main__":
    app.run(
        host=os.getenv("FLASK_HOST", "0.0.0.0"),
        port=int(os.getenv("FLASK_PORT", "5000")),
        debug=os.getenv("FLASK_DEBUG", "0") == "1",
    )
