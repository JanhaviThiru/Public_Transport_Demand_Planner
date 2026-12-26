"""Run from project root:  python -m unittest discover -s tests -v   (needs models/ from train.py)"""
import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
import app as A

c = A.app.test_client()
Q = "station=Indiranagar&date=2025-09-25"

class T(unittest.TestCase):
    def test_valid_prediction(self):
        r = c.get(f"/api/predict?{Q}&hour=18").json
        self.assertLessEqual(r["low"], r["pred"]); self.assertLessEqual(r["pred"], r["high"]); self.assertGreaterEqual(r["low"], 0)
        self.assertIn(r["level"], ["Low", "Medium", "High", "Very high"])
    def test_all_deployed_models(self):
        for model in ("Historical baseline", "Random Forest", "XGBoost"):
            r = c.get(f"/api/predict?{Q}&hour=18&model={model}")
            self.assertEqual(r.status_code, 200, model)
            row = r.json
            self.assertLessEqual(row["low"], row["pred"])
            self.assertLessEqual(row["pred"], row["high"])
    def test_invalid_inputs(self):
        for u in ["station=X&date=2025-09-25&hour=1", "station=Indiranagar&date=bad&hour=1", "station=Indiranagar&date=2025-13-45&hour=1",
                  f"{Q}&hour=24", f"{Q}&hour=abc", f"{Q}&hour=1&model=Nope"]:
            self.assertEqual(c.get("/api/predict?" + u).status_code, 400, u)
    def test_missing_dates_and_future(self):
        self.assertEqual(c.get("/api/predict?station=Indiranagar&date=2025-08-25&hour=9").status_code, 200)  # gap in source
        self.assertEqual(c.get("/api/predict?station=Indiranagar&date=2026-03-02&hour=9").json["actual"], None)  # beyond data
    def test_zero_demand_night(self):
        r = c.get("/api/predict?station=Attiguppe&date=2025-09-25&hour=2").json
        self.assertEqual(r["low"], 0); self.assertEqual(r["level"], "Low")
    def test_day_and_network(self):
        self.assertEqual(len(c.get(f"/api/day?{Q}").json), 24)
        self.assertEqual(len(c.get("/api/network?date=2025-09-25&hour=9").json), 12)
    def test_meta_and_analysis(self):
        meta = c.get("/api/meta")
        self.assertEqual(meta.status_code, 200)
        self.assertEqual(meta.json["models"], ["Historical baseline", "Random Forest", "XGBoost"])
        self.assertEqual(len(meta.json["models"]), 3)
        self.assertEqual(c.get("/api/analysis").status_code, 200)

if __name__ == "__main__":
    unittest.main()
