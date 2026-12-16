"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Sparkles,
  Brain,
  Target,
  BookOpen,
  CalendarDays,
  Clock3,
  RefreshCw,
  Lightbulb,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

type Profile = Record<string, unknown>;

type GoalTask = {
  id: string;
  title: string;
  goal?: string;
  deadline?: string;
  priority?: string;
  completed: boolean;
};

type PlannerTask = {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  category: string;
  priority: string;
  completed: boolean;
  notes?: string;
};

type InsightHistory = {
  id: string;
  createdAt: string;
  content: string;
};

const OLLAMA_URL = "http://localhost:11434/api/chat";
const MODEL_NAME = "qwen2.5:3b";

function displayValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(String).join(", ");

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  return "";
}

function safeProfileSummary(profile: Profile) {
  const preferredKeys = [
    "name",
    "category",
    "status",
    "educationLevel",
    "course",
    "stream",
    "subjects",
    "goals",
    "challenges",
    "strengths",
    "weaknesses",
    "learningStyle",
    "dailyTime",
    "routine",
    "additionalInfo",
  ];

  return preferredKeys
    .map((key) => {
      const value = profile[key];
      const text = displayValue(value);
      return text ? `${key}: ${text}` : "";
    })
    .filter(Boolean)
    .join("\n");
}

