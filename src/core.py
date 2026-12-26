"""Shared logic: data cleaning, feature engineering, uncertainty range, service recommendation."""
import numpy as np, pandas as pd

HOLIDAYS = {"2025-08-15": "Independence Day"}  # only certain, documented dates; no fabricated data
LEVELS = ["Low", "Medium", "High", "Very high"]
ACTIONS = ["Normal or low service", "Normal service", "Increase service frequency", "Consider additional service"]
FEATURES = ["station_code", "hour", "dow", "is_weekend", "is_peak", "is_holiday",
            "lag_1h", "lag_2h", "lag_3h", "roll_3h", "lag_24h", "lag_168h", "profile"]


def load_clean(path):
    """Raw parquet -> cleaned hourly table (dedupe, non-negative counts, proper timestamp)."""
    df = pd.read_parquet(path).drop_duplicates(["Date", "Hour", "Station"])
    df["Ridership"] = df["Ridership"].clip(lower=0)
    df["ts"] = pd.to_datetime(df["Date"]) + pd.to_timedelta(df["Hour"], unit="h")
    return df.sort_values(["Station", "ts"]).reset_index(drop=True)[["Station", "ts", "Ridership"]]


def make_profile(train):
    """Training-period mean ridership per station x weekend-flag x hour (also the historical baseline)."""
    t = train.assign(w=(train.ts.dt.dayofweek >= 5).astype(int), h=train.ts.dt.hour)
    return t.groupby(["Station", "w", "h"]).Ridership.mean()


def prof_vals(rows, prof, off=0):
    idx = pd.MultiIndex.from_arrays([rows.Station, (rows.ts.dt.dayofweek >= 5).astype(int),
                                     (rows.ts.dt.hour - off) % 24])
    return prof.reindex(idx).fillna(0).to_numpy()


def build_features(rows, hist, prof, stations):
    """rows: Station, ts. hist: Series (Station, ts)->Ridership of KNOWN past data.
    Lags use only information available at prediction time; gaps fall back to the training profile."""
    X = pd.DataFrame(index=rows.index)
    X["station_code"] = rows.Station.map({s: i for i, s in enumerate(stations)}).fillna(-1).astype(int)
    X["hour"], X["dow"] = rows.ts.dt.hour, rows.ts.dt.dayofweek
    X["is_weekend"] = (X.dow >= 5).astype(int)
    X["is_peak"] = ((X.dow < 5) & X.hour.isin([7, 8, 9, 10, 17, 18, 19, 20])).astype(int)
    X["is_holiday"] = rows.ts.dt.strftime("%Y-%m-%d").isin(HOLIDAYS).astype(int)
    for k, name in [(1, "lag_1h"), (2, "lag_2h"), (3, "lag_3h"), (24, "lag_24h"), (168, "lag_168h")]:
        idx = pd.MultiIndex.from_arrays([rows.Station, rows.ts - pd.Timedelta(hours=k)])
        v = hist.reindex(idx).to_numpy(dtype=float)
        fill = prof_vals(rows, prof, k % 24)
        X[name] = np.where(np.isnan(v), fill, v)
    X["roll_3h"] = X[["lag_1h", "lag_2h", "lag_3h"]].mean(axis=1)
    X["profile"] = prof_vals(rows, prof)
    return X[FEATURES]


# ---------- uncertainty: empirical residual range by demand regime ----------
def fit_margins(pred_val, actual_val, q=0.8, bins=5):
    edges = np.unique(np.quantile(pred_val, np.linspace(0, 1, bins + 1)[1:-1]))
    b = np.searchsorted(edges, pred_val)
    res = np.abs(actual_val - pred_val)
    margins = [float(np.quantile(res[b == i], q)) if (b == i).sum() > 20 else float(np.quantile(res, q))
               for i in range(len(edges) + 1)]
    return {"edges": edges.tolist(), "margins": margins, "quantile": q}


def apply_range(pred, m):
    pred = np.asarray(pred, float)
    marg = np.array(m["margins"])[np.searchsorted(m["edges"], pred)]
    return np.clip(pred - marg, 0, None), pred + marg


# ---------- recommendation ----------
def fit_thresholds(train):
    """Per-station P50/P75/P90 of operating-hour (05-23) ridership. Prototype assumption: no capacity data."""
    t = train[train.ts.dt.hour >= 5]
    return {s: [float(x) for x in g.Ridership.quantile([.5, .75, .9])] for s, g in t.groupby("Station")}


def level_of(v, th):
    return int(sum(v > t for t in th))


def recommend(pred, lo, hi, th):
    pl, hl = level_of(pred, th), level_of(hi, th)
    final = min(max(pl, hl), pl + 1)  # cautious: use upper bound, but never jump >1 level
    return {"point_level": LEVELS[pl], "upper_level": LEVELS[hl], "level": LEVELS[final], "level_idx": final,
            "action": ACTIONS[final], "monitor": final > pl,
            "note": "Upper bound crosses a higher threshold - monitor uncertainty." if final > pl else ""}
