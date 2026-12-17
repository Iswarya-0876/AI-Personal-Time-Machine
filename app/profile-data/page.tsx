"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest, getAccessToken } from "@/lib/api";

const fields = [
  ["age", "Age", "number"],
  ["education_level", "Education level", "text"],
  ["goal", "Current goal", "text"],
  ["cgpa", "CGPA (0–10)", "number"],
  ["study_hours_per_day", "Study hours per day", "number"],
  ["coding_hours_per_day", "Coding hours per day", "number"],
  ["exercise_hours_per_day", "Exercise hours per day", "number"],
  ["sleep_hours", "Sleep hours per day", "number"],
  ["attendance_percent", "Attendance (%)", "number"],
  ["certifications", "Certifications", "number"],
  ["projects_completed", "Completed projects", "number"],
  ["leetcode_problems", "Coding problems completed", "number"],
  ["github_commits_month", "GitHub commits this month", "number"],
  ["internships", "Internships", "number"],
  ["income_monthly", "Monthly income", "number"],
  ["monthly_expense", "Monthly expenses", "number"],
  ["savings", "Current savings", "number"],
  ["mood", "Current mood", "text"],
] as const;

type Profile = Record<string, string | number | null | undefined>;

export default function ProfileDataPage() {
  const router = useRouter();
  const [data, setData] = useState<Profile>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace("/login");
      return;
    }
    apiRequest<Profile>("/users/me")
      .then(setData)
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Could not load profile.")
      )
      .finally(() => setLoading(false));
  }, [router]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const result = await apiRequest<Profile>("/users/me", {
        method: "PUT",
        body: JSON.stringify(data),
      });
      setData(result);
      setNotice("Profile saved to your account.");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not save profile."
      );
    } finally {
      setSaving(false);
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
          <Link
            href="/predictions"
            className="text-sm font-medium text-cyan-500 underline"
          >
            View Predictions
          </Link>
        </div>

        <h1 className="mt-5 text-3xl font-bold">Prediction Profile</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
          Enter information you are comfortable storing. Prediction models use
          these fields and show validation results; outputs are estimates, not
          certainty.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
          >
            {error}
          </p>
        )}

        {notice && (
          <p className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-500">
            {notice}
          </p>
        )}

        <form
          onSubmit={save}
          className="mt-7 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-7"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fields.map(([key, label, type]) => (
              <label key={key} className="text-sm font-medium">
                <span className="text-[var(--muted)]">{label}</span>
                <input
                  type={type}
                  step={type === "number" ? "any" : undefined}
                  value={data[key] ?? ""}
                  onChange={(e) =>
                    setData((current) => ({
                      ...current,
                      [key]:
                        type === "number" && e.target.value !== ""
                          ? Number(e.target.value)
                          : e.target.value || null,
                    }))
                  }
                  className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] px-3 py-2.5 text-sm outline-none focus:border-violet-500"
                />
              </label>
            ))}
          </div>
          <button
            disabled={loading || saving}
            className="mt-6 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            {loading
              ? "Loading profile…"
              : saving
              ? "Saving…"
              : "Save profile"}
          </button>
        </form>

        <p className="mt-4 text-xs text-[var(--muted)]">
          Optional fields remain blank until you provide them. Unsupported
          outcomes are reported without a fabricated score.
        </p>
      </div>
    </main>
  );
}
