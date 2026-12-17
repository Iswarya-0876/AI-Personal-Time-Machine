"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest, getAccessToken } from "@/lib/api";

type Result = {
  domain: string;
  prediction_outcome: string;
  confidence_score: number | null;
  supported: boolean;
  validation_metrics: Record<string, number>;
  reasoning_trace: string[];
};

const domains = [
  "career",
  "health",
  "habit",
  "goal",
  "academic",
  "finance",
  "productivity",
];

export default function PredictionsPage() {
  const router = useRouter();
  const [results, setResults] = useState<Record<string, Result>>({});
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace("/login");
    }
  }, [router]);

  async function load(domain: string) {
    setLoading(domain);
    setError("");
    try {
      const result = await apiRequest<Result>(`/ai/predict/${domain}`);
      setResults((current) => ({ ...current, [domain]: result }));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load prediction."
      );
    } finally {
      setLoading("");
    }
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-violet-500 hover:underline"
          >
            ← Dashboard
          </Link>
          <Link
            className="text-sm font-medium text-cyan-500 underline"
            href="/profile-data"
          >
            Complete profile data
          </Link>
        </div>

        <h1 className="mt-5 text-3xl font-bold">Data-Based Projections</h1>
        <p className="mt-2 max-w-3xl text-sm text-[var(--muted)]">
          Models are trained on the project dataset and checked against held-out
          records. A personalized estimate appears only when validation and
          required profile inputs are adequate. Estimates are not guaranteed
          outcomes.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
          >
            {error}
          </p>
        )}

        <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {domains.map((domain) => {
            const r = results[domain];
            return (
              <section
                key={domain}
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold capitalize">{domain}</h2>
                  <button
                    disabled={!!loading}
                    onClick={() => void load(domain)}
                    className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
                  >
                    {loading === domain
                      ? "Loading…"
                      : r
                      ? "Refresh"
                      : "Run estimate"}
                  </button>
                </div>

                {r ? (
                  <>
                    <p className="mt-4 text-sm leading-6">
                      {r.prediction_outcome}
                    </p>
                    <p className="mt-3 text-xs text-[var(--muted)]">
                      {r.supported
                        ? `Held-out MAE ${r.validation_metrics.mae?.toFixed(2)} · R² ${r.validation_metrics.r2?.toFixed(2)} · n=${r.validation_metrics.validation_rows}`
                        : "No validated personal estimate available."}
                    </p>
                    <ul className="mt-3 space-y-1 text-xs text-[var(--muted)]">
                      {r.reasoning_trace.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="mt-5 text-sm text-[var(--muted)]">
                    Run to check available inputs and dataset validation.
                  </p>
                )}
              </section>
            );
          })}
        </div>

        <p className="mt-6 text-xs text-[var(--muted)]">
          A confidence percentage is intentionally omitted because the training
          dataset does not establish calibrated probabilities.
        </p>
      </div>
    </main>
  );
}
