"""Chronological split -> baseline / Random Forest / XGBoost -> range -> recommendation evaluation."""
import json, itertools, numpy as np, pandas as pd
from pathlib import Path
from sklearn.ensemble import RandomForestRegressor
from xgboost import XGBRegressor
from core import *

ROOT = Path(__file__).resolve().parents[1]
SEED = 42
TRAIN_END, VAL_END = "2025-09-10", "2025-09-20"   # test = 2025-09-21 .. 2025-09-30 (touched once)


def metrics(a, p):
    a, p = np.asarray(a, float), np.asarray(p, float)
    d = np.abs(a) + np.abs(p)
    smape = np.where(d == 0, 0, 2 * np.abs(a - p) / np.where(d == 0, 1, d)).mean() * 100
    return {"MAE": float(np.abs(a - p).mean()), "RMSE": float(np.sqrt(((a - p) ** 2).mean())), "sMAPE": float(smape)}


def export_bundle(models, final, margins, thresholds, profile, stations):
    export = {
        "final": final,
        "margins": margins,
        "thresholds": {station: values for station, values in thresholds.items()},
        "profile": {
            f"{station}|{weekend}|{hour}": float(value)
            for (station, weekend, hour), value in profile.items()
        },
        "stations": stations,
        "forest": {},
        "xgboost": {},
        "xgboost_base_score": 0.0,
    }

    if "Random Forest" in models:
        forest = []
        for estimator in models["Random Forest"].estimators_:
            tree = estimator.tree_
            nodes = []
            for i in range(tree.node_count):
                nodes.append({
                    "f": int(tree.feature[i]),
                    "t": float(tree.threshold[i]),
                    "v": float(tree.value[i][0][0]),
                    "l": int(tree.children_left[i]),
                    "r": int(tree.children_right[i]),
                })
            forest.append(nodes)
        export["forest"] = forest

    if "XGBoost" in models:
        import tempfile
        with tempfile.NamedTemporaryFile(suffix=".json", delete=False) as tmp:
            tmp_path = tmp.name
        models["XGBoost"].get_booster().dump_model(tmp_path, with_stats=False, dump_format="json")
        with open(tmp_path, "r", encoding="utf-8") as source:
            saved = json.load(source)
        Path(tmp_path).unlink()
        export["xgboost"] = saved["trees"] if isinstance(saved, dict) and "trees" in saved else saved
        model_path = tmp_path + ".model.json"
        models["XGBoost"].get_booster().save_model(model_path)
        with open(model_path, "r", encoding="utf-8") as source:
            native_model = json.load(source)
        base_text = native_model["learner"]["learner_model_param"]["base_score"]
        export["xgboost_base_score"] = float(base_text.strip("[]"))
        Path(model_path).unlink()

    import gzip
    path = ROOT / "models/bundle.json.gz"
    with gzip.open(path, "wt", encoding="utf-8", compresslevel=9) as output:
        json.dump(export, output, separators=(",", ":"))


