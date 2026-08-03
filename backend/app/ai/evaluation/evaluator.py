from typing import List, Dict, Any
from pydantic import BaseModel
from datetime import datetime

class EvaluationMetric(BaseModel):
    prediction_id: str
    model_version: str
    predicted_confidence: float
    actual_outcome_matched: bool
    latency_ms: float
    timestamp: str

class AIEvaluationService:
    def __init__(self):
        self._metrics_log: List[EvaluationMetric] = []

    def record_feedback(self, prediction_id: str, model_version: str, confidence: float, matched: bool, latency: float):
        metric = EvaluationMetric(
            prediction_id=prediction_id,
            model_version=model_version,
            predicted_confidence=confidence,
            actual_outcome_matched=matched,
            latency_ms=latency,
            timestamp=datetime.utcnow().isoformat()
        )
        self._metrics_log.append(metric)

    def get_evaluation_summary(self) -> Dict[str, Any]:
        if not self._metrics_log:
            return {"total_evaluations": 0, "accuracy": 1.0, "avg_confidence_calibration": 0.90}
        
        matches = sum(1 for m in self._metrics_log if m.actual_outcome_matched)
        total = len(self._metrics_log)
        accuracy = matches / total
        avg_confidence = sum(m.predicted_confidence for m in self._metrics_log) / total
        
        return {
            "total_evaluations": total,
            "historical_accuracy": round(accuracy, 4),
            "average_confidence": round(avg_confidence, 4),
            "model_versions_tracked": list({m.model_version for m in self._metrics_log})
        }

ai_evaluator = AIEvaluationService()
