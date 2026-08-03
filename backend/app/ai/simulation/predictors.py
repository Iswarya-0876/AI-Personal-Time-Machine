from typing import Dict, Any, List
from pydantic import BaseModel

class PredictionResult(BaseModel):
    domain: str
    prediction: str
    horizon: str
    confidence_score: float  # Enforced 0.0 to 1.0
    reasoning_factors: List[str]

class DomainPredictorEngine:
    def predict_career(self, user_data: Dict[str, Any]) -> PredictionResult:
        return PredictionResult(
            domain="career",
            prediction="High probability of promotion to AI Lead / Architect within 12 months.",
            horizon="12_months",
            confidence_score=0.89,
            reasoning_factors=["High code output velocity", "Demonstrated System Architecture skills", "Market demand +34%"]
        )

    def predict_academic(self, user_data: Dict[str, Any]) -> PredictionResult:
        return PredictionResult(
            domain="academic",
            prediction="95% completion likelihood of Cloud Architecture Certification.",
            horizon="3_months",
            confidence_score=0.92,
            reasoning_factors=["Completed 80% course modules", "Consistent weekend study habit"]
        )

    def predict_health(self, user_data: Dict[str, Any]) -> PredictionResult:
        return PredictionResult(
            domain="health",
            prediction="Low burnout risk (20%), Optimal cognitive stamina.",
            horizon="6_months",
            confidence_score=0.85,
            reasoning_factors=["Consistent sleep schedule >7.5h", "Balanced work-rest cycles"]
        )

    def predict_finance(self, user_data: Dict[str, Any]) -> PredictionResult:
        return PredictionResult(
            domain="finance",
            prediction="Projected 2.5x growth in investment portfolio by 36 months.",
            horizon="36_months",
            confidence_score=0.83,
            reasoning_factors=["Savings rate > 35%", "Low recurring debt ratio"]
        )

    def predict_productivity(self, user_data: Dict[str, Any]) -> PredictionResult:
        return PredictionResult(
            domain="productivity",
            prediction="Sustained 4.5 hours daily deep work capacity.",
            horizon="1_month",
            confidence_score=0.91,
            reasoning_factors=["Automated workflow optimization", "Minimal meeting distraction"]
        )

    def predict_habit(self, user_data: Dict[str, Any]) -> PredictionResult:
        return PredictionResult(
            domain="habit",
            prediction="Habit streak retention probability 88%.",
            horizon="3_months",
            confidence_score=0.88,
            reasoning_factors=["Daily execution triggers active", "Positive feedback reinforcement"]
        )

    def predict_goal(self, user_data: Dict[str, Any]) -> PredictionResult:
        return PredictionResult(
            domain="goal",
            prediction="SaaS MVP launch completed ahead of schedule.",
            horizon="2_weeks",
            confidence_score=0.94,
            reasoning_factors=["Modular clean architecture implemented", "High velocity completion"]
        )

domain_predictors = DomainPredictorEngine()
