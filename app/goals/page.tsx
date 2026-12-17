"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  getAccessToken,
  loadWorkspaceItems,
  saveWorkspaceItems,
  syncSessionAndProfile,
} from "@/lib/api";
import {
  ArrowLeft,
  Plus,
  Target,
  CheckCircle2,
  Circle,
  Trash2,
  CalendarDays,
  Sparkles,
  Clock,
  ListTodo,
  Pencil,
  Save,
  X,
} from "lucide-react";

type Task = {
  id: string;
  title: string;
  goal: string;
  deadline: string;
  priority: "Low" | "Medium" | "High";
  completed: boolean;
  createdAt: string;
};

export default function GoalsPage() {
  const router = useRouter();

  const [goals, setGoals] = useState<string[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  const [title, setTitle] = useState("");
  const [selectedGoal, setSelectedGoal] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] =
    useState<Task["priority"]>("Medium");

  const [filter, setFilter] = useState("All");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  // Editing states
  const [editingTaskId, setEditingTaskId] =
    useState<string | null>(null);

  const [editTitle, setEditTitle] = useState("");
  const [editGoal, setEditGoal] = useState("");
  const [editDeadline, setEditDeadline] = useState("");

  const [editPriority, setEditPriority] =
    useState<Task["priority"]>("Medium");

  const [userId, setUserId] = useState("local-user");

  // Load user-specific goals and tasks
  useEffect(() => {
    let cancelled = false;

    async function loadGoals() {
      if (!getAccessToken()) {
        router.replace("/login");
        return;
      }

      try {
        const { user, profile, onboardingComplete } =
          await syncSessionAndProfile();

        if (!onboardingComplete || !profile) {
          router.replace("/onboarding");
          return;
        }

        const savedGoals = Array.isArray(profile.goal)
          ? profile.goal.map(String)
          : [];
        const loadedTasks = await loadWorkspaceItems<Task>(
          "goals_tasks",
          `chronosphere-tasks-${user.id}`
        );

        if (!cancelled) {
          setUserId(user.id);
          setGoals(savedGoals);
          setSelectedGoal(savedGoals[0] || "");
          setTasks(loadedTasks);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load your saved information.");
        }
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }

    void loadGoals();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // Save tasks whenever they change after initial loading
  useEffect(() => {
    if (!loaded) return;

    void saveWorkspaceItems(
      "goals_tasks",
      tasks,
      `chronosphere-tasks-${userId}`
    ).catch(() => {
      setError("Unable to save tasks. Please try again.");
    });
  }, [tasks, loaded, userId]);

  // Add a new task
  const addTask = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!title.trim()) {
      setError("Please enter a task name.");
      return;
    }

    if (goals.length > 0 && !selectedGoal) {
      setError("Please select a goal.");
      return;
    }

    const newTask: Task = {
      id: crypto.randomUUID(),
      title: title.trim(),
      goal: selectedGoal || "Personal Development",
      deadline,
      priority,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    setTasks((previous) => [newTask, ...previous]);

    setTitle("");
    setDeadline("");
    setPriority("Medium");
    setError("");
  };

  // Mark task as completed or pending
  const toggleTask = (id: string) => {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === id
          ? { ...task, completed: !task.completed }
          : task
      )
    );
  };

  // Delete a task
  const deleteTask = (id: string) => {
    setTasks((previous) =>
      previous.filter((task) => task.id !== id)
    );

    if (editingTaskId === id) {
      cancelEdit();
    }
  };

  // Start editing a task
  const startEdit = (task: Task) => {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditGoal(task.goal);
    setEditDeadline(task.deadline);
    setEditPriority(task.priority);
    setError("");
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingTaskId(null);
    setEditTitle("");
    setEditGoal("");
    setEditDeadline("");
    setEditPriority("Medium");
    setError("");
  };

  // Save edited task
  const saveEdit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!editTitle.trim()) {
      setError("Please enter a task name.");
      return;
    }

    if (goals.length > 0 && !editGoal) {
      setError("Please select a goal.");
      return;
    }

    setTasks((previous) =>
      previous.map((task) =>
        task.id === editingTaskId
          ? {
              ...task,
              title: editTitle.trim(),
              goal: editGoal || "Personal Development",
              deadline: editDeadline,
              priority: editPriority,
            }
          : task
      )
    );

    cancelEdit();
  };

  // Summary calculations
  const completedCount = tasks.filter(
    (task) => task.completed
  ).length;

  const pendingCount = tasks.length - completedCount;

  const progress =
    tasks.length > 0
      ? Math.round((completedCount / tasks.length) * 100)
      : 0;

  // Filter tasks
  const filteredTasks = useMemo(() => {
    if (filter === "Completed") {
      return tasks.filter((task) => task.completed);
    }

    if (filter === "Pending") {
      return tasks.filter((task) => !task.completed);
    }

    return tasks;
  }, [tasks, filter]);

  if (!loaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--background)] text-[var(--foreground)]">
        Loading your goals...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] sm:px-6">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <header className="mb-8 flex items-center justify-between">
          <div>
            <button
              onClick={() => router.push("/dashboard")}
              className="mb-4 flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
            >
              <ArrowLeft size={17} />
              Back to Dashboard
            </button>

            <h1 className="text-3xl font-bold">
              Goals & Tasks
            </h1>

            <p className="mt-2 text-sm text-[var(--muted)]">
              Turn your goals into meaningful daily actions.
            </p>
          </div>

          <div className="hidden h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 sm:flex">
            <Target size={28} />
          </div>
        </header>

        {/* Summary Cards */}
        <section className="grid gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Total Tasks"
            value={tasks.length}
            icon={<ListTodo size={22} />}
          />

          <SummaryCard
            title="Completed"
            value={completedCount}
            icon={<CheckCircle2 size={22} />}
          />

          <SummaryCard
            title="Pending"
            value={pendingCount}
            icon={<Clock size={22} />}
          />
        </section>

        {/* Progress */}
        <section className="mt-6 rounded-2xl border border-violet-400/20 bg-[var(--card)] p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold">
                Your Actual Progress
              </h2>

              <p className="mt-1 text-sm text-[var(--muted)]">
                Based on tasks you have completed.
              </p>
            </div>

            <span className="text-2xl font-bold text-violet-300">
              {progress}%
            </span>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-3 text-xs text-[var(--muted)]">
            {completedCount} of {tasks.length} tasks completed.
          </p>
        </section>

                {/* Add Task */}
        <section className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
          <h2 className="mb-5 flex items-center gap-2 text-xl font-bold">
            <Plus className="text-violet-300" />
            Create a New Task
          </h2>

          <form onSubmit={addTask} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm text-[var(--muted)]">
                Task Name *
              </label>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Complete Python practice"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-400"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm text-[var(--muted)]">
                  Associated Goal
                </label>

                <select
                  value={selectedGoal}
                  onChange={(e) => setSelectedGoal(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-sm text-[var(--foreground)]"
                >
                  {goals.length === 0 && (
                    <option value="">
                      Personal Development
                    </option>
                  )}

                  {goals.map((goal) => (
                    <option key={goal} value={goal}>
                      {goal}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-[var(--muted)]">
                  Deadline
                </label>

                <input
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-sm text-[var(--foreground)]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-[var(--muted)]">
                  Priority
                </label>

                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as Task["priority"])
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-sm text-[var(--foreground)]"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </div>
            </div>

            {error && editingTaskId === null && (
              <p className="text-sm text-red-400">{error}</p>
            )}

            <button
              type="submit"
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-500"
            >
              <Plus size={17} />
              Add Task
            </button>
          </form>
        </section>

        {/* Task List */}
        <section className="mt-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold">
              Your Tasks
            </h2>

            <div className="flex gap-2">
              {["All", "Pending", "Completed"].map((item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`rounded-lg px-4 py-2 text-xs transition ${
                    filter === item
                      ? "bg-violet-600 text-white"
                      : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--card-secondary)]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)] p-12 text-center">
              <Sparkles
                size={35}
                className="mx-auto mb-4 text-violet-300"
              />

              <h3 className="font-semibold">
                No tasks found
              </h3>

              <p className="mt-2 text-sm text-[var(--muted)]">
                Create your first task to start tracking your progress.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className={`rounded-2xl border bg-[var(--card)] p-5 ${
                    task.completed
                      ? "border-cyan-400/20"
                      : "border-[var(--border)]"
                  }`}
                >
                  {editingTaskId === task.id ? (
                    /* Edit Task Form */
                    <form
                      onSubmit={saveEdit}
                      className="space-y-4"
                    >
                      <h3 className="font-semibold text-violet-500">
                        Edit Task
                      </h3>

                      <div>
                        <label className="mb-2 block text-sm text-[var(--muted)]">
                          Task Name *
                        </label>

                        <input
                          value={editTitle}
                          onChange={(e) =>
                            setEditTitle(e.target.value)
                          }
                          placeholder="Enter task name"
                          className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-400"
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                          <label className="mb-2 block text-sm text-[var(--muted)]">
                            Associated Goal
                          </label>

                          <select
                            value={editGoal}
                            onChange={(e) =>
                              setEditGoal(e.target.value)
                            }
                            className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-sm text-[var(--foreground)]"
                          >
                            {goals.length === 0 && (
                              <option value="">
                                Personal Development
                              </option>
                            )}

                            {goals.map((goal) => (
                              <option key={goal} value={goal}>
                                {goal}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-2 block text-sm text-[var(--muted)]">
                            Deadline
                          </label>

                          <input
                            type="date"
                            value={editDeadline}
                            onChange={(e) =>
                              setEditDeadline(e.target.value)
                            }
                            className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-sm text-[var(--foreground)]"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-sm text-[var(--muted)]">
                            Priority
                          </label>

                          <select
                            value={editPriority}
                            onChange={(e) =>
                              setEditPriority(
                                e.target.value as Task["priority"]
                              )
                            }
                            className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-sm text-[var(--foreground)]"
                          >
                            <option>Low</option>
                            <option>Medium</option>
                            <option>High</option>
                          </select>
                        </div>
                      </div>

                      {error && editingTaskId === task.id && (
                        <p className="text-sm text-red-400">
                          {error}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="submit"
                          className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
                        >
                          <Save size={16} />
                          Save Changes
                        </button>

                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-5 py-2.5 text-sm text-[var(--muted)] hover:bg-[var(--card-secondary)]"
                        >
                          <X size={16} />
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    /* Normal Task Display */
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-start gap-4">
                        <button
                          onClick={() => toggleTask(task.id)}
                          title="Toggle task completion"
                          className="mt-1"
                        >
                          {task.completed ? (
                            <CheckCircle2
                              size={22}
                              className="text-cyan-500"
                            />
                          ) : (
                            <Circle
                              size={22}
                              className="text-[var(--muted)]"
                            />
                          )}
                        </button>

                        <div>
                          <h3
                            className={`font-semibold ${
                              task.completed
                                ? "text-[var(--muted)] line-through"
                                : "text-[var(--foreground)]"
                            }`}
                          >
                            {task.title}
                          </h3>

                          <p className="mt-2 text-xs text-[var(--muted)]">
                            {task.goal}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-3 text-xs text-[var(--muted)]">
                            {task.deadline && (
                              <span className="flex items-center gap-1">
                                <CalendarDays size={14} />
                                {task.deadline}
                              </span>
                            )}

                            <span
                              className={`rounded-full px-2 py-1 ${
                                task.priority === "High"
                                  ? "bg-red-500/10 text-red-500"
                                  : task.priority === "Medium"
                                  ? "bg-yellow-500/10 text-yellow-600"
                                  : "bg-green-500/10 text-green-600"
                              }`}
                            >
                              {task.priority} Priority
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Edit and Delete Buttons */}
                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          onClick={() => startEdit(task)}
                          title="Edit task"
                          className="rounded-lg border border-violet-400/20 p-2 text-violet-500 hover:bg-violet-500/10"
                        >
                          <Pencil size={18} />
                        </button>

                        <button
                          onClick={() => deleteTask(task.id)}
                          title="Delete task"
                          className="rounded-lg border border-red-400/20 p-2 text-red-500 hover:bg-red-500/10"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

              </div>
    </main>
  );
}

// Summary Card Component
function SummaryCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
        {icon}
      </div>

      <p className="text-sm text-[var(--muted)]">{title}</p>

      <p className="mt-2 text-3xl font-bold text-[var(--foreground)]">
        {value}
      </p>
    </div>
  );
}