"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock3,
  GraduationCap,
  Loader2,
  Map,
  Plus,
  Rocket,
  Save,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";

const OLLAMA_URL = "http://localhost:11434/api/chat";
const MODEL = "qwen2.5:3b";

type Profile = {
  name?: string;
  category?: string;
  status?: string;
  course?: string;
  stream?: string;
  educationLevel?: string;
  subjects?: string[];
  higherEducationSubjects?: string[];
  goals?: string[];
  strengths?: string;
  weaknesses?: string;
  learningStyle?: string;
  dailyAvailableTime?: string;
  [key: string]: unknown;
};

type RoadmapStep = {
  title: string;
  duration: string;
  skills: string[];
  activities: string[];
  project: string;
  outcome: string;
};

type Roadmap = {
  role: string;
  overview: string;
  fitReason: string;
  estimatedDuration: string;
  skillSummary: string[];
  steps: RoadmapStep[];
  nextAction: string;
};

type SavedRoadmap = {
  id: string;
  createdAt: string;
  roadmap: Roadmap;
  completedSteps: number[];
};

const CAREER_OPTIONS = [
  "AI/ML Engineer",
  "Generative AI Engineer",
  "Data Analyst",
  "Data Scientist",
  "Software Engineer",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Cloud Engineer",
  "DevOps Engineer",
  "Cybersecurity Analyst",
  "Business Analyst",
  "AI Product Manager",
  "AI Strategy Consultant",
  "Research Scientist",
  "UI/UX Designer",
  "Digital Marketer",
  "Entrepreneur",
  "Other",
];

function cleanJson(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .replace(/^\uFEFF/, "");
}

function validateRoadmap(value: unknown, role: string): Roadmap {
  if (!value || typeof value !== "object") {
    throw new Error("The AI returned an invalid roadmap.");
  }

  const item = value as Record<string, unknown>;

  if (!Array.isArray(item.steps) || item.steps.length < 3) {
    throw new Error(
      "The AI returned too few roadmap stages. Please try again."
    );
  }

  const steps = item.steps.map((step, index) => {
    const s = step as Record<string, unknown>;

    const list = (v: unknown) =>
      Array.isArray(v)
        ? v.filter((x) => typeof x === "string").map(String)
        : [];

    return {
      title:
        typeof s.title === "string"
          ? s.title
          : `Stage ${index + 1}`,
      duration:
        typeof s.duration === "string"
          ? s.duration
          : "Flexible",
      skills: list(s.skills),
      activities: list(s.activities),
      project:
        typeof s.project === "string"
          ? s.project
          : "Complete a practical project.",
      outcome:
        typeof s.outcome === "string"
          ? s.outcome
          : "Review your learning.",
    };
  });

  const strings = (v: unknown) =>
    Array.isArray(v)
      ? v.filter((x) => typeof x === "string").map(String)
      : [];

  return {
    role: typeof item.role === "string" ? item.role : role,
    overview:
      typeof item.overview === "string" ? item.overview : "",
    fitReason:
      typeof item.fitReason === "string" ? item.fitReason : "",
    estimatedDuration:
      typeof item.estimatedDuration === "string"
        ? item.estimatedDuration
        : "Flexible",
    skillSummary: strings(item.skillSummary),
    steps,
    nextAction:
      typeof item.nextAction === "string"
        ? item.nextAction
        : "Start with the first activity.",
  };
}

