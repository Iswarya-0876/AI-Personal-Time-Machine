"use client";

import { useEffect, useMemo, useState } from "react";
import {
  History,
  Plus,
  Search,
  Filter,
  Pencil,
  Trash2,
  X,
  Save,
  CalendarDays,
  Clock,
  Sparkles,
  Flag,
} from "lucide-react";

type TimelineEvent = {
  id: string;
  title: string;
  description: string;
  date: string;
  category: string;
  createdAt: string;
};

const STORAGE_KEY = "chronosphere-timeline";

const categories = [
  "Personal",
  "Education",
  "Career",
  "Achievement",
  "Project",
  "Other",
];

export default function TimelinePage() {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState("Personal");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Load timeline events
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);

        if (stored) {
          setEvents(JSON.parse(stored) as TimelineEvent[]);
        }
      } catch {
        console.error("Unable to load timeline events.");
      } finally {
        setLoaded(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Save timeline events
  useEffect(() => {
    if (loaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    }
  }, [events, loaded]);

  // Search, filter and sort
  const filteredEvents = useMemo(() => {
    return events
      .filter((event) => {
        const matchesSearch =
          event.title.toLowerCase().includes(search.toLowerCase()) ||
          event.description.toLowerCase().includes(search.toLowerCase());

        const matchesCategory =
          filter === "All" || event.category === filter;

        return matchesSearch && matchesCategory;
      })
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
      );
  }, [events, search, filter]);

  // Reset form
  const resetForm = () => {
    setTitle("");
    setDescription("");
    setDate("");
    setCategory("Personal");
    setEditingId(null);
    setIsFormOpen(false);
  };

  // Add or update event
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!title.trim() || !description.trim() || !date) {
      return;
    }

    if (editingId) {
      setEvents((previous) =>
        previous.map((event) =>
          event.id === editingId
            ? {
                ...event,
                title: title.trim(),
                description: description.trim(),
                date,
                category,
              }
            : event
        )
      );
    } else {
      const newEvent: TimelineEvent = {
        id: crypto.randomUUID(),
        title: title.trim(),
        description: description.trim(),
        date,
        category,
        createdAt: new Date().toISOString(),
      };

      setEvents((previous) => [...previous, newEvent]);
    }

    resetForm();
  };

  // Edit event
  const handleEdit = (event: TimelineEvent) => {
    setTitle(event.title);
    setDescription(event.description);
    setDate(event.date);
    setCategory(event.category);
    setEditingId(event.id);
    setIsFormOpen(true);
  };

  // Delete event
  const handleDelete = (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this timeline event?"
    );

    if (confirmed) {
      setEvents((previous) =>
        previous.filter((event) => event.id !== id)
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
          Loading historical timeline...
        </p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-violet-500">
              <History size={22} />
              <span className="text-xs font-bold uppercase tracking-widest">
                AI Personal Time Machine
              </span>
            </div>

            <h1 className="text-3xl font-bold sm:text-4xl">
              Historical Timeline
            </h1>

            <p className="mt-2 text-sm text-[var(--muted)]">
              Capture your past experiences, milestones and achievements.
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
            Add Event
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <History className="mb-3 text-violet-500" size={23} />
            <p className="text-sm text-[var(--muted)]">Total Events</p>
            <p className="mt-1 text-3xl font-bold">{events.length}</p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <Flag className="mb-3 text-cyan-500" size={23} />
            <p className="text-sm text-[var(--muted)]">Categories</p>
            <p className="mt-1 text-3xl font-bold">
              {new Set(events.map((event) => event.category)).size}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <Sparkles className="mb-3 text-amber-500" size={23} />
            <p className="text-sm text-[var(--muted)]">Milestones</p>
            <p className="mt-1 text-3xl font-bold">
              {events.filter((event) => event.category === "Achievement").length}
            </p>
          </div>
        </div>

        {/* Add / Edit Event Form */}
        {isFormOpen && (
          <section className="mb-8 rounded-2xl border border-violet-500/30 bg-[var(--card)] p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {editingId ? "Edit Timeline Event" : "Add New Event"}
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
                <label htmlFor="event-title" className="mb-2 block text-sm font-medium">
                  Event Title
                </label>
                <input
                  id="event-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter event title"
                  maxLength={100}
                  required
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="event-date" className="mb-2 block text-sm font-medium">
                    Event Date
                  </label>
                  <input
                    id="event-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label htmlFor="event-category" className="mb-2 block text-sm font-medium">
                    Category
                  </label>
                  <select
                    id="event-category"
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
                <label htmlFor="event-description" className="mb-2 block text-sm font-medium">
                  Description
                </label>
                <textarea
                  id="event-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe this event or milestone..."
                  rows={4}
                  maxLength={2000}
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
                  {editingId ? "Update Event" : "Save Event"}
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
              placeholder="Search timeline events..."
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

        {/* Timeline */}
        <section>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold">
              Your Life Timeline
            </h2>
            <span className="text-sm text-[var(--muted)]">
              {filteredEvents.length} events
            </span>
          </div>

          {filteredEvents.length > 0 ? (
            <div className="relative ml-3 border-l-2 border-violet-500/30 pl-7 sm:ml-6 sm:pl-10">
              {filteredEvents.map((event) => (
                <article
                  key={event.id}
                  className="relative mb-7 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 transition hover:border-violet-500/40 sm:p-6"
                >
                  {/* Timeline Marker */}
                  <div className="absolute -left-[37px] top-7 flex h-5 w-5 items-center justify-center rounded-full border-4 border-[var(--background)] bg-violet-500 sm:-left-[50px]">
                    <span className="h-2 w-2 rounded-full bg-white" />
                  </div>

                  {/* Event Date */}
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-violet-500">
                      <CalendarDays size={16} />
                      {formatDate(event.date)}
                    </span>

                    <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-600 dark:text-cyan-300">
                      {event.category}
                    </span>
                  </div>

                  {/* Event Details */}
                  <h3 className="text-lg font-bold">
                    {event.title}
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-[var(--muted)]">
                    {event.description}
                  </p>

                  {/* Actions */}
                  <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
                    <span className="flex items-center gap-2 text-xs text-[var(--muted)]">
                      <Clock size={14} />
                      Added {formatDate(event.createdAt.slice(0, 10))}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(event)}
                        aria-label={`Edit ${event.title}`}
                        className="rounded-lg p-2 text-violet-500 transition hover:bg-violet-500/10"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        onClick={() => handleDelete(event.id)}
                        aria-label={`Delete ${event.title}`}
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
                <History size={30} />
              </div>

              <h3 className="text-lg font-bold">
                {search || filter !== "All"
                  ? "No matching events"
                  : "Your timeline is empty"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
                {search || filter !== "All"
                  ? "Try changing your search or category filter."
                  : "Start recording your important experiences, achievements and milestones."}
              </p>

              {!search && filter === "All" && (
                <button
                  onClick={() => setIsFormOpen(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                >
                  <Plus size={17} />
                  Add First Event
                </button>
              )}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="mt-12 border-t border-[var(--border)] pt-6 text-center text-xs text-[var(--muted)]">
          AI Personal Time Machine · Every moment tells a story.
        </footer>
      </div>
    </main>
  );
}