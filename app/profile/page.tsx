"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  UserRound,
  GraduationCap,
  Target,
  SlidersHorizontal,
  CheckCircle2,
  RotateCcw,
  Loader2,
  Sun,
  Moon,
} from "lucide-react";
import { useTheme } from "../providers";

type ProfileData = Record<string, unknown> & {
  name?: unknown;
};

type CurrentUser = {
  name?: string;
  [key: string]: unknown;
};

const labels: Record<string, string> = {
  name: "Full name",
  email: "Email address",
  mobile: "Mobile number",
  category: "User category",
  status: "Current status",
  educationLevel: "Education level",
  board: "Board",
  stream: "Stream",
  course: "Course",
  specialization: "Specialization",
  institution: "Institution",
  year: "Current year",
  semester: "Current semester",
  subjects: "Subjects",
  higherEducationSubjects: "Higher education subjects",
  goals: "Goals",
  challenges: "Challenges",
  dailyTime: "Available time per day",
  dailyRoutine: "Daily routine",
  strengths: "Strengths",
  weaknesses: "Areas to improve",
  learningStyle: "Learning style",
  targetDate: "Target date",
  additionalInfo: "Additional information",
  company: "Company",
  jobTitle: "Job title",
  experience: "Experience",
};

function labelFor(key: string) {
  return (
    labels[key] ||
    key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())
  );
}

function cloneProfile(profile: ProfileData): ProfileData {
  return JSON.parse(JSON.stringify(profile)) as ProfileData;
}

