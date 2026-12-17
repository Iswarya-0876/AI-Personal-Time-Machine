"""Domain agents expose only the authenticated user's supplied context."""
from app.ai.agents.base import BaseAgent, AgentState


class ContextAgent(BaseAgent):
    fields = ()

    async def process(self, state: AgentState) -> AgentState:
        state.agent_outputs[self.name] = {
            key: state.personal_context[key]
            for key in self.fields
            if state.personal_context.get(key) is not None
        }
        return state


class MemoryAgent(ContextAgent):
    fields = ("retrieved_memory",)
    def __init__(self): super().__init__("memory_agent", "Uses retrieved user memories.")


class ResearchAgent(ContextAgent):
    def __init__(self): super().__init__("research_agent", "External research is unavailable unless configured.")


class CareerAgent(ContextAgent):
    fields = ("goal", "education_level", "cgpa", "coding_hours_per_day", "certifications", "projects_completed", "leetcode_problems", "github_commits_month", "internships")
    def __init__(self): super().__init__("career_agent", "Summarizes profile career inputs.")


class HealthAgent(ContextAgent):
    fields = ("sleep_hours", "exercise_hours_per_day", "mood", "health_score")
    def __init__(self): super().__init__("health_agent", "Summarizes user-entered wellness inputs without diagnosis.")


class FinanceAgent(ContextAgent):
    fields = ("income_monthly", "monthly_expense", "savings")
    def __init__(self): super().__init__("finance_agent", "Summarizes user-entered finance inputs.")


class AcademicAgent(ContextAgent):
    fields = ("education_level", "cgpa", "study_hours_per_day", "attendance_percent")
    def __init__(self): super().__init__("academic_agent", "Summarizes user-entered academic inputs.")


class GoalPlannerAgent(ContextAgent):
    fields = ("goal",)
    def __init__(self): super().__init__("goal_planner", "Uses the user's stated goal.")


class ProductivityCoachAgent(ContextAgent):
    fields = ("study_hours_per_day", "coding_hours_per_day", "exercise_hours_per_day")
    def __init__(self): super().__init__("productivity_coach", "Summarizes user-entered activity inputs.")
