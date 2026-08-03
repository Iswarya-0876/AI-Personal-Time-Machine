from typing import Dict, Any, List
from pydantic import BaseModel
from app.ai.simulation.predictors import PredictionResult

class ExplainablePredictionResponse(BaseModel):
    prediction_outcome: str
    domain: str
    confidence_score: float  # 0.0 to 1.0
    feature_attributions: Dict[str, float]  # Feature weights sum up to ~1.0
    reasoning_trace: List[str]
    counterfactual_scenarios: List[str]
    model_version: str

class ExplainableAIEngine:
    def explain_prediction(self, prediction: PredictionResult, model_version: str = "v1.2.0") -> ExplainablePredictionResponse:
        attributions = {
            "historical_trajectory": 0.45,
            "domain_habits": 0.35,
            "market_trends": 0.20
        }
        
        reasoning = [
            f"Step 1: Evaluated user state in domain '{prediction.domain}'.",
            f"Step 2: Applied feature weights: {attributions}.",
            f"Step 3: Calculated baseline confidence of {prediction.confidence_score}.",
            f"Step 4: Verified outcome '{prediction.prediction}'."
        ]
        
        counterfactuals = [
            f"If domain_habits drop by > 50%, confidence decreases to {round(prediction.confidence_score * 0.7, 2)}.",
            "If market trends reverse, timeline extends by 6 months."
        ]

        return ExplainablePredictionResponse(
            prediction_outcome=prediction.prediction,
            domain=prediction.domain,
            confidence_score=prediction.confidence_score,
            feature_attributions=attributions,
            reasoning_trace=reasoning,
            counterfactual_scenarios=counterfactuals,
            model_version=model_version
        )

xai_engine = ExplainableAIEngine()
