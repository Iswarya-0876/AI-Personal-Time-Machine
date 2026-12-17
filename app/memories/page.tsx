"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest, getAccessToken } from "@/lib/api";

type Memory = {
  id: string;
  content: string;
  memory_type: string;
  created_at: string;
};

export default function MemoriesPage() {
  const router = useRouter();
  const [items, setItems] = useState<Memory[]>([]);
  const [content, setContent] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setError("");
    setLoading(true);
    try {
      const r = await apiRequest<{ memories: Memory[] }>("/ai/memory/list");
      setItems(r.memories);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load memories."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace("/login");
      return;
    }
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setBusy(true);
    setError("");
    try {
      await apiRequest("/ai/memory", {
        method: "POST",
        body: JSON.stringify({ content: content.trim(), memory_type: "note" }),
      });
      setContent("");
      setSearchQuery("");
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save memory."
      );
    } finally {
      setBusy(false);
    }
  }

  async function runSearch(e: FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) {
      await load();
      return;
    }
    setSearching(true);
    setError("");
    try {
      const r = await apiRequest<{ query: string; results: Memory[] }>(
        `/ai/memory/search?q=${encodeURIComponent(searchQuery.trim())}&top_k=20`
      );
      setItems(r.results);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Memory search failed."
      );
    } finally {
      setSearching(false);
    }
  }

  async function remove(id: string) {
    setError("");
    try {
      await apiRequest(`/ai/memory/${id}`, { method: "DELETE" });
      setItems((current) => current.filter((x) => x.id !== id));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not delete memory."
      );
    }
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/dashboard"
          className="text-sm font-medium text-violet-500 hover:underline"
        >
          ← Dashboard
        </Link>

        <h1 className="mt-5 text-3xl font-bold">Personal Memories</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Saved privately to your account and indexed for RAG retrieval. The
          assistant and Digital Twin retrieve matching memories when answering
          personal questions.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
          >
            {error}
          </p>
        )}

        <form
          onSubmit={add}
          className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5"
        >
          <label className="block text-sm font-medium">
            Add a memory
            <textarea
              required
              maxLength={10000}
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] p-3 text-sm outline-none focus:border-violet-500"
              placeholder="Record a goal, preference, milestone, or context you want the assistant to remember."
            />
          </label>
          <button
            disabled={busy}
            className="mt-3 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save memory"}
          </button>
        </form>

        <form onSubmit={runSearch} className="mt-5 flex flex-wrap gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search memories semantically or by keyword..."
            className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            disabled={searching}
            className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm font-medium transition hover:bg-[var(--card-secondary)] disabled:opacity-50"
          >
            {searching ? "Searching…" : "Search"}
          </button>
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                void load();
              }}
              className="rounded-xl border border-[var(--border)] px-3 py-2.5 text-sm text-[var(--muted)] hover:bg-[var(--card-secondary)]"
            >
              Reset
            </button>
          )}
        </form>

        <div className="mt-5 space-y-3">
          {loading ? (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 text-center text-sm text-[var(--muted)]">
              Loading saved memories…
            </p>
          ) : items.length ? (
            items.map((m) => (
              <article
                key={m.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 sm:flex-row"
              >
                <div>
                  <p className="whitespace-pre-wrap text-sm leading-6">
                    {m.content}
                  </p>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    {m.memory_type} · {new Date(m.created_at).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => void remove(m.id)}
                  className="self-start rounded-lg border border-red-400/30 px-3 py-2 text-xs text-red-400 transition hover:bg-red-500/10"
                >
                  Delete
                </button>
              </article>
            ))
          ) : (
            <p className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--muted)]">
              No saved memories found.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
