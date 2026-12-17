from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from datetime import datetime


class EvaluationMetric(BaseModel):
    prediction_id: Optional[str] = None
    model_version: str = "unknown"

    predicted_confidence: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
    )

    actual_outcome_matched: Optional[bool] = None

    latency_ms: Optional[float] = Field(
        default=None,
        ge=0.0,
    )

    retrieval_relevance: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
    )

    answer_relevance: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
    )

    groundedness: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
    )

    source_coverage: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
    )

    timestamp: str


class AIEvaluationService:

    def __init__(self):
        self._metrics_log: List[EvaluationMetric] = []

    # ========================================================
    # Prediction evaluation
    # ========================================================

    def record_feedback(
        self,
        prediction_id: str,
        model_version: str,
        confidence: float,
        matched: bool,
        latency: float,
    ) -> None:

        metric = EvaluationMetric(
            prediction_id=prediction_id,
            model_version=model_version,
            predicted_confidence=confidence,
            actual_outcome_matched=matched,
            latency_ms=latency,
            timestamp=datetime.utcnow().isoformat(),
        )

        self._metrics_log.append(metric)

    # ========================================================
    # RAG / LLM evaluation
    # ========================================================

    def record_rag_evaluation(
        self,
        model_version: str,
        retrieval_relevance: float,
        answer_relevance: float,
        groundedness: float,
        source_coverage: float,
        latency_ms: float,
    ) -> None:

        metric = EvaluationMetric(
            model_version=model_version,
            retrieval_relevance=retrieval_relevance,
            answer_relevance=answer_relevance,
            groundedness=groundedness,
            source_coverage=source_coverage,
            latency_ms=latency_ms,
            timestamp=datetime.utcnow().isoformat(),
        )

        self._metrics_log.append(metric)

    # ========================================================
    # Helpers
    # ========================================================

    @staticmethod
    def _average(values: List[float]) -> Optional[float]:

        if not values:
            return None

        return round(
            sum(values) / len(values),
            4,
        )

    # ========================================================
    # Evaluation summary
    # ========================================================

    def get_evaluation_summary(self) -> Dict[str, Any]:

        total = len(self._metrics_log)

        if total == 0:
            return {
                "total_evaluations": 0,
                "prediction_evaluations": 0,
                "rag_evaluations": 0,
                "historical_accuracy": None,
                "average_confidence": None,
                "average_retrieval_relevance": None,
                "average_answer_relevance": None,
                "average_groundedness": None,
                "average_source_coverage": None,
                "average_latency_ms": None,
                "model_versions_tracked": [],
            }

        prediction_metrics = [
            metric
            for metric in self._metrics_log
            if metric.actual_outcome_matched is not None
        ]

        rag_metrics = [
            metric
            for metric in self._metrics_log
            if metric.groundedness is not None
        ]

        matched = [
            metric.actual_outcome_matched
            for metric in prediction_metrics
        ]

        confidences = [
            metric.predicted_confidence
            for metric in prediction_metrics
            if metric.predicted_confidence is not None
        ]

        retrieval_scores = [
            metric.retrieval_relevance
            for metric in rag_metrics
            if metric.retrieval_relevance is not None
        ]

        answer_scores = [
            metric.answer_relevance
            for metric in rag_metrics
            if metric.answer_relevance is not None
        ]

        groundedness_scores = [
            metric.groundedness
            for metric in rag_metrics
            if metric.groundedness is not None
        ]

        source_scores = [
            metric.source_coverage
            for metric in rag_metrics
            if metric.source_coverage is not None
        ]

        latency_values = [
            metric.latency_ms
            for metric in self._metrics_log
            if metric.latency_ms is not None
        ]

        accuracy = None

        if matched:
            accuracy = round(
                sum(1 for value in matched if value)
                / len(matched),
                4,
            )

        return {
            "total_evaluations": total,

            "prediction_evaluations": len(
                prediction_metrics
            ),

            "rag_evaluations": len(
                rag_metrics
            ),

            "historical_accuracy": accuracy,

            "average_confidence": self._average(
                confidences
            ),

            "average_retrieval_relevance": self._average(
                retrieval_scores
            ),

            "average_answer_relevance": self._average(
                answer_scores
            ),

            "average_groundedness": self._average(
                groundedness_scores
            ),

            "average_source_coverage": self._average(
                source_scores
            ),

            "average_latency_ms": self._average(
                latency_values
            ),

            "model_versions_tracked": sorted(
                {
                    metric.model_version
                    for metric in self._metrics_log
                }
            ),
        }


ai_evaluator = AIEvaluationService()