export default function InsightsPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [goalTasks, setGoalTasks] = useState<GoalTask[]>([]);
  const [plannerTasks, setPlannerTasks] = useState<PlannerTask[]>([]);
  const [history, setHistory] = useState<InsightHistory[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [insight, setInsight] = useState("");
  const [error, setError] = useState("");

  const userId = useMemo(
    () =>
      typeof profile?.userId === "string" && profile.userId
        ? profile.userId
        : "local-user",
    [profile]
  );

  const historyKey = `chronosphere-insights-${userId}`;

  // Load profile and saved activity data
  useEffect(() => {
    let timer: number | undefined;

    const rawProfile = localStorage.getItem("chronosphere-profile");

    if (
      !rawProfile ||
      localStorage.getItem("chronosphere-onboarding-complete") !== "true"
    ) {
      router.replace("/onboarding");
      return;
    }

    try {
      const parsed = JSON.parse(rawProfile) as Profile;

      const id =
        typeof parsed.userId === "string" && parsed.userId
          ? parsed.userId
          : "local-user";

      const savedGoals = localStorage.getItem(
        `chronosphere-tasks-${id}`
      );

      const savedPlanner = localStorage.getItem(
        `chronosphere-planner-${id}`
      );

      const savedHistory = localStorage.getItem(
        `chronosphere-insights-${id}`
      );

      const parsedGoals = savedGoals
        ? (JSON.parse(savedGoals) as GoalTask[])
        : [];

      const parsedPlanner = savedPlanner
        ? (JSON.parse(savedPlanner) as PlannerTask[])
        : [];

      const parsedHistory = savedHistory
        ? (JSON.parse(savedHistory) as InsightHistory[])
        : [];

      timer = window.setTimeout(() => {
        setProfile(parsed);
        setGoalTasks(parsedGoals);
        setPlannerTasks(parsedPlanner);
        setHistory(parsedHistory);
        setLoaded(true);
      }, 0);
    } catch {
      timer = window.setTimeout(() => {
        setError("Could not read your saved profile or activity data.");
        setLoaded(true);
      }, 0);
    }

    return () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [router]);

  // Save insight history
  useEffect(() => {
    if (loaded && profile) {
      localStorage.setItem(historyKey, JSON.stringify(history));
    }
  }, [history, historyKey, loaded, profile]);

  const completedGoals = goalTasks.filter(
    (task) => task.completed
  );

  const pendingGoals = goalTasks.filter(
    (task) => !task.completed
  );

  const completedPlanner = plannerTasks.filter(
    (task) => task.completed
  );

  const pendingPlanner = plannerTasks.filter(
    (task) => !task.completed
  );

  const totalStudyHours = plannerTasks
    .filter((task) => task.category === "Study")
    .reduce((total, task) => {
      if (!task.startTime || !task.endTime) return total;

      const [sh, sm] = task.startTime.split(":").map(Number);
      const [eh, em] = task.endTime.split(":").map(Number);

      const minutes = eh * 60 + em - (sh * 60 + sm);

      return total + (minutes > 0 ? minutes / 60 : 0);
    }, 0);

  async function generateInsights() {
    if (!profile || generating) return;

    setGenerating(true);
    setError("");
    setInsight("");

    const profileSummary = safeProfileSummary(profile);

    const taskSummary = [
      "GOAL TASKS:",
      ...goalTasks.map(
        (task) =>
          `- ${task.title} | Goal: ${
            task.goal || "Not specified"
          } | Priority: ${
            task.priority || "Not specified"
          } | Status: ${
            task.completed ? "Completed" : "Pending"
          }`
      ),
      "",
      "PLANNER ACTIVITIES:",
      ...plannerTasks.map(
        (task) =>
          `- ${task.title} | Date: ${task.date} | Time: ${
            task.startTime
          }-${task.endTime} | Category: ${
            task.category
          } | Priority: ${
            task.priority
          } | Status: ${
            task.completed ? "Completed" : "Pending"
          }${task.notes ? ` | Notes: ${task.notes}` : ""}`
      ),
    ].join("\n");

    const systemMessage = `
You are ChronoSphere AI, a practical personal learning and productivity coach.
Generate recommendations using only the learner profile and activity records supplied.
Do not invent completed work, study hours, grades, deadlines, abilities, weaknesses, or progress.
Clearly distinguish recorded facts from suggestions.
If there is not enough data for a conclusion, say so and recommend what the learner can start tracking.
Adapt advice to the learner's education level, subjects, goals, challenges, available time and learning style.
Be encouraging but realistic. Avoid generic motivational filler.
Use these headings:
1. Current Snapshot
2. What Is Going Well
3. Areas Needing Attention
4. Recommended Priorities
5. A Practical 7-Day Plan
6. One Small Action to Start Today
Use concise, actionable bullet points. Do not claim you have scheduled anything.
`;

    try {
      const response = await fetch(OLLAMA_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL_NAME,
          stream: false,
          messages: [
            {
              role: "system",
              content: systemMessage,
            },
            {
              role: "user",
              content: `LEARNER PROFILE:\n${
                profileSummary || "No profile details supplied."
              }\n\nRECORDED ACTIVITY DATA:\n${taskSummary}\n\nRECORDED TOTALS:\nGoal tasks: ${goalTasks.length}; completed: ${completedGoals.length}; pending: ${pendingGoals.length}.\nPlanner activities: ${plannerTasks.length}; completed: ${completedPlanner.length}; pending: ${pendingPlanner.length}.\nScheduled study time across all saved planner activities: ${totalStudyHours.toFixed(
                2
              )} hours.\n\nPlease analyze this information and create personalized recommendations.`,
            },
          ],
          options: {
            temperature: 0.4,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Ollama returned ${response.status}: ${(
            await response.text()
          ).slice(0, 220)}`
        );
      }

      const data = await response.json();
      const answer = data?.message?.content;

      if (typeof answer !== "string" || !answer.trim()) {
        throw new Error(
          "Ollama returned an empty answer. Please try again."
        );
      }

      const content = answer.trim();

      setInsight(content);

      setHistory((current) =>
        [
          {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            content,
          },
          ...current,
        ].slice(0, 10)
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown error.";

      setError(
        message.toLowerCase().includes("failed to fetch") ||
          message.toLowerCase().includes("networkerror")
          ? "Could not connect to Ollama. Check that Ollama is running at localhost:11434 and allows requests from localhost:3000."
          : message
      );
    } finally {
      setGenerating(false);
    }
  }

  if (!loaded || !profile) {
    return (
      <main className="min-h-screen bg-[var(--background)] p-8 text-[var(--foreground)]">
        {error || "Loading your AI insights..."}
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)]">
      <div className="mx-auto max-w-5xl">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-5 inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-violet-500">
              <Brain size={20} />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Ollama-powered coaching
              </span>
            </div>

            <h1 className="text-3xl font-bold">
              AI Insights & Recommendations
            </h1>

            <p className="mt-2 text-sm text-[var(--muted)]">
              Personalized guidance based on your profile, goals and
              recorded activities.
            </p>
          </div>

          <button
            onClick={generateInsights}
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {generating ? (
              <RefreshCw size={17} className="animate-spin" />
            ) : (
              <Sparkles size={17} />
            )}

            {generating
              ? "Analyzing your data..."
              : "Generate AI insights"}
          </button>
        </div>

        <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Goal tasks completed",
              value: `${completedGoals.length}/${goalTasks.length}`,
              icon: Target,
            },
            {
              label: "Planner tasks completed",
              value: `${completedPlanner.length}/${plannerTasks.length}`,
              icon: CalendarDays,
            },
            {
              label: "Pending activities",
              value: pendingGoals.length + pendingPlanner.length,
              icon: Clock3,
            },
            {
              label: "Scheduled study time",
              value: `${totalStudyHours.toFixed(1)} hrs`,
              icon: BookOpen,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5"
            >
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                <item.icon size={19} />
              </div>

              <p className="text-sm text-[var(--muted)]">
                {item.label}
              </p>

              <p className="mt-1 text-2xl font-bold">
                {item.value}
              </p>
            </div>
          ))}
        </section>

                <section className="mb-6 rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-500/10 to-[var(--card)] p-5 sm:p-7">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles size={19} className="text-violet-500" />
            <h2 className="font-semibold">
              Your personalized AI coach
            </h2>
          </div>

          {!insight && !generating && (
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--card-secondary)] px-5 py-10 text-center">
              <Brain size={34} className="mx-auto mb-3 text-violet-500" />

              <p className="font-medium">
                Ready to analyze your progress?
              </p>

              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[var(--muted)]">
                AI Personal Time Machine will review your saved profile,
                goals, pending tasks and planner activities to create a
                practical learning and productivity plan.
              </p>

              <button
                onClick={generateInsights}
                className="mt-5 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500"
              >
                Generate my recommendations
              </button>
            </div>
          )}

          {generating && (
            <div className="flex min-h-40 flex-col items-center justify-center text-center">
              <RefreshCw
                size={28}
                className="mb-3 animate-spin text-violet-500"
              />

              <p className="font-medium">
                Analyzing your learning profile and activity...
              </p>

              <p className="mt-2 text-xs text-[var(--muted)]">
                Using your local {MODEL_NAME} model.
              </p>
            </div>
          )}

          {insight && (
            <div className="whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] p-5 text-sm leading-7 text-[var(--foreground)]">
              {insight}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm leading-6 text-red-500"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className="mb-4 flex items-center gap-2">
              <CheckCircle2
                size={18}
                className="text-emerald-500"
              />

              <h2 className="font-semibold">
                Recorded activity
              </h2>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-[var(--muted)]">
                <span>Completed goal tasks</span>
                <span className="font-medium text-[var(--foreground)]">
                  {completedGoals.length}
                </span>
              </div>

              <div className="flex justify-between text-[var(--muted)]">
                <span>Pending goal tasks</span>
                <span className="font-medium text-[var(--foreground)]">
                  {pendingGoals.length}
                </span>
              </div>

              <div className="flex justify-between text-[var(--muted)]">
                <span>Completed planner activities</span>
                <span className="font-medium text-[var(--foreground)]">
                  {completedPlanner.length}
                </span>
              </div>

              <div className="flex justify-between text-[var(--muted)]">
                <span>Pending planner activities</span>
                <span className="font-medium text-[var(--foreground)]">
                  {pendingPlanner.length}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className="mb-4 flex items-center gap-2">
              <Lightbulb
                size={18}
                className="text-amber-500"
              />

              <h2 className="font-semibold">
                How to get better insights
              </h2>
            </div>

            <ul className="space-y-2 text-sm leading-6 text-[var(--muted)]">
              <li>
                • Add your actual strengths and areas to improve in
                Profile & Settings.
              </li>

              <li>
                • Create specific tasks linked to your goals.
              </li>

              <li>
                • Record realistic study and work slots in your
                planner.
              </li>

              <li>
                • Mark activities complete only after finishing them.
              </li>
            </ul>
          </div>
        </section>

        {history.length > 0 && (
          <section className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <h2 className="mb-4 font-semibold">
              Previous AI insights
            </h2>

            <div className="space-y-3">
              {history.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setInsight(item.content);
                    setError("");
                  }}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] p-4 text-left hover:border-violet-500/50"
                >
                  <span className="block text-xs text-[var(--muted)]">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>

                  <span className="mt-1 block text-sm text-[var(--foreground)]">
                    {item.content.slice(0, 180)}
                    {item.content.length > 180 ? "..." : ""}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <p className="mt-6 text-center text-xs text-[var(--muted)]">
          AI recommendations are generated locally by Ollama. Your
          profile and activity records remain in this browser.
        </p>
      </div>
    </main>
  );
}