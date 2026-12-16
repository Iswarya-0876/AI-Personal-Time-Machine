"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Clock3,
  ListTodo,
  Sparkles,
  Pencil,
  Save,
  X,
} from "lucide-react";

type PlannerTask = {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  category: string;
  priority: "Low" | "Medium" | "High";
  completed: boolean;
  notes: string;
};

type Profile = Record<string, unknown>;

const CATEGORIES = ["Study", "Work", "Personal", "Health", "Other"];

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function readProfileName(profile: Profile | null) {
  const name = profile?.name;

  return typeof name === "string" && name.trim()
    ? name
    : "there";
}

export default function PlannerPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [tasks, setTasks] = useState<PlannerTask[]>([]);

  const [selectedDate, setSelectedDate] = useState(
    localDateString(new Date())
  );

  const [monthDate, setMonthDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [loaded, setLoaded] = useState(false);

  // Add activity form
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(localDateString(new Date()));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [category, setCategory] = useState("Study");

  const [priority, setPriority] =
    useState<PlannerTask["priority"]>("Medium");

  const [notes, setNotes] = useState("");

  // Edit activity form
  const [editingTaskId, setEditingTaskId] =
    useState<string | null>(null);

  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editStartTime, setEditStartTime] = useState("09:00");
  const [editEndTime, setEditEndTime] = useState("10:00");
  const [editCategory, setEditCategory] = useState("Study");

  const [editPriority, setEditPriority] =
    useState<PlannerTask["priority"]>("Medium");

  const [editNotes, setEditNotes] = useState("");

  const [error, setError] = useState("");

  // User-specific LocalStorage key
  const userId =
    typeof profile?.userId === "string" && profile.userId
      ? profile.userId
      : "local-user";

  const storageKey = `chronosphere-planner-${userId}`;

  // Load profile and activities before enabling saving.
  useEffect(() => {
    let cancelled = false;

    const loadPlanner = () => {
      try {
        const rawProfile = localStorage.getItem(
          "chronosphere-profile"
        );

        if (!rawProfile) {
          router.replace("/onboarding");
          return;
        }

        const parsedProfile = JSON.parse(rawProfile) as Profile;

        const onboardingComplete = localStorage.getItem(
          "chronosphere-onboarding-complete"
        );

        if (onboardingComplete !== "true") {
          router.replace("/onboarding");
          return;
        }

        const id =
          typeof parsedProfile.userId === "string" &&
          parsedProfile.userId
            ? parsedProfile.userId
            : "local-user";

        const saved = localStorage.getItem(
          `chronosphere-planner-${id}`
        );

        let parsedTasks: PlannerTask[] = [];

        if (saved) {
          const result: unknown = JSON.parse(saved);

          if (Array.isArray(result)) {
            parsedTasks = result as PlannerTask[];
          }
        }

        if (!cancelled) {
          setProfile(parsedProfile);
          setTasks(parsedTasks);
          setLoaded(true);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load your saved planner data.");
          setLoaded(true);
        }
      }
    };

    loadPlanner();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // Save immediately whenever the task list changes.
  // All task-changing actions also persist synchronously below.
  function persistTasks(updatedTasks: PlannerTask[]) {
    if (!profile) return;

    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(updatedTasks)
      );

      setTasks(updatedTasks);
      setError("");
    } catch {
      setError("Unable to save activities. Please try again.");
    }
  }

  // Selected date activities
  const selectedTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.date === selectedDate)
        .sort((a, b) =>
          a.startTime.localeCompare(b.startTime)
        ),
    [tasks, selectedDate]
  );

  // Summary calculations
  const completedCount = tasks.filter(
    (task) => task.completed
  ).length;

  const pendingCount = tasks.length - completedCount;

  const selectedCompleted = selectedTasks.filter(
    (task) => task.completed
  ).length;

  // Calendar generation
  const calendarDays = useMemo(() => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ date: string; day: number } | null> = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const current = new Date(year, month, day);

      cells.push({
        date: localDateString(current),
        day,
      });
    }

    return cells;
  }, [monthDate]);

  function changeMonth(amount: number) {
    setMonthDate(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() + amount,
          1
        )
    );
  }

  // Reset add form
  function resetAddForm() {
    setTitle("");
    setDate(selectedDate);
    setStartTime("09:00");
    setEndTime("10:00");
    setCategory("Study");
    setPriority("Medium");
    setNotes("");
    setError("");
    setShowForm(false);
  }

  // Add activity
  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Please enter an activity name.");
      return;
    }

    if (!date) {
      setError("Please select an activity date.");
      return;
    }

    if (endTime <= startTime) {
      setError("End time must be later than start time.");
      return;
    }

    const newTask: PlannerTask = {
      id: crypto.randomUUID(),
      title: title.trim(),
      date,
      startTime,
      endTime,
      category,
      priority,
      completed: false,
      notes: notes.trim(),
    };

    const updatedTasks = [...tasks, newTask];

    persistTasks(updatedTasks);

    setSelectedDate(date);

    const parsedDate = new Date(`${date}T12:00:00`);

    setMonthDate(
      new Date(
        parsedDate.getFullYear(),
        parsedDate.getMonth(),
        1
      )
    );

    resetAddForm();
  }

  // Start editing an activity
  function startEdit(task: PlannerTask) {
    setEditingTaskId(task.id);

    setEditTitle(task.title);
    setEditDate(task.date);
    setEditStartTime(task.startTime);
    setEditEndTime(task.endTime);
    setEditCategory(task.category);
    setEditPriority(task.priority);
    setEditNotes(task.notes);

    setError("");
  }

  // Cancel editing
  function cancelEdit() {
    setEditingTaskId(null);
    setEditTitle("");
    setEditDate("");
    setEditStartTime("09:00");
    setEditEndTime("10:00");
    setEditCategory("Study");
    setEditPriority("Medium");
    setEditNotes("");
    setError("");
  }

  // Save edited activity
  function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!editTitle.trim()) {
      setError("Please enter an activity name.");
      return;
    }

    if (!editDate) {
      setError("Please select an activity date.");
      return;
    }

    if (editEndTime <= editStartTime) {
      setError("End time must be later than start time.");
      return;
    }

    const updatedTasks = tasks.map((task) =>
      task.id === editingTaskId
        ? {
            ...task,
            title: editTitle.trim(),
            date: editDate,
            startTime: editStartTime,
            endTime: editEndTime,
            category: editCategory,
            priority: editPriority,
            notes: editNotes.trim(),
          }
        : task
    );

    persistTasks(updatedTasks);

    setSelectedDate(editDate);

    const parsedDate = new Date(`${editDate}T12:00:00`);

    setMonthDate(
      new Date(
        parsedDate.getFullYear(),
        parsedDate.getMonth(),
        1
      )
    );

    cancelEdit();
  }

  // Toggle completion
  function toggleTask(id: string) {
    const updatedTasks = tasks.map((task) =>
      task.id === id
        ? { ...task, completed: !task.completed }
        : task
    );

    persistTasks(updatedTasks);
  }

  // Delete activity
  function deleteTask(id: string) {
    const updatedTasks = tasks.filter(
      (task) => task.id !== id
    );

    persistTasks(updatedTasks);

    if (editingTaskId === id) {
      cancelEdit();
    }
  }

  // Format date
  function formatDate(value: string) {
    return new Date(`${value}T12:00:00`).toLocaleDateString(
      undefined,
      {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  }

  if (!loaded || !profile) {
    return (
      <main className="min-h-screen bg-[var(--background)] p-8 text-[var(--foreground)]">
        {error || "Loading your planner..."}
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)]">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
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
              <CalendarDays size={20} />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Personal planner
              </span>
            </div>

            <h1 className="text-3xl font-bold">
              Calendar & Daily Planner
            </h1>

            <p className="mt-2 text-sm text-[var(--muted)]">
              Plan your study, work and personal activities,{" "}
              {readProfileName(profile)}.
            </p>
          </div>

          <button
            onClick={() => {
              setDate(selectedDate);
              setShowForm(true);
              setError("");
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500"
          >
            <Plus size={17} />
            Add activity
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {[
            {
              label: "Total activities",
              value: tasks.length,
              icon: ListTodo,
            },
            {
              label: "Completed",
              value: completedCount,
              icon: CheckCircle2,
            },
            {
              label: "Pending",
              value: pendingCount,
              icon: Clock3,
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
        </div>

        {/* Add Activity Form */}
        {showForm && (
          <form
            onSubmit={addTask}
            className="mb-6 rounded-2xl border border-violet-500/30 bg-[var(--card)] p-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Create an activity
              </h2>

              <button
                type="button"
                onClick={resetAddForm}
                className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                Cancel
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="md:col-span-2">
                <span className="mb-2 block text-xs text-[var(--muted)]">
                  Activity name *
                </span>

                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Revise Machine Learning"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                />
              </label>

              <label>
                <span className="mb-2 block text-xs text-[var(--muted)]">
                  Date
                </span>

                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                />
              </label>

              <label>
                <span className="mb-2 block text-xs text-[var(--muted)]">
                  Category
                </span>

                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                >
                  {CATEGORIES.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label>
                <span className="mb-2 block text-xs text-[var(--muted)]">
                  Start time
                </span>

                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                />
              </label>

              <label>
                <span className="mb-2 block text-xs text-[var(--muted)]">
                  End time
                </span>

                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                />
              </label>

              <label>
                <span className="mb-2 block text-xs text-[var(--muted)]">
                  Priority
                </span>

                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(
                      e.target.value as PlannerTask["priority"]
                    )
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </label>

              <label>
                <span className="mb-2 block text-xs text-[var(--muted)]">
                  Notes (optional)
                </span>

                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add a short note..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                />
              </label>
            </div>

            {error && (
              <p className="mt-3 text-sm text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500"
            >
              <Plus size={16} />
              Save activity
            </button>
          </form>
        )}

        {/* Calendar and Daily Schedule */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">

                    {/* Calendar */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Calendar</h2>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => changeMonth(-1)}
                  className="rounded-lg border border-[var(--border)] p-2 hover:bg-[var(--card-secondary)]"
                  aria-label="Previous month"
                >
                  <ChevronLeft size={17} />
                </button>

                <span className="min-w-32 text-center text-sm font-medium">
                  {monthDate.toLocaleDateString(undefined, {
                    month: "long",
                    year: "numeric",
                  })}
                </span>

                <button
                  onClick={() => changeMonth(1)}
                  className="rounded-lg border border-[var(--border)] p-2 hover:bg-[var(--card-secondary)]"
                  aria-label="Next month"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>

            <div className="mb-2 grid grid-cols-7 text-center text-xs text-[var(--muted)]">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (day) => (
                  <div key={day} className="py-2">
                    {day}
                  </div>
                )
              )}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell, index) => {
                if (!cell) {
                  return <div key={`empty-${index}`} />;
                }

                const dayTasks = tasks.filter(
                  (task) => task.date === cell.date
                );

                const isSelected = selectedDate === cell.date;

                const isToday =
                  localDateString(new Date()) === cell.date;

                return (
                  <button
                    key={cell.date}
                    onClick={() => setSelectedDate(cell.date)}
                    className={`relative flex min-h-12 flex-col items-center justify-center rounded-xl text-sm transition sm:min-h-16 ${
                      isSelected
                        ? "bg-violet-600 text-white"
                        : "text-[var(--foreground)] hover:bg-[var(--card-secondary)]"
                    } ${
                      isToday && !isSelected
                        ? "border border-violet-500"
                        : ""
                    }`}
                  >
                    {cell.day}

                    {dayTasks.length > 0 && (
                      <span className="mt-1 flex gap-0.5">
                        {dayTasks.slice(0, 3).map((task) => (
                          <span
                            key={task.id}
                            className={`h-1 w-1 rounded-full ${
                              task.completed
                                ? "bg-emerald-400"
                                : isSelected
                                  ? "bg-white"
                                  : "bg-violet-500"
                            }`}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap gap-4 text-xs text-[var(--muted)]">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-violet-500" />
                Has activities
              </span>

              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full border border-violet-500" />
                Today
              </span>
            </div>
          </section>

          {/* Daily Schedule */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className="mb-5">
              <p className="text-xs font-semibold text-violet-500">
                DAILY SCHEDULE
              </p>

              <h2 className="mt-1 text-lg font-semibold">
                {formatDate(selectedDate)}
              </h2>

              <p className="mt-1 text-xs text-[var(--muted)]">
                {selectedCompleted} of {selectedTasks.length} activities
                completed
              </p>
            </div>

            {selectedTasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] px-4 py-10 text-center">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
                  <Sparkles size={20} />
                </div>

                <p className="font-medium">
                  Nothing planned for this day
                </p>

                <p className="mt-1 text-xs text-[var(--muted)]">
                  Add an activity to start organizing your day.
                </p>

                <button
                  onClick={() => {
                    setDate(selectedDate);
                    setShowForm(true);
                    setError("");
                  }}
                  className="mt-4 text-sm font-medium text-violet-500 hover:text-violet-400"
                >
                  + Add activity
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`rounded-xl border p-4 ${
                      task.completed
                        ? "border-emerald-500/20 bg-emerald-500/5"
                        : "border-[var(--border)] bg-[var(--card-secondary)]"
                    }`}
                  >
                    {editingTaskId === task.id ? (
                      /* Edit Activity Form */
                      <form onSubmit={saveEdit} className="space-y-4">
                        <h3 className="font-semibold text-violet-500">
                          Edit Activity
                        </h3>

                        <label className="block">
                          <span className="mb-2 block text-xs text-[var(--muted)]">
                            Activity name *
                          </span>

                          <input
                            value={editTitle}
                            onChange={(e) =>
                              setEditTitle(e.target.value)
                            }
                            className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                          />
                        </label>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <label>
                            <span className="mb-2 block text-xs text-[var(--muted)]">
                              Date
                            </span>

                            <input
                              type="date"
                              value={editDate}
                              onChange={(e) =>
                                setEditDate(e.target.value)
                              }
                              className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                            />
                          </label>

                          <label>
                            <span className="mb-2 block text-xs text-[var(--muted)]">
                              Category
                            </span>

                            <select
                              value={editCategory}
                              onChange={(e) =>
                                setEditCategory(e.target.value)
                              }
                              className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                            >
                              {CATEGORIES.map((item) => (
                                <option key={item}>{item}</option>
                              ))}
                            </select>
                          </label>

                          <label>
                            <span className="mb-2 block text-xs text-[var(--muted)]">
                              Start time
                            </span>

                            <input
                              type="time"
                              value={editStartTime}
                              onChange={(e) =>
                                setEditStartTime(e.target.value)
                              }
                              className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                            />
                          </label>

                          <label>
                            <span className="mb-2 block text-xs text-[var(--muted)]">
                              End time
                            </span>

                            <input
                              type="time"
                              value={editEndTime}
                              onChange={(e) =>
                                setEditEndTime(e.target.value)
                              }
                              className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                            />
                          </label>

                          <label>
                            <span className="mb-2 block text-xs text-[var(--muted)]">
                              Priority
                            </span>

                            <select
                              value={editPriority}
                              onChange={(e) =>
                                setEditPriority(
                                  e.target.value as PlannerTask["priority"]
                                )
                              }
                              className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                            >
                              <option>Low</option>
                              <option>Medium</option>
                              <option>High</option>
                            </select>
                          </label>

                          <label>
                            <span className="mb-2 block text-xs text-[var(--muted)]">
                              Notes
                            </span>

                            <input
                              value={editNotes}
                              onChange={(e) =>
                                setEditNotes(e.target.value)
                              }
                              placeholder="Add a short note..."
                              className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                            />
                          </label>
                        </div>

                        {error && (
                          <p className="text-sm text-red-400">
                            {error}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
                          >
                            <Save size={15} />
                            Save Changes
                          </button>

                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--foreground)] hover:bg-[var(--card)]"
                          >
                            <X size={15} />
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      /* Activity Display */
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => toggleTask(task.id)}
                          className={`mt-0.5 ${
                            task.completed
                              ? "text-emerald-500"
                              : "text-[var(--muted)] hover:text-violet-500"
                          }`}
                          aria-label={
                            task.completed
                              ? "Mark pending"
                              : "Mark completed"
                          }
                        >
                          {task.completed ? (
                            <CheckCircle2 size={19} />
                          ) : (
                            <Circle size={19} />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <p
                            className={`font-medium ${
                              task.completed
                                ? "text-[var(--muted)] line-through"
                                : "text-[var(--foreground)]"
                            }`}
                          >
                            {task.title}
                          </p>

                          <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--muted)]">
                            <Clock3 size={12} />
                            {task.startTime} – {task.endTime}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                            <span className="rounded-full bg-[var(--card)] px-2 py-1 text-[var(--muted)]">
                              {task.category}
                            </span>

                            <span
                              className={`rounded-full px-2 py-1 ${
                                task.priority === "High"
                                  ? "bg-red-500/10 text-red-500"
                                  : task.priority === "Medium"
                                    ? "bg-amber-500/10 text-amber-500"
                                    : "bg-emerald-500/10 text-emerald-500"
                              }`}
                            >
                              {task.priority} priority
                            </span>
                          </div>

                          {task.notes && (
                            <p className="mt-2 text-xs text-[var(--muted)]">
                              {task.notes}
                            </p>
                          )}
                        </div>

                        {/* Edit and Delete */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => startEdit(task)}
                            className="rounded-lg p-2 text-violet-500 hover:bg-violet-500/10"
                            aria-label="Edit activity"
                            title="Edit activity"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            onClick={() => deleteTask(task.id)}
                            className="rounded-lg p-2 text-[var(--muted)] hover:bg-red-500/10 hover:text-red-500"
                            aria-label="Delete activity"
                            title="Delete activity"
                          >
                            <Trash2 size={15} />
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

        {error && !showForm && editingTaskId === null && (
          <p className="mt-4 text-center text-sm text-red-400">
            {error}
          </p>
        )}

        <p className="mt-5 text-center text-xs text-[var(--muted)]">
          Your planner is saved locally in this browser on this device.
          It does not sync across devices.
        </p>
      </div>
    </main>
  );
}