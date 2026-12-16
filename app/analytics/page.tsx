"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Clock3,
  Target,
  TrendingUp,
  Sparkles,
  CalendarDays,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

type Profile = Record<string, unknown>;

type GoalTask = {
  id: string;
  title: string;
  goal?: string;
  deadline?: string;
  priority?: string;
  completed: boolean;
  createdAt?: string;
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
};

const PIE_COLORS = [
  "#8b5cf6",
  "#22c55e",
  "#f59e0b",
  "#64748b",
];

function getDurationHours(start: string, end: string) {
  if (!start || !end) return 0;

  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);

  const minutes = eh * 60 + em - (sh * 60 + sm);

  return minutes > 0 ? minutes / 60 : 0;
}

function localDateString(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

function readString(value: unknown) {
  return typeof value === "string" ? value : "";
}

export default function AnalyticsPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [goalTasks, setGoalTasks] = useState<GoalTask[]>([]);
  const [plannerTasks, setPlannerTasks] = useState<PlannerTask[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Load saved information after the component mounts.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const rawProfile = localStorage.getItem(
        "chronosphere-profile"
      );

      const onboardingComplete = localStorage.getItem(
        "chronosphere-onboarding-complete"
      );

      if (!rawProfile || onboardingComplete !== "true") {
        setLoaded(true);
        router.replace("/onboarding");
        return;
      }

      try {
        const parsed = JSON.parse(rawProfile) as Profile;

        setProfile(parsed);

        const id = readString(parsed.userId) || "local-user";

        const savedGoalTasks = localStorage.getItem(
          `chronosphere-tasks-${id}`
        );

        const savedPlannerTasks = localStorage.getItem(
          `chronosphere-planner-${id}`
        );

        if (savedGoalTasks) {
          const parsedGoals = JSON.parse(savedGoalTasks);

          if (Array.isArray(parsedGoals)) {
            setGoalTasks(parsedGoals as GoalTask[]);
          }
        }

        if (savedPlannerTasks) {
          const parsedPlanner = JSON.parse(savedPlannerTasks);

          if (Array.isArray(parsedPlanner)) {
            setPlannerTasks(parsedPlanner as PlannerTask[]);
          }
        }
      } catch (error) {
        console.error("Unable to load analytics data:", error);
      } finally {
        setLoaded(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [router]);

  // Goal task calculations
  const totalGoalTasks = goalTasks.length;

  const completedGoalTasks = goalTasks.filter(
    (task) => task.completed
  ).length;

  const pendingGoalTasks =
    totalGoalTasks - completedGoalTasks;

  const goalProgress = totalGoalTasks
    ? Math.round(
        (completedGoalTasks / totalGoalTasks) * 100
      )
    : 0;

  // Planner calculations
  const totalPlanner = plannerTasks.length;

  const completedPlanner = plannerTasks.filter(
    (task) => task.completed
  ).length;

  const pendingPlanner =
    totalPlanner - completedPlanner;

  // Weekly activity chart
  const weeklyData = useMemo(() => {
    const today = new Date();

    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(today);

      day.setDate(today.getDate() - (6 - index));

      const key = localDateString(day);

      const dayTasks = plannerTasks.filter(
        (task) => task.date === key
      );

      return {
        day: day.toLocaleDateString(undefined, {
          weekday: "short",
        }),
        planned: dayTasks.length,
        completed: dayTasks.filter(
          (task) => task.completed
        ).length,
      };
    });
  }, [plannerTasks]);

  // Category time chart
  const categoryData = useMemo(() => {
    const totals = new Map<string, number>();

    plannerTasks.forEach((task) => {
      const category = task.category || "Other";

      totals.set(
        category,
        (totals.get(category) || 0) +
          getDurationHours(task.startTime, task.endTime)
      );
    });

    return Array.from(totals.entries())
      .filter(([, hours]) => hours > 0)
      .map(([name, hours]) => ({
        name,
        hours: Number(hours.toFixed(2)),
      }));
  }, [plannerTasks]);

  // Study hours
  const studyHours = plannerTasks
    .filter((task) => task.category === "Study")
    .reduce(
      (sum, task) =>
        sum +
        getDurationHours(task.startTime, task.endTime),
      0
    );

  // Goal progress by individual goal
  const goals = useMemo(() => {
    const names = Array.isArray(profile?.goals)
      ? profile.goals.map(String)
      : [];

    const taskGoalNames = goalTasks
      .map((task) => task.goal)
      .filter((goal): goal is string => Boolean(goal));

    const uniqueNames = Array.from(
      new Set([...names, ...taskGoalNames])
    );

    return uniqueNames.map((name) => {
      const related = goalTasks.filter(
        (task) => task.goal === name
      );

      const done = related.filter(
        (task) => task.completed
      ).length;

      return {
        name,
        total: related.length,
        done,
        progress: related.length
          ? Math.round((done / related.length) * 100)
          : null,
      };
    });
  }, [profile, goalTasks]);

  // Today's activities
  const todayKey = localDateString(new Date());

  const todayActivities = plannerTasks.filter(
    (task) => task.date === todayKey
  );

  // Active days
  const activeDays = new Set(
    plannerTasks
      .filter((task) => task.completed)
      .map((task) => task.date)
  ).size;

  if (!loaded || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--background)] p-8 text-[var(--foreground)]">
        Loading your analytics...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)]">
      <div className="mx-auto max-w-6xl">

        <button
          onClick={() => router.push("/dashboard")}
          className="mb-5 inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="mb-7">
          <div className="mb-2 flex items-center gap-2 text-violet-500">
            <BarChart3 size={20} />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Your real activity data
            </span>
          </div>

          <h1 className="text-3xl font-bold">
            Analytics & Insights
          </h1>

          <p className="mt-2 text-sm text-[var(--muted)]">
            An honest view of your tasks, schedule and learning activity.
          </p>
        </div>

        {/* Summary Cards */}
        <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Goal tasks",
              value: totalGoalTasks,
              note: `${completedGoalTasks} completed`,
              icon: Target,
            },
            {
              label: "Planner activities",
              value: totalPlanner,
              note: `${completedPlanner} completed`,
              icon: CalendarDays,
            },
            {
              label: "Pending items",
              value: pendingGoalTasks + pendingPlanner,
              note: "Across goals and planner",
              icon: Clock3,
            },
            {
              label: "Scheduled study time",
              value: `${studyHours.toFixed(1)} hrs`,
              note: "Sum of scheduled study slots",
              icon: TrendingUp,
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

              <p className="mt-1 text-xs text-[var(--muted)]">
                {item.note}
              </p>
            </div>
          ))}
        </section>

                {/* Activity Charts */}
        <section className="mb-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">

          {/* Weekly Activity */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className="mb-5">
              <h2 className="font-semibold">
                Last 7 days
              </h2>

              <p className="mt-1 text-xs text-[var(--muted)]">
                Activities scheduled and completed per day
              </p>
            </div>

            {plannerTasks.length === 0 ? (
              <div className="flex min-h-64 items-center justify-center text-center text-sm text-[var(--muted)]">
                No planner activity yet. Add activities in Calendar & Daily Planner to see your trend.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border)"
                    />

                    <XAxis
                      dataKey="day"
                      stroke="var(--muted)"
                      tickLine={false}
                    />

                    <YAxis
                      allowDecimals={false}
                      stroke="var(--muted)"
                      tickLine={false}
                    />

                    <Tooltip
                      contentStyle={{
                        background: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                        color: "var(--foreground)",
                      }}
                    />

                    <Legend />

                    <Bar
                      dataKey="planned"
                      name="Scheduled"
                      fill="#8b5cf6"
                      radius={[5, 5, 0, 0]}
                    />

                    <Bar
                      dataKey="completed"
                      name="Completed"
                      fill="#22c55e"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Category Breakdown */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <h2 className="font-semibold">
              Scheduled time by category
            </h2>

            <p className="mt-1 text-xs text-[var(--muted)]">
              Calculated from activity start and end times
            </p>

            {categoryData.length === 0 ? (
              <div className="flex min-h-64 items-center justify-center text-center text-sm text-[var(--muted)]">
                No timed activities yet. Your category breakdown will appear here.
              </div>
            ) : (
              <>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        dataKey="hours"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={78}
                        label
                      >
                        {categoryData.map((entry, index) => (
                          <Cell
                            key={entry.name}
                            fill={
                              PIE_COLORS[
                                index % PIE_COLORS.length
                              ]
                            }
                          />
                        ))}
                      </Pie>

                      <Tooltip
                        contentStyle={{
                          background: "var(--card)",
                          border: "1px solid var(--border)",
                          borderRadius: 12,
                          color: "var(--foreground)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-1">
                  {categoryData.map((item) => (
                    <div
                      key={item.name}
                      className="flex justify-between text-xs text-[var(--muted)]"
                    >
                      <span>{item.name}</span>
                      <span>{item.hours.toFixed(1)} hrs</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

        {/* Goal Progress and Insights */}
        <section className="grid gap-6 lg:grid-cols-2">

          {/* Goal Progress */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className="mb-4 flex items-center gap-2">
              <Target
                size={18}
                className="text-violet-500"
              />

              <h2 className="font-semibold">
                Goal task progress
              </h2>
            </div>

            {totalGoalTasks === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--muted)]">
                No goal tasks recorded yet. Add tasks in Goals & Tasks to calculate progress.
              </p>
            ) : (
              <>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-[var(--muted)]">
                    {completedGoalTasks} of {totalGoalTasks} tasks completed
                  </span>

                  <span className="font-semibold text-violet-500">
                    {goalProgress}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-[var(--card-secondary)]">
                  <div
                    className="h-full rounded-full bg-violet-500 transition-all"
                    style={{
                      width: `${goalProgress}%`,
                    }}
                  />
                </div>

                <div className="mt-5 space-y-4">
                  {goals.map((goal) => (
                    <div key={goal.name}>
                      <div className="mb-1 flex justify-between gap-3 text-xs">
                        <span className="text-[var(--foreground)]">
                          {goal.name}
                        </span>

                        <span className="text-[var(--muted)]">
                          {goal.progress === null
                            ? "No tasks yet"
                            : `${goal.done}/${goal.total} completed`}
                        </span>
                      </div>

                      {goal.progress !== null && (
                        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--card-secondary)]">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{
                              width: `${goal.progress}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Activity Insights */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles
                size={18}
                className="text-violet-500"
              />

              <h2 className="font-semibold">
                Activity insights
              </h2>
            </div>

            <div className="space-y-3">

              {/* Today's Activity */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] p-4">
                <p className="text-xs text-[var(--muted)]">
                  Today
                </p>

                <p className="mt-1 text-lg font-semibold">
                  {todayActivities.length} scheduled activities
                </p>

                <p className="mt-1 text-xs text-[var(--muted)]">
                  {
                    todayActivities.filter(
                      (task) => task.completed
                    ).length
                  }{" "}
                  completed ·{" "}
                  {
                    todayActivities.filter(
                      (task) => !task.completed
                    ).length
                  }{" "}
                  pending
                </p>
              </div>

              {/* Learning Consistency */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] p-4">
                <p className="text-xs text-[var(--muted)]">
                  Learning consistency
                </p>

                <p className="mt-1 text-lg font-semibold">
                  {activeDays} active day(s)
                </p>

                <p className="mt-1 text-xs text-[var(--muted)]">
                  Days with at least one completed planner activity in your saved history.
                </p>
              </div>

              {/* About Insights */}
              <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4">
                <p className="text-xs font-medium text-violet-500">
                  About these insights
                </p>

                <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                  These are calculated from your saved Goals & Tasks and Calendar & Daily Planner records. AI-generated recommendations are not included yet, and no missing activity is estimated.
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* Navigation Buttons */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={() => router.push("/goals")}
            className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--muted)] hover:bg-[var(--card-secondary)]"
          >
            View Goals & Tasks
          </button>

          <button
            onClick={() => router.push("/planner")}
            className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--muted)] hover:bg-[var(--card-secondary)]"
          >
            Open Planner
          </button>
        </div>

        <p className="mt-5 text-center text-xs text-[var(--muted)]">
          Analytics are based on data saved in this browser and are not synced across devices.
        </p>

      </div>
    </main>
  );
}