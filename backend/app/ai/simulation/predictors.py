"""Dataset-backed prediction with an explicit held-out validation gate."""
from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
from pydantic import BaseModel, Field


class PredictionResult(BaseModel):
    domain: str
    prediction: str
    horizon: str
    confidence_score: Optional[float] = None
    reasoning_factors: List[str] = Field(default_factory=list)
    supported: bool = False
    validation_metrics: Dict[str, float] = Field(default_factory=dict)


FEATURES = [
    "age", "cgpa", "study_hours_per_day", "coding_hours_per_day",
    "exercise_hours_per_day", "sleep_hours", "attendance_percent",
    "certifications", "projects_completed", "leetcode_problems",
    "github_commits_month", "internships", "income_monthly",
    "monthly_expense", "savings",
]
TARGETS = {
    "career": "career_readiness_score",
    "health": "health_score",
    "habit": "habit_score",
    "goal": "future_success_probability",
}
MIN_ROWS = 30
MIN_R2 = 0.10


class DatasetPredictor:
    def __init__(self) -> None:
        self.rows: List[Dict[str, Any]] = []
        self.metrics: Dict[str, Dict[str, float]] = {}
        self.models: Dict[str, Any] = {}
        self.error: Optional[str] = None
        self._load_and_train()

    def _load_and_train(self) -> None:
        dataset = Path(__file__).resolve().parents[4] / "Dataset" / "AI_Personal_Time_Machine_Master_Dataset.csv"
        if not dataset.exists():
            self.error = f"Training dataset not found at {dataset}"
            return
        try:
            import pandas as pd
            import joblib
            from sklearn.compose import ColumnTransformer
            from sklearn.impute import SimpleImputer
            from sklearn.linear_model import Ridge
            from sklearn.metrics import mean_absolute_error, r2_score
            from sklearn.model_selection import train_test_split
            from sklearn.pipeline import Pipeline
            from sklearn.preprocessing import OneHotEncoder, StandardScaler

            frame = pd.read_csv(dataset)
            self.rows = frame.to_dict(orient="records")
            fingerprint = hashlib.sha256(dataset.read_bytes()).hexdigest()
            artifact_path = Path(__file__).resolve().parents[3] / "models" / "dataset_predictors.joblib"
            if artifact_path.exists():
                artifact = joblib.load(artifact_path)
                if artifact.get("fingerprint") == fingerprint:
                    self.models = artifact["models"]
                    self.metrics = artifact["metrics"]
                    return
            available = [feature for feature in FEATURES if feature in frame.columns]
            if len(frame) < MIN_ROWS or not available:
                self.error = "Dataset is too small or lacks usable input features."
                return
            categorical = [c for c in ("gender", "education_level", "mood") if c in frame.columns]
            numeric = [c for c in available if c in frame.columns]
            columns = numeric + categorical
            preprocessor = ColumnTransformer([
                ("numeric", Pipeline([("impute", SimpleImputer(strategy="median")), ("scale", StandardScaler())]), numeric),
                ("categorical", Pipeline([("impute", SimpleImputer(strategy="most_frequent")), ("encode", OneHotEncoder(handle_unknown="ignore"))]), categorical),
            ])
            x_train, x_valid, train_idx, valid_idx = train_test_split(
                frame[columns], np.arange(len(frame)), test_size=0.25, random_state=42
            )
            for domain, target in TARGETS.items():
                if target not in frame.columns:
                    continue
                y = pd.to_numeric(frame[target], errors="coerce")
                valid_train = y.iloc[train_idx].notna()
                valid_test = y.iloc[valid_idx].notna()
                if valid_train.sum() < MIN_ROWS or valid_test.sum() < 5:
                    continue
                model = Pipeline([("features", preprocessor), ("regressor", Ridge(alpha=10.0))])
                model.fit(x_train.loc[valid_train.to_numpy()], y.iloc[train_idx[valid_train.to_numpy()]])
                predictions = model.predict(x_valid.loc[valid_test.to_numpy()])
                actual = y.iloc[valid_idx[valid_test.to_numpy()]].to_numpy()
                self.metrics[domain] = {
                    "mae": float(mean_absolute_error(actual, predictions)),
                    "r2": float(r2_score(actual, predictions)),
                    "validation_rows": float(len(actual)),
                }
                # Retrain on all rows for inference after recording holdout metrics.
                full_model = Pipeline([("features", preprocessor), ("regressor", Ridge(alpha=10.0))])
                full_model.fit(frame[columns], y)
                self.models[domain] = (full_model, columns, float(y.min()), float(y.max()))
            artifact_path.parent.mkdir(parents=True, exist_ok=True)
            joblib.dump({"fingerprint": fingerprint, "models": self.models, "metrics": self.metrics}, artifact_path)
        except Exception as exc:
            self.error = f"Could not train dataset model: {type(exc).__name__}: {exc}"

    def predict(self, domain: str, data: Dict[str, Any]) -> PredictionResult:
        target = TARGETS.get(domain)
        if not target:
            return PredictionResult(domain=domain, prediction="No validated target is available for this domain in the dataset.", horizon="not_supported", reasoning_factors=["Dataset has no matching labeled outcome."], supported=False)
        if self.error:
            return PredictionResult(domain=domain, prediction="Prediction unavailable: model training data is not ready.", horizon="not_available", reasoning_factors=[self.error], supported=False)
        if domain not in self.models:
            return PredictionResult(domain=domain, prediction="Insufficient validated data for this outcome.", horizon="not_available", reasoning_factors=["The dataset does not have enough usable labeled rows."], supported=False)
        model, columns, low, high = self.models[domain]
        missing = [name for name in FEATURES if name in columns and data.get(name) is None]
        if missing:
            return PredictionResult(domain=domain, prediction="Complete the profile fields to receive a personalized estimate.", horizon="current_profile", reasoning_factors=["Missing inputs: " + ", ".join(missing)], supported=False, validation_metrics=self.metrics[domain])
        import pandas as pd
        row = {name: data.get(name) for name in columns}
        estimate = float(model.predict(pd.DataFrame([row], columns=columns))[0])
        estimate = max(low, min(high, estimate))
        metrics = self.metrics[domain]
        supported = metrics["r2"] >= MIN_R2
        score = max(0.0, min(100.0, estimate))
        factors = [f"Model: Ridge regression trained on {len(self.rows)} dataset records.", f"Held-out MAE: {metrics['mae']:.2f}; R²: {metrics['r2']:.2f} ({int(metrics['validation_rows'])} validation rows)."]
        return PredictionResult(domain=domain, prediction=(f"Estimated {target.replace('_', ' ')}: {score:.1f}" if supported else "The available dataset did not validate this prediction well enough to present a personal estimate."), horizon="current_profile", confidence_score=None, reasoning_factors=factors, supported=supported, validation_metrics=metrics)


class DomainPredictorEngine:
    def __init__(self) -> None:
        self.model = DatasetPredictor()

    def predict(self, domain: str, user_data: Dict[str, Any]) -> PredictionResult:
        return self.model.predict(domain, user_data)

    def predict_career(self, user_data): return self.predict("career", user_data)
    def predict_academic(self, user_data): return self.predict("academic", user_data)
    def predict_health(self, user_data): return self.predict("health", user_data)
    def predict_finance(self, user_data): return self.predict("finance", user_data)
    def predict_productivity(self, user_data): return self.predict("productivity", user_data)
    def predict_habit(self, user_data): return self.predict("habit", user_data)
    def predict_goal(self, user_data): return self.predict("goal", user_data)


domain_predictors = DomainPredictorEngine()