def main():
    df = load_clean(ROOT / "data/raw/station-hourly.parquet")
    (ROOT / "data/processed").mkdir(exist_ok=True)
    df.to_parquet(ROOT / "data/processed/clean_hourly.parquet")
    stations = sorted(df.Station.unique())
    day = df.ts.dt.strftime("%Y-%m-%d")
    tr, va, te = df[day <= TRAIN_END], df[(day > TRAIN_END) & (day <= VAL_END)], df[day > VAL_END]
    prof = make_profile(tr)
    hist = df.set_index(["Station", "ts"]).Ridership
    F = {n: build_features(d, hist, prof, stations).to_numpy(dtype=float)
         for n, d in [("tr", tr), ("va", va), ("te", te)]}
    y = {"tr": tr.Ridership.values, "va": va.Ridership.values, "te": te.Ridership.values}

    grids = {"Random Forest": (lambda **k: RandomForestRegressor(n_estimators=200, random_state=SEED, n_jobs=-1, **k),
                               {"max_depth": [12, 20], "min_samples_leaf": [2, 5]}),
             "XGBoost": (lambda **k: XGBRegressor(n_estimators=400, random_state=SEED, n_jobs=-1, **k),
                         {"max_depth": [4, 6], "learning_rate": [0.05, 0.1]})}
    models, params = {}, {}
    val_pred = {"Historical baseline": prof_vals(va, prof)}
    test_pred = {"Historical baseline": prof_vals(te, prof)}
    for name, (mk, grid) in grids.items():
        best = None
        for vals in itertools.product(*grid.values()):
            kw = dict(zip(grid, vals)); m = mk(**kw).fit(F["tr"], y["tr"])
            mae = metrics(y["va"], m.predict(F["va"]))["MAE"]
            if best is None or mae < best[0]: best = (mae, kw, m)
        models[name], params[name] = best[2], best[1]
        val_pred[name] = np.clip(best[2].predict(F["va"]), 0, None)
        test_pred[name] = np.clip(best[2].predict(F["te"]), 0, None)
        print(name, best[1], "val MAE %.1f" % best[0])

    val_tbl = {n: metrics(y["va"], p) for n, p in val_pred.items()}
    final = min(models, key=lambda n: val_tbl[n]["MAE"])    # chosen on VALIDATION only
    margins = {n: fit_margins(val_pred[n], y["va"]) for n in models}
    th = fit_thresholds(tr)

    base_mae = metrics(y["te"], test_pred["Historical baseline"])["MAE"]
    peak = F["te"][:, 4] == 1
    table = {}
    for n, p in test_pred.items():
        r = metrics(y["te"], p); r["MAE_improvement_pct"] = (1 - r["MAE"] / base_mae) * 100
        r["MAE_peak"], r["MAE_offpeak"] = metrics(y["te"][peak], p[peak])["MAE"], metrics(y["te"][~peak], p[~peak])["MAE"]
        table[n] = r
    lo, hi = apply_range(test_pred[final], margins[final])
    cov = float(((y["te"] >= lo) & (y["te"] <= hi)).mean())
    st = te.Station.values
    act = np.array([level_of(a, th[s]) for a, s in zip(y["te"], st)])
    rec = np.array([recommend(p, l, h, th[s])["level_idx"] for p, l, h, s in zip(test_pred[final], lo, hi, st)])
    pt = np.array([level_of(p, th[s]) for p, s in zip(test_pred[final], st)])
    hm = act >= 2
    rec_eval = {"agreement_pct": float((rec == act).mean() * 100),
                "within_one_level_pct": float((abs(rec - act) <= 1).mean() * 100),
                "high_demand_hours": int(hm.sum()),
                "high_demand_under_recommended_pct": float((rec[hm] < act[hm]).mean() * 100),
                "point_only_agreement_pct": float((pt == act).mean() * 100),
                "point_only_high_demand_under_pct": float((pt[hm] < act[hm]).mean() * 100)}
    err = pd.DataFrame({"h": F["te"][:, 1], "e": np.abs(y["te"] - test_pred[final])})
    imp = dict(sorted(zip(FEATURES, map(float, models[final].feature_importances_)), key=lambda x: -x[1]))

    export_bundle(models, final, margins, th, prof, stations)
    meta = {"split": {"train": [str(tr.ts.min().date()), TRAIN_END, len(tr)], "val": [str(va.ts.min().date()), VAL_END, len(va)],
                      "test": [str(te.ts.min().date()), str(te.ts.max().date()), len(te)]},
            "params": params, "validation": val_tbl, "test": table, "final_model": final,
            "range": {"quantile": 0.8, "coverage_pct": cov * 100, "avg_width": float((hi - lo).mean()), "margins": margins[final]},
            "recommendation": rec_eval, "mae_by_hour": err.groupby("h").e.mean().round(1).to_dict(), "importance": imp,
            "data": {"rows": len(df), "stations": len(stations), "first": str(df.ts.min().date()), "last": str(df.ts.max().date()),
                     "days": int(df.ts.dt.date.nunique()), "missing_range": "2025-08-19 to 2025-08-31 (13 days absent from source)"}}
    (ROOT / "results/metrics.json").write_text(json.dumps(meta, indent=2))
    print(json.dumps({k: meta[k] for k in ["final_model", "test", "range", "recommendation"]}, indent=1))


if __name__ == "__main__":
    main()