function EditableFields({
  data,
  onChange,
  path = [],
}: {
  data: ProfileData;
  onChange: (path: string[], value: unknown) => void;
  path?: string[];
}) {
  return (
    <div className="space-y-5">
      {Object.entries(data)
        .filter(
          ([key]) =>
            !["userId", "updatedAt", "createdAt", "id"].includes(key)
        )
        .map(([key, value]) => {
          const currentPath = [...path, key];

          if (value === null || value === undefined) {
            return null;
          }

          // Nested objects
          if (typeof value === "object" && !Array.isArray(value)) {
            return (
              <section
                key={key}
                className="rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] p-4"
              >
                <h3 className="mb-4 text-sm font-semibold text-violet-500">
                  {labelFor(key)}
                </h3>

                <EditableFields
                  data={value as ProfileData}
                  onChange={onChange}
                  path={currentPath}
                />
              </section>
            );
          }

          // Boolean values
          if (typeof value === "boolean") {
            return (
              <label
                key={key}
                className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] p-4 text-sm text-[var(--foreground)]"
              >
                {labelFor(key)}

                <input
                  type="checkbox"
                  checked={value}
                  onChange={(e) =>
                    onChange(currentPath, e.target.checked)
                  }
                  className="h-4 w-4 accent-violet-500"
                />
              </label>
            );
          }

          const isArray = Array.isArray(value);

          const displayValue = isArray
            ? (value as unknown[]).join(", ")
            : String(value);

          const isLong =
            /additional|routine|description|weakness|strength|challenge/i.test(
              key
            );

          const handleChange = (newValue: string) => {
            const finalValue = isArray
              ? newValue
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean)
              : newValue;

            onChange(currentPath, finalValue);
          };

          return (
            <label key={key} className="block">
              <span className="mb-2 block text-sm font-medium text-[var(--muted)]">
                {labelFor(key)}
                {isArray ? " (comma-separated)" : ""}
              </span>

              {isLong ? (
                <textarea
                  value={displayValue}
                  onChange={(e) => handleChange(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-violet-500"
                />
              ) : (
                <input
                  value={displayValue}
                  onChange={(e) => handleChange(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-violet-500"
                />
              )}
            </label>
          );
        })}
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [originalProfile, setOriginalProfile] =
    useState<ProfileData | null>(null);

  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load profile
  useEffect(() => {
    let timeoutId: number | undefined;

    try {
      const raw = localStorage.getItem("chronosphere-profile");

      const complete = localStorage.getItem(
        "chronosphere-onboarding-complete"
      );

      if (!raw || complete !== "true") {
        router.replace("/onboarding");
        return;
      }

      const parsed = JSON.parse(raw);

      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        throw new Error("Invalid profile data.");
      }

      const loadedProfile = parsed as ProfileData;
      const original = cloneProfile(loadedProfile);

      timeoutId = window.setTimeout(() => {
        setProfile(loadedProfile);
        setOriginalProfile(original);
        setError("");
        setLoading(false);
      }, 0);
    } catch {
      timeoutId = window.setTimeout(() => {
        setError(
          "Unable to load your profile. Please check your browser storage."
        );
        setLoading(false);
      }, 0);
    }

    return () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [router]);

  // Update nested profile values
  function updateAtPath(path: string[], value: unknown) {
    setProfile((previous) => {
      if (!previous || path.length === 0) {
        return previous;
      }

      const copy = cloneProfile(previous);
      let current: Record<string, unknown> = copy;

      for (const key of path.slice(0, -1)) {
        const existing = current[key];

        if (
          !existing ||
          typeof existing !== "object" ||
          Array.isArray(existing)
        ) {
          current[key] = {};
        }

        current = current[key] as Record<string, unknown>;
      }

      current[path[path.length - 1]] = value;

      return copy;
    });

    setSaved(false);
    setError("");
  }

  // Save profile
  function saveProfile() {
    if (!profile || saving) return;

    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const updatedProfile: ProfileData = {
        ...profile,
        updatedAt: new Date().toISOString(),
      };

      localStorage.setItem(
        "chronosphere-profile",
        JSON.stringify(updatedProfile)
      );

      const currentUserRaw = localStorage.getItem(
        "chronosphere-current-user"
      );

      if (currentUserRaw) {
        try {
          const currentUser = JSON.parse(
            currentUserRaw
          ) as CurrentUser;

          if (typeof updatedProfile.name === "string") {
            currentUser.name = updatedProfile.name.trim();

            localStorage.setItem(
              "chronosphere-current-user",
              JSON.stringify(currentUser)
            );
          }
        } catch {
          throw new Error(
            "Could not update current user information."
          );
        }
      }

      setProfile(updatedProfile);
      setOriginalProfile(cloneProfile(updatedProfile));
      setSaved(true);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save changes. Please check your browser storage."
      );
    } finally {
      setSaving(false);
    }
  }

  // Reset unsaved changes
  function resetChanges() {
    if (!originalProfile) return;

    setProfile(cloneProfile(originalProfile));
    setSaved(false);
    setError("");
  }

    // Loading screen
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--background)] text-[var(--foreground)]">
        <Loader2 className="mr-3 animate-spin" size={22} />
        Loading your profile...
      </main>
    );
  }

  // Profile not found
  if (!profile) {
    return (
      <main className="min-h-screen bg-[var(--background)] p-8 text-[var(--foreground)]">
        <p>{error || "Profile not found."}</p>

        <button
          onClick={() => router.push("/onboarding")}
          className="mt-5 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white"
        >
          Complete onboarding
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] transition-colors duration-200">
      <div className="mx-auto max-w-4xl">

        {/* Back button */}
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-7 inline-flex items-center gap-2 text-sm text-[var(--muted)] transition hover:text-violet-500"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        {/* Page heading */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
              <UserRound size={22} />
            </div>

            <h1 className="text-3xl font-bold">
              Profile & Settings
            </h1>

            <p className="mt-2 text-sm text-[var(--muted)]">
              Keep your personal details, background and goals up to date.
            </p>
          </div>

          <button
            onClick={saveProfile}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={17} />
                Save Changes
              </>
            )}
          </button>
        </div>

        {/* Profile categories */}
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: UserRound,
              title: "About You",
              detail: "Personal details",
            },
            {
              icon: GraduationCap,
              title: "Background",
              detail: "Education or work",
            },
            {
              icon: Target,
              title: "Your Direction",
              detail: "Goals and preferences",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4"
            >
              <item.icon
                className="mb-3 text-violet-500"
                size={20}
              />

              <p className="text-sm font-semibold">
                {item.title}
              </p>

              <p className="mt-1 text-xs text-[var(--muted)]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>

        {/* Appearance Settings */}
        <section className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-7">
          <div className="mb-5">
            <div className="mb-2 flex items-center gap-2">
              <SlidersHorizontal className="text-violet-500" size={20} />

              <h2 className="text-lg font-semibold">
                Appearance
              </h2>
            </div>

            <p className="text-sm text-[var(--muted)]">
              Choose your preferred theme for AI Personal Time Machine.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">

            {/* Light Mode */}
            <button
              type="button"
              onClick={() => setTheme("light")}
              aria-pressed={theme === "light"}
              className={`rounded-xl border p-5 text-left transition ${
                theme === "light"
                  ? "border-violet-500 bg-violet-500/10"
                  : "border-[var(--border)] bg-[var(--card-secondary)] hover:border-violet-400"
              }`}
            >
              <Sun
                size={25}
                className="mb-3 text-yellow-500"
              />

              <h3 className="font-semibold">
                Light Mode
              </h3>

              <p className="mt-1 text-xs text-[var(--muted)]">
                Use a clean, bright appearance.
              </p>

              {theme === "light" && (
                <span className="mt-3 inline-block text-xs font-semibold text-violet-500">
                  ✓ Currently Selected
                </span>
              )}
            </button>

            {/* Dark Mode */}
            <button
              type="button"
              onClick={() => setTheme("dark")}
              aria-pressed={theme === "dark"}
              className={`rounded-xl border p-5 text-left transition ${
                theme === "dark"
                  ? "border-violet-500 bg-violet-500/10"
                  : "border-[var(--border)] bg-[var(--card-secondary)] hover:border-violet-400"
              }`}
            >
              <Moon
                size={25}
                className="mb-3 text-violet-500"
              />

              <h3 className="font-semibold">
                Dark Mode
              </h3>

              <p className="mt-1 text-xs text-[var(--muted)]">
                Use a comfortable dark appearance.
              </p>

              {theme === "dark" && (
                <span className="mt-3 inline-block text-xs font-semibold text-violet-500">
                  ✓ Currently Selected
                </span>
              )}
            </button>
          </div>

          <p className="mt-4 text-xs text-[var(--muted)]">
            Your theme preference is saved automatically.
          </p>
        </section>

        {/* Editable profile */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-2">
            <SlidersHorizontal
              className="text-violet-500"
              size={19}
            />

            <h2 className="text-lg font-semibold">
              Edit your information
            </h2>
          </div>

          <EditableFields
            data={profile}
            onChange={updateAtPath}
          />

          {/* Error message */}
          {error && (
            <p className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
              {error}
            </p>
          )}

          {/* Success message */}
          {saved && (
            <p className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-500">
              <CheckCircle2 size={17} />
              Your profile has been saved successfully.
            </p>
          )}

          {/* Action buttons */}
          <div className="mt-8 flex flex-wrap gap-3 border-t border-[var(--border)] pt-6">
            <button
              onClick={saveProfile}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}

              {saving ? "Saving..." : "Save Changes"}
            </button>

            <button
              onClick={resetChanges}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-5 py-3 text-sm text-[var(--foreground)] hover:bg-[var(--card-secondary)]"
            >
              <RotateCcw size={16} />
              Reset Changes
            </button>

            <button
              onClick={() => router.push("/dashboard")}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-5 py-3 text-sm text-[var(--foreground)] hover:bg-[var(--card-secondary)]"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>
          </div>
        </section>

        <p className="mt-5 text-center text-xs text-[var(--muted)]">
          Your profile is stored locally in this browser on this device.
        </p>
      </div>
    </main>
  );
}