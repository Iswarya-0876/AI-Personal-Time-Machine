"""Transparent profile-based projections. No random or fixed outcomes."""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class TimelineEvent(BaseModel):
    time_horizon: str
    domain: str
    predicted_outcome: str
    probability: Optional[float] = None
    confidence_score: Optional[float] = None
    assumptions: List[str] = []


class ScenarioBranch(BaseModel):
    scenario_id: str
    scenario_name: str
    assumptions: List[str]
    timeline_events: List[TimelineEvent]
    overall_confidence: Optional[float] = None


def _profile_events(features: Dict[str, Any], horizons: List[str]) -> List[TimelineEvent]:
    events = []
    if features.get("goal"):
        events.append(TimelineEvent(time_horizon=horizons[0], domain="goal", predicted_outcome=f"Current stated goal: {features['goal']}. No completion date can be estimated from the available snapshot.", assumptions=["Based on the goal currently saved in the profile."]))
    if features.get("savings") is not None and features.get("monthly_expense") not in (None, 0):
        months = features["savings"] / features["monthly_expense"]
        events.append(TimelineEvent(time_horizon=horizons[0], domain="finance", predicted_outcome=f"Current savings cover approximately {months:.1f} months of the entered monthly expenses, if expenses remain unchanged.", assumptions=["Savings and monthly expense are user-entered snapshots; no investment growth or inflation assumed."]))
    if features.get("sleep_hours") is not None:
        events.append(TimelineEvent(time_horizon=horizons[0], domain="health", predicted_outcome=f"Profile reports {features['sleep_hours']:.1f} hours of sleep per day. This is a descriptive snapshot, not a health diagnosis.", assumptions=["Based only on the user-entered profile."]))
    return events


class FutureTimelineEngine:
    def generate_timeline(self, user_id: str, historical_features: Optional[Dict[str, Any]] = None, horizons: Optional[List[str]] = None) -> List[TimelineEvent]:
        return _profile_events(historical_features or {}, horizons or ["current"])


class ScenarioGenerator:
    def run_simulation(self, user_id: str, what_if_query: str, historical_features: Optional[Dict[str, Any]] = None) -> ScenarioBranch:
        features = historical_features or {}
        assumptions = [f"Scenario requested: {what_if_query}", "This prototype has no validated causal model; it does not estimate probabilities."]
        events = _profile_events(features, ["current"])
        if not events:
            assumptions.append("Add profile metrics or memories to generate data-based descriptive scenarios.")
        return ScenarioBranch(scenario_id=f"profile-{user_id}", scenario_name=what_if_query, assumptions=assumptions, timeline_events=events)


timeline_engine = FutureTimelineEngine()
scenario_generator = ScenarioGenerator()
