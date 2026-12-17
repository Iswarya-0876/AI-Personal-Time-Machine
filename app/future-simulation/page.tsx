"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Telescope,
  Plus,
  Search,
  Filter,
  Pencil,
  Trash2,
  X,
  Save,
  CalendarDays,
  Target,
  Sparkles,
  GitBranch,
  TrendingUp,
} from "lucide-react";

type Scenario = {
  id: string;
  title: string;
  description: string;
  targetDate: string;
  goal: string;
  outcome: string;
  category: string;
  createdAt: string;
};

const STORAGE_KEY = "chronosphere-future-scenarios";

const categories = [
  "Career",
  "Education",
  "Personal",
  "Financial",
  "Health",
  "Other",
];

export default function FutureSimulationPage() {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [goal, setGoal] = useState("");
  const [outcome, setOutcome] = useState("");
  const [category, setCategory] = useState("Career");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Load scenarios
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);

        if (stored) {
          setScenarios(JSON.parse(stored) as Scenario[]);
        }
      } catch {
        console.error("Unable to load scenarios.");
      } finally {
        setLoaded(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Save scenarios
  useEffect(() => {
    if (loaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scenarios));
    }
  }, [scenarios, loaded]);

  // Search and filter
  const filteredScenarios = useMemo(() => {
    return scenarios
      .filter((scenario) => {
        const matchesSearch =
          scenario.title.toLowerCase().includes(search.toLowerCase()) ||
          scenario.description.toLowerCase().includes(search.toLowerCase()) ||
          scenario.goal.toLowerCase().includes(search.toLowerCase());

        const matchesCategory =
          filter === "All" || scenario.category === filter;

        return matchesSearch && matchesCategory;
      })
      .sort(
        (a, b) =>
          new Date(a.targetDate).getTime() -
          new Date(b.targetDate).getTime()
      );
  }, [scenarios, search, filter]);

  // Reset form
  const resetForm = () => {
    setTitle("");
    setDescription("");
    setTargetDate("");
    setGoal("");
    setOutcome("");
    setCategory("Career");
    setEditingId(null);
    setIsFormOpen(false);
  };

  // Add or update scenario
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (
      !title.trim() ||
      !description.trim() ||
      !targetDate ||
      !goal.trim() ||
      !outcome.trim()
    ) {
      return;
    }

    if (editingId) {
      setScenarios((previous) =>
        previous.map((scenario) =>
          scenario.id === editingId
            ? {
                ...scenario,
                title: title.trim(),
                description: description.trim(),
                targetDate,
                goal: goal.trim(),
                outcome: outcome.trim(),
                category,
              }
            : scenario
        )
      );
    } else {
      const newScenario: Scenario = {
        id: crypto.randomUUID(),
        title: title.trim(),
        description: description.trim(),
        targetDate,
        goal: goal.trim(),
        outcome: outcome.trim(),
        category,
        createdAt: new Date().toISOString(),
      };

      setScenarios((previous) => [...previous, newScenario]);
    }

    resetForm();
  };

  // Edit scenario
  const handleEdit = (scenario: Scenario) => {
    setTitle(scenario.title);
    setDescription(scenario.description);
    setTargetDate(scenario.targetDate);
    setGoal(scenario.goal);
    setOutcome(scenario.outcome);
    setCategory(scenario.category);
    setEditingId(scenario.id);
    setIsFormOpen(true);
  };

  // Delete scenario
  const handleDelete = (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this scenario?"
    );

    if (confirmed) {
      setScenarios((previous) =>
        previous.filter((scenario) => scenario.id !== id)
      );
    }
  };

  // Format date
  const formatDate = (value: string) => {
    return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--background)]">
        <p className="text-sm text-[var(--muted)]">
          Loading future scenarios...
        </p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-violet-500">
              <Telescope size={22} />
              <span className="text-xs font-bold uppercase tracking-widest">
                AI Personal Time Machine
              </span>
            </div>

            <h1 className="text-3xl font-bold sm:text-4xl">
              Future Scenario Simulation
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
              Explore possible futures, define your goals and plan different
              paths toward your desired outcomes.
            </p>
          </div>

          <button
            onClick={() => {
              resetForm();
              setIsFormOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            <Plus size={18} />
            Create Scenario
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <GitBranch className="mb-3 text-violet-500" size={23} />
            <p className="text-sm text-[var(--muted)]">Total Scenarios</p>
            <p className="mt-1 text-3xl font-bold">{scenarios.length}</p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <Target className="mb-3 text-cyan-500" size={23} />
            <p className="text-sm text-[var(--muted)]">Goals Defined</p>
            <p className="mt-1 text-3xl font-bold">{scenarios.length}</p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <TrendingUp className="mb-3 text-amber-500" size={23} />
            <p className="text-sm text-[var(--muted)]">Future Plans</p>
            <p className="mt-1 text-3xl font-bold">{scenarios.length}</p>
          </div>
        </div>

        {/* Create / Edit Scenario Form */}
        {isFormOpen && (
          <section className="mb-8 rounded-2xl border border-violet-500/30 bg-[var(--card)] p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {editingId ? "Edit Scenario" : "Create New Scenario"}
              </h2>

              <button
                onClick={resetForm}
                className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-[var(--card-secondary)]"
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="scenario-title" className="mb-2 block text-sm font-medium">
                  Scenario Title
                </label>
                <input
                  id="scenario-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Example: My future career as an AI Engineer"
                  maxLength={100}
                  required
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="scenario-date" className="mb-2 block text-sm font-medium">
                    Target Date
                  </label>
                  <input
                    id="scenario-date"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label htmlFor="scenario-category" className="mb-2 block text-sm font-medium">
                    Category
                  </label>
                  <select
                    id="scenario-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none focus:border-violet-500"
                  >
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="scenario-description" className="mb-2 block text-sm font-medium">
                  Scenario Description
                </label>
                <textarea
                  id="scenario-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the future situation you want to explore..."
                  rows={3}
                  maxLength={2000}
                  required
                  className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label htmlFor="scenario-goal" className="mb-2 block text-sm font-medium">
                  Desired Goal
                </label>
                <textarea
                  id="scenario-goal"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="What do you want to achieve?"
                  rows={2}
                  maxLength={1000}
                  required
                  className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label htmlFor="scenario-outcome" className="mb-2 block text-sm font-medium">
                  Expected Outcome
                </label>
                <textarea
                  id="scenario-outcome"
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  placeholder="Describe the outcome you hope to achieve..."
                  rows={2}
                  maxLength={1000}
                  required
                  className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                >
                  <Save size={17} />
                  {editingId ? "Update Scenario" : "Save Scenario"}
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-[var(--border)] px-5 py-3 text-sm transition hover:bg-[var(--card-secondary)]"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

                {/* Search and Filter */}
        <section className="mb-8 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search future scenarios..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] py-3 pl-11 pr-4 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div className="relative sm:w-56">
            <Filter
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--card)] py-3 pl-11 pr-4 text-sm outline-none focus:border-violet-500"
            >
              <option value="All">All Categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Scenario Comparison */}
        <section className="mb-8">
          <div className="mb-5 flex items-center gap-2">
            <GitBranch size={21} className="text-violet-500" />
            <h2 className="text-xl font-bold">
              Explore Your Possible Futures
            </h2>
          </div>

          <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-500/10 to-cyan-500/5 p-6">
            <div className="flex items-start gap-3">
              <Sparkles size={22} className="mt-1 shrink-0 text-violet-500" />

              <div>
                <h3 className="font-semibold">
                  Plan Multiple Future Paths
                </h3>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  Create different scenarios to document possible goals,
                  decisions and outcomes. Compare your plans and decide
                  which direction you want to pursue. These are user-defined
                  scenarios, not AI-generated predictions.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {scenarios.slice(0, 3).map((scenario, index) => (
                <span
                  key={scenario.id}
                  className="rounded-full border border-violet-500/20 bg-[var(--card)] px-4 py-2 text-xs font-medium text-violet-600 dark:text-violet-300"
                >
                  Path {index + 1}: {scenario.title}
                </span>
              ))}

              {scenarios.length === 0 && (
                <span className="text-xs text-[var(--muted)]">
                  Your future paths will appear here after you create scenarios.
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Scenario List */}
        <section>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold">
              Your Future Scenarios
            </h2>

            <span className="text-sm text-[var(--muted)]">
              {filteredScenarios.length} scenarios
            </span>
          </div>

          {filteredScenarios.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2">
              {filteredScenarios.map((scenario) => (
                <article
                  key={scenario.id}
                  className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 transition hover:border-violet-500/40 hover:shadow-lg sm:p-6"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                      <Telescope size={22} />
                    </div>

                    <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-600 dark:text-cyan-300">
                      {scenario.category}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold">
                    {scenario.title}
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--muted)]">
                    {scenario.description}
                  </p>

                  <div className="mt-5 space-y-4 rounded-xl bg-[var(--card-secondary)] p-4">
                    <div>
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-violet-500">
                        <Target size={15} />
                        Desired Goal
                      </p>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                        {scenario.goal}
                      </p>
                    </div>

                    <div className="border-t border-[var(--border)] pt-4">
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-cyan-500">
                        <TrendingUp size={15} />
                        Expected Outcome
                      </p>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                        {scenario.outcome}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                    <span className="flex items-center gap-2 text-xs text-[var(--muted)]">
                      <CalendarDays size={14} />
                      Target: {formatDate(scenario.targetDate)}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(scenario)}
                        aria-label={`Edit ${scenario.title}`}
                        className="rounded-lg p-2 text-violet-500 transition hover:bg-violet-500/10"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        onClick={() => handleDelete(scenario.id)}
                        aria-label={`Delete ${scenario.title}`}
                        className="rounded-lg p-2 text-red-500 transition hover:bg-red-500/10"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)] px-5 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-500">
                <Telescope size={30} />
              </div>

              <h3 className="text-lg font-bold">
                {search || filter !== "All"
                  ? "No matching scenarios"
                  : "No future scenarios yet"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
                {search || filter !== "All"
                  ? "Try changing your search or category filter."
                  : "Start planning your future by creating your first scenario."}
              </p>

              {!search && filter === "All" && (
                <button
                  onClick={() => setIsFormOpen(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                >
                  <Plus size={17} />
                  Create First Scenario
                </button>
              )}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="mt-12 border-t border-[var(--border)] pt-6 text-center text-xs text-[var(--muted)]">
          AI Personal Time Machine · Your future starts with today&apos;s decisions.
        </footer>
      </div>
    </main>
  );
}