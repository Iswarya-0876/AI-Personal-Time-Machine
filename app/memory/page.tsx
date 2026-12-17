"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Brain,
  Plus,
  Search,
  Trash2,
  Pencil,
  X,
  Save,
  Database,
  CalendarDays,
  Tag,
  Filter,
  Sparkles,
} from "lucide-react";

type Memory = {
  id: string;
  title: string;
  content: string;
  category: string;
  createdAt: string;
};

const STORAGE_KEY = "chronosphere-memories";

const categories = [
  "Personal",
  "Education",
  "Career",
  "Projects",
  "Goals",
  "Other",
];

export default function MemoryPage() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Personal");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Load memories from localStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);

        if (stored) {
          setMemories(JSON.parse(stored) as Memory[]);
        }
      } catch {
        console.error("Unable to load memories.");
      } finally {
        setLoaded(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Save memories to localStorage
  useEffect(() => {
    if (loaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
    }
  }, [memories, loaded]);

  // Search and category filtering
  const filteredMemories = useMemo(() => {
    return memories.filter((memory) => {
      const matchesSearch =
        memory.title.toLowerCase().includes(search.toLowerCase()) ||
        memory.content.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        filter === "All" || memory.category === filter;

      return matchesSearch && matchesCategory;
    });
  }, [memories, search, filter]);

  // Reset form
  const resetForm = () => {
    setTitle("");
    setContent("");
    setCategory("Personal");
    setEditingId(null);
    setIsFormOpen(false);
  };

  // Add or update memory
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      return;
    }

    if (editingId) {
      setMemories((previous) =>
        previous.map((memory) =>
          memory.id === editingId
            ? {
                ...memory,
                title: title.trim(),
                content: content.trim(),
                category,
              }
            : memory
        )
      );
    } else {
      const newMemory: Memory = {
        id: crypto.randomUUID(),
        title: title.trim(),
        content: content.trim(),
        category,
        createdAt: new Date().toISOString(),
      };

      setMemories((previous) => [newMemory, ...previous]);
    }

    resetForm();
  };

  // Edit memory
  const handleEdit = (memory: Memory) => {
    setTitle(memory.title);
    setContent(memory.content);
    setCategory(memory.category);
    setEditingId(memory.id);
    setIsFormOpen(true);
  };

  // Delete memory
  const handleDelete = (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this memory?"
    );

    if (confirmed) {
      setMemories((previous) =>
        previous.filter((memory) => memory.id !== id)
      );
    }
  };

  // Format date
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--background)]">
        <div className="text-sm text-[var(--muted)]">
          Loading memories...
        </div>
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
              <Brain size={22} />
              <span className="text-xs font-bold uppercase tracking-widest">
                AI Personal Time Machine
              </span>
            </div>

            <h1 className="text-3xl font-bold sm:text-4xl">
              Memory Management
            </h1>

            <p className="mt-2 text-sm text-[var(--muted)]">
              Store, organize and revisit your important memories.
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
            Add Memory
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <Database className="mb-3 text-violet-500" size={23} />
            <p className="text-sm text-[var(--muted)]">Total Memories</p>
            <p className="mt-1 text-3xl font-bold">{memories.length}</p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <Tag className="mb-3 text-cyan-500" size={23} />
            <p className="text-sm text-[var(--muted)]">Categories</p>
            <p className="mt-1 text-3xl font-bold">
              {new Set(memories.map((memory) => memory.category)).size}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <Sparkles className="mb-3 text-amber-500" size={23} />
            <p className="text-sm text-[var(--muted)]">Latest Memories</p>
            <p className="mt-1 text-3xl font-bold">
              {Math.min(memories.length, 5)}
            </p>
          </div>
        </div>

        {/* Add / Edit Form */}
        {isFormOpen && (
          <section className="mb-8 rounded-2xl border border-violet-500/30 bg-[var(--card)] p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {editingId ? "Edit Memory" : "Create New Memory"}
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
                <label
                  htmlFor="memory-title"
                  className="mb-2 block text-sm font-medium"
                >
                  Memory Title
                </label>
                <input
                  id="memory-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter memory title"
                  maxLength={100}
                  required
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none transition focus:border-violet-500"
                />
              </div>

              <div>
                <label
                  htmlFor="memory-category"
                  className="mb-2 block text-sm font-medium"
                >
                  Category
                </label>
                <select
                  id="memory-category"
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

              <div>
                <label
                  htmlFor="memory-content"
                  className="mb-2 block text-sm font-medium"
                >
                  Memory Details
                </label>
                <textarea
                  id="memory-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your memory here..."
                  rows={5}
                  maxLength={3000}
                  required
                  className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none transition focus:border-violet-500"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                >
                  <Save size={17} />
                  {editingId ? "Update Memory" : "Save Memory"}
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
        <section className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your memories..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-violet-500"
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

        {/* Memory List */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold">
              Your Memories
            </h2>
            <span className="text-sm text-[var(--muted)]">
              {filteredMemories.length} found
            </span>
          </div>

          {filteredMemories.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredMemories.map((memory) => (
                <article
                  key={memory.id}
                  className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 transition hover:border-violet-500/40 hover:shadow-lg"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                      <Brain size={22} />
                    </div>

                    <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-600 dark:text-violet-300">
                      {memory.category}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold">
                    {memory.title}
                  </h3>

                  <p className="mt-3 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--muted)]">
                    {memory.content}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
                    <span className="flex items-center gap-2 text-xs text-[var(--muted)]">
                      <CalendarDays size={14} />
                      {formatDate(memory.createdAt)}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(memory)}
                        aria-label={`Edit ${memory.title}`}
                        className="rounded-lg p-2 text-violet-500 transition hover:bg-violet-500/10"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        onClick={() => handleDelete(memory.id)}
                        aria-label={`Delete ${memory.title}`}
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
                <Database size={30} />
              </div>

              <h3 className="text-lg font-bold">
                {search || filter !== "All"
                  ? "No matching memories"
                  : "No memories yet"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
                {search || filter !== "All"
                  ? "Try changing your search or category filter."
                  : "Start building your personal memory library by adding your first memory."}
              </p>

              {!search && filter === "All" && (
                <button
                  onClick={() => setIsFormOpen(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                >
                  <Plus size={17} />
                  Add Your First Memory
                </button>
              )}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="mt-12 border-t border-[var(--border)] pt-6 text-center text-xs text-[var(--muted)]">
          AI Personal Time Machine · Your memories, preserved in one place.
        </footer>
      </div>
    </main>
  );
}