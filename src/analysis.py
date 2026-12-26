"""Worked examples + sensitivity analysis (thresholds x range quantile) on the chronological test set."""
import json, joblib, numpy as np, pandas as pd
from core import *
from train import ROOT, TRAIN_END, VAL_END

B = joblib.load(ROOT / "models/bundle.joblib")
df = pd.read_parquet(ROOT / "data/processed/clean_hourly.parquet")
day = df.ts.dt.strftime("%Y-%m-%d")
tr, va, te = df[day <= TRAIN_END], df[(day > TRAIN_END) & (day <= VAL_END)], df[day > VAL_END].reset_index(drop=True)
hist = df.set_index(["Station", "ts"]).Ridership
m = B["models"][B["final"]]
pv = np.clip(m.predict(build_features(va, hist, B["profile"], B["stations"])), 0, None)
pt = np.clip(m.predict(build_features(te, hist, B["profile"], B["stations"])), 0, None)
yv, yt, st = va.Ridership.values, te.Ridership.values, te.Station.values

def lv(vals, stations, T):
    return np.array([level_of(v, T[s]) for v, s in zip(vals, stations)])

def thresholds(qs):
    t = tr[tr.ts.dt.hour >= 5]
    return {s: g.Ridership.quantile(list(qs)).tolist() for s, g in t.groupby("Station")}

sens = []
for qs in [(.4, .7, .85), (.5, .75, .9), (.6, .8, .95)]:
    T = thresholds(qs); act = lv(yt, st, T); hm = act >= 2
    for q in [0.7, 0.8, 0.9]:
        mg = fit_margins(pv, yv, q=q); lo, hi = apply_range(pt, mg)
        rec = np.array([recommend(p, l, h, T[s])["level_idx"] for p, l, h, s in zip(pt, lo, hi, st)])
        sens.append({"thresholds": f"P{int(qs[0]*100)}/P{int(qs[1]*100)}/P{int(qs[2]*100)}", "range_q": q,
                     "coverage_pct": float(((yt >= lo) & (yt <= hi)).mean() * 100), "avg_width": float((hi - lo).mean()),
                     "agreement_pct": float((rec == act).mean() * 100),
                     "high_demand_missed_pct": float((rec[hm] < act[hm]).mean() * 100)})

lo, hi = apply_range(pt, B["margins"][B["final"]])
T = B["thresholds"]; rows = []
for i in range(len(te)):
    r = recommend(pt[i], lo[i], hi[i], T[st[i]]); a = level_of(yt[i], T[st[i]])
    rows.append((i, r, a))
rng = np.random.default_rng(7); ex = []
def pick(cond, label):
    c = [x for x in rows if cond(x)]
    if not c: return
    i, r, a = c[rng.integers(len(c))]
    ex.append({"case": label, "station": st[i], "time": str(te.ts[i]), "pred": round(float(pt[i])), "low": round(float(lo[i])),
               "high": round(float(hi[i])), "actual": int(yt[i]), "thresholds": [round(x) for x in T[st[i]]],
               "recommended": r["level"], "action": r["action"], "monitor": r["monitor"], "actual_level": LEVELS[a],
               "in_range": bool(lo[i] <= yt[i] <= hi[i])})
pick(lambda x: x[1]["level_idx"] == 0 and x[2] == 0, "Quiet period, correctly low")
pick(lambda x: x[1]["level_idx"] == 1 and x[2] == 1, "Ordinary demand, normal service")
pick(lambda x: x[1]["level_idx"] == 2 and not x[1]["monitor"] and x[2] == 2, "Rising demand, increase frequency")
pick(lambda x: x[1]["level_idx"] == 3 and x[2] == 3, "Peak surge, additional service")
pick(lambda x: x[1]["monitor"] and x[2] > x[1]["level_idx"] - 1, "Upper bound raised the level (monitor)")
pick(lambda x: x[2] - x[1]["level_idx"] >= 1, "Failure case: demand under-recommended")
(ROOT / "results/analysis.json").write_text(json.dumps({"examples": ex, "sensitivity": sens}, indent=1))
print(len(ex), "examples;", len(sens), "scenarios")
for s in sens: print(s)