export default function CareerPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState("local-user");

  const [role, setRole] = useState("AI/ML Engineer");
  const [customRole, setCustomRole] = useState("");
  const [experience, setExperience] = useState("Beginner");
  const [weeklyHours, setWeeklyHours] = useState("7–10 hours");
  const [interests, setInterests] = useState("");

  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [savedRoadmaps, setSavedRoadmaps] = useState<SavedRoadmap[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const storageKey = useMemo(
    () => `chronosphere-career-${userId}`,
    [userId]
  );

  // Load profile and saved roadmaps
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const rawProfile = localStorage.getItem("chronosphere-profile");
        const currentUser = localStorage.getItem(
          "chronosphere-current-user"
        );

        const user = currentUser ? JSON.parse(currentUser) : null;

        const id =
          typeof user?.id === "string" && user.id
            ? user.id
            : "local-user";

        setUserId(id);

        if (rawProfile) {
          const parsed = JSON.parse(rawProfile) as Profile;

          setProfile(parsed);

          const profileGoals = Array.isArray(parsed.goals)
            ? parsed.goals.join(", ")
            : "";

          setInterests(profileGoals);
        }

        const rawSaved = localStorage.getItem(
          `chronosphere-career-${id}`
        );

        if (rawSaved) {
          const parsed = JSON.parse(rawSaved) as SavedRoadmap[];
          const saved = Array.isArray(parsed) ? parsed : [];

          setSavedRoadmaps(saved);

          if (saved.length > 0) {
            setRoadmap(saved[0].roadmap);
            setCompletedSteps(saved[0].completedSteps || []);
          }
        }
      } catch (storageError) {
        console.error(
          "Unable to load career roadmap data:",
          storageError
        );
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Save roadmaps automatically
  useEffect(() => {
    if (savedRoadmaps.length >= 0) {
      localStorage.setItem(
        storageKey,
        JSON.stringify(savedRoadmaps)
      );
    }
  }, [savedRoadmaps, storageKey]);

  const selectedRole =
    role === "Other" ? customRole.trim() : role;

  // Generate AI career roadmap
  const generateRoadmap = async () => {
    if (!selectedRole) {
      setError("Please enter the career role you want to explore.");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");
    setRoadmap(null);
    setCompletedSteps([]);

    const profileContext = profile
      ? {
          education:
            profile.category ||
            profile.status ||
            "Not provided",
          course:
            profile.course ||
            profile.stream ||
            "Not provided",
          subjects:
            profile.subjects ||
            profile.higherEducationSubjects ||
            [],
          goals: profile.goals || [],
          strengths: profile.strengths || "Not provided",
          learningStyle:
            profile.learningStyle || "Not provided",
          dailyAvailableTime:
            profile.dailyAvailableTime || "Not provided",
        }
      : { education: "Not provided" };

    const prompt = `Create a practical, personalized career learning roadmap as valid JSON only.
Target role: ${selectedRole}
Current level: ${experience}
Available study time: ${weeklyHours} per week
Additional interests: ${interests || "Not specified"}
Learner profile: ${JSON.stringify(profileContext)}

Return exactly this JSON structure:
{
 "role":"...",
 "overview":"2 concise sentences",
 "fitReason":"Explain cautiously how the learner's recorded background may relate. If profile details are missing, say so; do not invent strengths or experience.",
 "estimatedDuration":"realistic range",
 "skillSummary":["skill 1","skill 2"],
 "steps":[
  {
   "title":"stage name",
   "duration":"realistic duration",
   "skills":["skill"],
   "activities":["specific action","specific action"],
   "project":"one achievable project with a clear deliverable",
   "outcome":"what the learner should be able to demonstrate"
  }
 ],
 "nextAction":"one specific action for today"
}
Requirements:
- Create 4 to 6 progressive stages from foundations to job readiness.
- Tailor the starting point to the learner's stated current level.
- Include practical skills, portfolio projects, and measurable outcomes.
- Be realistic for the weekly hours stated; do not promise employment.
- Include relevant tools and technologies, but avoid unnecessary tool lists.
- Do not claim the learner has skills unless the profile explicitly records them.
- Activities must be actionable and specific.
- Output JSON only. No Markdown fences or commentary.`;

    try {
      const response = await fetch(OLLAMA_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          stream: false,
          format: "json",
          options: {
            temperature: 0.2,
            num_predict: 1800,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Ollama request failed (${response.status}). Check that Ollama is running.`
        );
      }

      const data = await response.json();
      const content = data?.message?.content;

      if (typeof content !== "string" || !content.trim()) {
        throw new Error(
          "Ollama returned an empty response. Please try again."
        );
      }

      const parsed = validateRoadmap(
        JSON.parse(cleanJson(content)),
        selectedRole
      );

      setRoadmap(parsed);

      setNotice(
        "Your personalized roadmap is ready. Review the stages and track your progress."
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to generate the roadmap.";

      if (message.includes("Failed to fetch")) {
        setError(
          "Could not connect to Ollama. Make sure Ollama is running at localhost:11434 and browser access is allowed."
        );
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  // Toggle roadmap stage completion
  const toggleStep = (index: number) => {
    const updatedCompleted = completedSteps.includes(index)
      ? completedSteps.filter((item) => item !== index)
      : [...completedSteps, index];

    setCompletedSteps(updatedCompleted);

    if (!roadmap) return;

    const existing = savedRoadmaps.find(
      (item) => item.roadmap.role === roadmap.role
    );

    const entry: SavedRoadmap = existing
      ? {
          ...existing,
          roadmap,
          completedSteps: updatedCompleted,
        }
      : {
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
          roadmap,
          completedSteps: updatedCompleted,
        };

    const updatedSaved = [
      entry,
      ...savedRoadmaps.filter(
        (item) => item.roadmap.role !== roadmap.role
      ),
    ].slice(0, 10);

    setSavedRoadmaps(updatedSaved);

    localStorage.setItem(
      storageKey,
      JSON.stringify(updatedSaved)
    );

    setNotice("Stage progress saved automatically.");
  };

  // Save roadmap
  const saveRoadmap = () => {
    if (!roadmap) return;

    const entry: SavedRoadmap = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      roadmap,
      completedSteps,
    };

    const updated = [
      entry,
      ...savedRoadmaps.filter(
        (item) => item.roadmap.role !== roadmap.role
      ),
    ].slice(0, 10);

    setSavedRoadmaps(updated);
    setNotice("Roadmap saved on this device.");
  };

  // Load saved roadmap
  const loadSaved = (entry: SavedRoadmap) => {
    setRoadmap(entry.roadmap);
    setCompletedSteps(entry.completedSteps || []);
    setNotice(`Loaded your saved ${entry.roadmap.role} roadmap.`);
    setError("");
  };

  // Delete saved roadmap
  const deleteSaved = (id: string) => {
    setSavedRoadmaps((items) =>
      items.filter((item) => item.id !== id)
    );
  };

  // Calculate progress
  const progress = roadmap?.steps.length
    ? Math.round(
        (completedSteps.length / roadmap.steps.length) * 100
      )
    : 0;

    return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] sm:px-6">
      <div className="mx-auto max-w-6xl">

        {/* Back Button */}
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className="mb-7 inline-flex items-center gap-2 text-sm text-[var(--muted)] transition hover:text-cyan-500"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        {/* Header */}
        <header className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-cyan-500">
              <Sparkles size={15} />
              Career planning
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              AI Career & Skill Roadmap
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
              Turn your career goal into a realistic learning path, practical
              projects, and trackable milestones.
            </p>
          </div>

          {/* Learner Profile */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm text-[var(--muted)]">
            <div className="flex items-center gap-2 text-cyan-500">
              <GraduationCap size={17} />
              Learner profile
            </div>

            <p className="mt-1 font-medium text-[var(--foreground)]">
              {profile?.name || "Your learning profile"}
            </p>

            <p className="text-xs">
              {profile?.course ||
                profile?.stream ||
                profile?.category ||
                "Profile details not found"}
            </p>
          </div>
        </header>

        {/* Main Content */}
        <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">

          {/* Career Input Form */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-500">
                <Target size={21} />
              </div>

              <div>
                <h2 className="font-semibold">
                  Build your roadmap
                </h2>

                <p className="text-xs text-[var(--muted)]">
                  Tell the AI what you want to work towards.
                </p>
              </div>
            </div>

            {/* Target Career Role */}
            <label className="mb-2 block text-sm text-[var(--foreground)]">
              Target career role
            </label>

            <div className="relative mb-4">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full appearance-none rounded-lg border border-[var(--border)] bg-[var(--input)] px-3 py-3 pr-9 text-sm text-[var(--foreground)] outline-none focus:border-cyan-400"
              >
                {CAREER_OPTIONS.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>

              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-3.5 text-[var(--muted)]"
              />
            </div>

            {/* Custom Role */}
            {role === "Other" && (
              <input
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="Enter your target career role"
                className="mb-4 w-full rounded-lg border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-cyan-400"
              />
            )}

            {/* Experience Level */}
            <label className="mb-2 block text-sm text-[var(--foreground)]">
              Your current level
            </label>

            <select
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              className="mb-4 w-full rounded-lg border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-cyan-400"
            >
              <option>Beginner</option>
              <option>Some basic knowledge</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>

            {/* Weekly Study Hours */}
            <label className="mb-2 block text-sm text-[var(--foreground)]">
              Time available each week
            </label>

            <select
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
              className="mb-4 w-full rounded-lg border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-cyan-400"
            >
              <option>1–3 hours</option>
              <option>4–6 hours</option>
              <option>7–10 hours</option>
              <option>11–15 hours</option>
              <option>16+ hours</option>
            </select>

            {/* Interests */}
            <label className="mb-2 block text-sm text-[var(--foreground)]">
              Interests or preferred domain (optional)
            </label>

            <textarea
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              rows={3}
              placeholder="e.g. Generative AI, healthcare, finance, web development..."
              className="mb-5 w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-cyan-400"
            />

            {/* Error */}
            {error && (
              <p
                role="alert"
                className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500"
              >
                {error}
              </p>
            )}

            {/* Success Notice */}
            {notice && (
              <p className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-500">
                {notice}
              </p>
            )}

            {/* Generate Button */}
            <button
              type="button"
              onClick={generateRoadmap}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Generating roadmap...
                </>
              ) : (
                <>
                  <Sparkles size={17} />
                  Generate with AI
                </>
              )}
            </button>

            <p className="mt-3 text-center text-[11px] text-[var(--muted)]">
              Powered by your local Ollama model: {MODEL}
            </p>
          </div>

          {/* Roadmap Result */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6">
            {!roadmap ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] px-6 text-center">
                <div className="mb-4 rounded-2xl bg-cyan-400/10 p-4 text-cyan-500">
                  <Map size={28} />
                </div>

                <h2 className="font-semibold">
                  Your career roadmap will appear here
                </h2>

                <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--muted)]">
                  Choose a target role and generate a step-by-step plan with
                  skills, learning activities, and portfolio projects.
                </p>
              </div>
            ) : (
              <div>
                {/* Roadmap Header */}
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-500">
                      <BriefcaseBusiness size={14} />
                      Your roadmap
                    </div>

                    <h2 className="text-2xl font-bold">
                      {roadmap.role}
                    </h2>

                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Estimated learning path: {roadmap.estimatedDuration}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={saveRoadmap}
                    className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 px-3 py-2 text-xs font-semibold text-cyan-500 transition hover:bg-cyan-500/10"
                  >
                    <Save size={15} />
                    Save roadmap
                  </button>
                </div>

                {/* Overview */}
                <p className="text-sm leading-6 text-[var(--foreground)]">
                  {roadmap.overview}
                </p>

                {roadmap.fitReason && (
                  <p className="mt-3 rounded-lg bg-[var(--input)] p-3 text-xs leading-5 text-[var(--muted)]">
                    {roadmap.fitReason}
                  </p>
                )}

                {/* Progress */}
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--foreground)]">
                      Your stage progress
                    </span>

                    <span className="text-cyan-500">
                      {completedSteps.length}/{roadmap.steps.length} stages ·{" "}
                      {progress}%
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[var(--border)]">
                    <div
                      className="h-full rounded-full bg-cyan-400 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                {/* Key Skills */}
                {roadmap.skillSummary.length > 0 && (
                  <div className="mt-5">
                    <h3 className="mb-2 text-sm font-semibold">
                      Key skills to develop
                    </h3>

                    <div className="flex flex-wrap gap-2">
                      {roadmap.skillSummary.map((skill, index) => (
                        <span
                          key={`${skill}-${index}`}
                          className="rounded-full border border-[var(--border)] bg-[var(--input)] px-3 py-1.5 text-xs text-[var(--foreground)]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Roadmap Stages */}
                <div className="mt-6 space-y-4">
                  {roadmap.steps.map((step, index) => {
                    const done = completedSteps.includes(index);

                    return (
                      <article
                        key={`${step.title}-${index}`}
                        className={`rounded-xl border p-4 ${
                          done
                            ? "border-emerald-500/40 bg-emerald-500/5"
                            : "border-[var(--border)] bg-[var(--input)]"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => toggleStep(index)}
                            aria-label={
                              done
                                ? "Mark stage incomplete"
                                : "Mark stage complete"
                            }
                            className={`mt-0.5 shrink-0 ${
                              done
                                ? "text-emerald-500"
                                : "text-[var(--muted)] hover:text-cyan-500"
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 size={21} />
                            ) : (
                              <Circle size={21} />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3
                                className={`font-semibold ${
                                  done
                                    ? "text-emerald-500"
                                    : "text-[var(--foreground)]"
                                }`}
                              >
                                {index + 1}. {step.title}
                              </h3>

                              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--muted)]">
                                <Clock3 size={12} />
                                {step.duration}
                              </span>
                            </div>

                            {/* Skills */}
                            {step.skills.length > 0 && (
                              <p className="mt-2 text-xs leading-5 text-cyan-600 dark:text-cyan-300">
                                Skills: {step.skills.join(" · ")}
                              </p>
                            )}

                            {/* Activities */}
                            {step.activities.length > 0 && (
                              <ul className="mt-3 space-y-2">
                                {step.activities.map((activity, i) => (
                                  <li
                                    key={i}
                                    className="flex gap-2 text-xs leading-5 text-[var(--foreground)]"
                                  >
                                    <span className="mt-1 text-cyan-500">
                                      •
                                    </span>
                                    {activity}
                                  </li>
                                ))}
                              </ul>
                            )}

                            {/* Portfolio Project */}
                            <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--card)] p-3">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-500">
                                Portfolio project
                              </p>

                              <p className="mt-1 text-xs leading-5 text-[var(--foreground)]">
                                {step.project}
                              </p>
                            </div>

                            {/* Outcome */}
                            <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
                              <span className="font-semibold text-[var(--foreground)]">
                                Outcome:
                              </span>{" "}
                              {step.outcome}
                            </p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Next Action */}
                <div className="mt-5 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-cyan-500">
                    <Rocket size={16} />
                    Start here
                  </div>

                  <p className="mt-2 text-sm leading-6 text-[var(--foreground)]">
                    {roadmap.nextAction}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Saved Career Roadmaps */}
        <section className="mt-7 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-semibold">
                <Save size={17} className="text-cyan-500" />
                Saved career roadmaps
              </h2>

              <p className="mt-1 text-xs text-[var(--muted)]">
                {savedRoadmaps.length} saved on this device
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setRoadmap(null);
                setCompletedSteps([]);
                setError("");
                setNotice("");
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-xs text-[var(--foreground)] transition hover:border-cyan-400 hover:text-cyan-500"
            >
              <Plus size={14} />
              New roadmap
            </button>
          </div>

          {/* Empty State */}
          {savedRoadmaps.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--muted)]">
              No saved roadmaps yet. Generate and save a roadmap to keep it
              here.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {savedRoadmaps.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--input)] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-[var(--foreground)]">
                        {entry.roadmap.role}
                      </h3>

                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    {/* Delete */}
                    <button
                      type="button"
                      onClick={() => deleteSaved(entry.id)}
                      aria-label="Delete saved roadmap"
                      className="text-[var(--muted)] transition hover:text-red-500"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-[var(--muted)]">
                    {entry.completedSteps.length} of{" "}
                    {entry.roadmap.steps.length} stages completed when saved
                  </p>

                  {/* Open Roadmap */}
                  <button
                    type="button"
                    onClick={() => loadSaved(entry)}
                    className="mt-3 w-full rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-semibold text-cyan-500 transition hover:border-cyan-400 hover:bg-cyan-500/10"
                  >
                    Open roadmap
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <p className="mt-5 text-center text-[11px] text-[var(--muted)]">
          Roadmaps are learning suggestions, not guarantees of employment.
          Data is stored in this browser and does not sync across devices.
        </p>
      </div>
    </main>
  );
}