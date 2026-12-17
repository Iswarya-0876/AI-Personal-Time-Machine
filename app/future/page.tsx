"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest, getAccessToken } from "@/lib/api";

type Event = {
  time_horizon: string;
  domain: string;
  predicted_outcome: string;
  assumptions: string[];
  probability: number | null;
};

type Branch = {
  scenario_name: string;
  assumptions: string[];
  timeline_events: Event[];
};

type TwinResponse = {
  query: string;
  response: string;
  sources: Array<{ source_id: string; content: string; similarity?: number }>;
  agent_outputs: Record<string, unknown>;
  evaluation: {
    retrieval_relevance: number;
    answer_relevance: number;
    groundedness: number;
    source_coverage: number;
    latency_ms: number;
  };
};

export default function FuturePage() {
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [scenario, setScenario] = useState<Branch | null>(null);
  const [query, setQuery] = useState("");
  const [twinQuery, setTwinQuery] = useState("");
  const [twinResult, setTwinResult] = useState<TwinResponse | null>(null);
  const [error, setError] = useState("");
  const [twinError, setTwinError] = useState("");
  const [busy, setBusy] = useState(false);
  const [twinBusy, setTwinBusy] = useState(false);

  async function refresh() {
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest<{ timeline: Event[] }>(
        "/ai/timeline/generate",
        { method: "POST", body: "{}" }
      );
      setEvents(result.timeline);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load timeline."
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace("/login");
      return;
    }
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  async function runScenario(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setBusy(true);
    setError("");
    try {
      setScenario(
        await apiRequest<Branch>("/ai/simulation/scenario", {
          method: "POST",
          body: JSON.stringify({ what_if_query: query }),
        })
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Scenario request failed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function askTwin(e: FormEvent) {
    e.preventDefault();
    if (!twinQuery.trim()) return;
    setTwinBusy(true);
    setTwinError("");
    try {
      const data = await apiRequest<TwinResponse>("/ai/twin/query", {
        method: "POST",
        body: JSON.stringify({ query: twinQuery.trim() }),
      });
      setTwinResult(data);
    } catch (cause) {
      setTwinError(
        cause instanceof Error
          ? cause.message
          : "Digital Twin query failed."
      );
    } finally {
      setTwinBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] sm:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-violet-500 hover:underline"
          >
            ← Dashboard
          </Link>
          <div className="flex gap-3 text-sm">
            <Link
              href="/predictions"
              className="text-cyan-500 hover:underline"
            >
              Predictions
            </Link>
            <Link
              href="/memories"
              className="text-cyan-500 hover:underline"
            >
              Memories
            </Link>
            <Link
              href="/profile-data"
              className="text-cyan-500 hover:underline"
            >
              Profile Data
            </Link>
          </div>
        </div>

        <h1 className="mt-5 text-3xl font-bold">
          Digital Twin, Timeline &amp; What-If Scenarios
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Timeline cards describe your saved profile. Scenario comparisons show
          recorded user data and explicit assumptions; no probability is
          fabricated.
        </p>

        {/* Digital Twin Query */}
        <section className="mt-7 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Ask Your Digital Twin</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Queries the multi-agent coordinator grounded in your saved profile
            metrics and personal RAG memories.
          </p>
          <form onSubmit={askTwin} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              required
              value={twinQuery}
              onChange={(e) => setTwinQuery(e.target.value)}
              placeholder="e.g., Based on my saved goals and memories, what should I focus on next?"
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] px-4 py-3 text-sm outline-none focus:border-violet-500"
            />
            <button
              disabled={twinBusy}
              className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
            >
              {twinBusy ? "Querying Twin…" : "Ask Digital Twin"}
            </button>
          </form>

          {twinError && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
            >
              {twinError}
            </p>
          )}

          {twinResult && (
            <div className="mt-5 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] p-4">
              <p className="whitespace-pre-wrap text-sm leading-6">
                {twinResult.response}
              </p>
              <div className="flex flex-wrap gap-3 text-xs text-[var(--muted)]">
                <span>
                  Sources retrieved: {twinResult.sources.length}
                </span>
                <span>
                  Latency: {twinResult.evaluation.latency_ms} ms
                </span>
                <span>
                  Source coverage: {twinResult.evaluation.source_coverage}
                </span>
                {Object.keys(twinResult.agent_outputs).length > 0 && (
                  <span>
                    Agents: {Object.keys(twinResult.agent_outputs).join(", ")}
                  </span>
                )}
              </div>
              {twinResult.sources.length > 0 && (
                <div className="border-t border-[var(--border)] pt-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Retrieved Memory Sources
                  </p>
                  <ul className="space-y-1.5 text-xs text-[var(--muted)]">
                    {twinResult.sources.map((src, idx) => (
                      <li key={idx} className="rounded-lg border border-[var(--border)] p-2">
                        {src.content}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Timeline */}
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Profile Timeline</h2>
            <button
              onClick={() => void refresh()}
              disabled={busy}
              className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--card-secondary)] disabled:opacity-50"
            >
              {busy ? "Loading…" : "Refresh timeline"}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
            >
              {error}
            </p>
          )}

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {events.map((item, i) => (
              <article
                key={i}
                className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4"
              >
                <p className="text-xs font-semibold uppercase text-violet-500">
                  {item.domain} · {item.time_horizon}
                </p>
                <p className="mt-2 text-sm leading-6">
                  {item.predicted_outcome}
                </p>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  {item.assumptions.join(" ")}
                </p>
              </article>
            ))}
            {!events.length && !busy && (
              <p className="rounded-xl border border-dashed border-[var(--border)] p-6 text-sm text-[var(--muted)] md:col-span-2">
                No profile metrics are saved yet. Add them in{" "}
                <Link
                  className="text-cyan-500 underline"
                  href="/profile-data"
                >
                  Profile Data
                </Link>
                .
              </p>
            )}
          </div>
        </section>

        {/* Scenario Simulation */}
        <form
          onSubmit={runScenario}
          className="mt-9 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6"
        >
          <h2 className="text-xl font-semibold">Explore a What-If Scenario</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Describe a change you want to examine. The response is limited to
            recorded profile information and explicit assumptions.
          </p>
          <textarea
            required
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            rows={3}
            className="mt-4 w-full rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] p-3 text-sm outline-none focus:border-violet-500"
            placeholder="What if I study 2 extra hours each day?"
          />
          <button
            disabled={busy}
            className="mt-3 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            {busy ? "Generating…" : "Generate scenario"}
          </button>
        </form>

        {scenario && (
          <section className="mt-5 rounded-2xl border border-cyan-500/30 bg-cyan-500/[0.04] p-5">
            <h2 className="font-semibold">{scenario.scenario_name}</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[var(--muted)]">
              {scenario.assumptions.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
            {scenario.timeline_events.map((item, i) => (
              <p key={i} className="mt-3 text-sm">
                <span className="font-semibold capitalize">{item.domain}:</span>{" "}
                {item.predicted_outcome}
              </p>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
