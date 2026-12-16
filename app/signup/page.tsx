"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clock3,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  BookOpen,
  Save,
} from "lucide-react";

type Profile = {
  name?: string;
  userId?: string;
  category?: string;
  status?: string;
  course?: string;
  stream?: string;
  level?: string;
  goals?: string[];
  subjects?: string[];
  higherEducationSubjects?: string[];
  currentSubjects?: string[];
  learningSubjects?: string[];
  learningStyle?: string;
  dailyStudyTime?: string;
  strengths?: string[];
  weaknesses?: string[];
};

type RoadmapTask = {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  completed: boolean;
};

type RoadmapWeek = {
  id: string;
  title: string;
  objective: string;
  tasks: RoadmapTask[];
};

type Roadmap = {
  id: string;
  title: string;
  subject: string;
  goal: string;
  duration: string;
  level: string;
  createdAt: string;
  weeks: RoadmapWeek[];
};

type ParsedRoadmap = {
  title: string;
  weeks: RoadmapWeek[];
};

const MODEL = "qwen2.5:3b";
const OLLAMA_URL = "http://localhost:11434/api/chat";

const DEFAULT_SUBJECTS = [
  "Artificial Intelligence",
  "Machine Learning",
  "Deep Learning",
  "Natural Language Processing",
  "Python",
  "Data Structures and Algorithms",
  "DBMS",
  "Computer Networks",
  "Operating Systems",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "Web Development",
  "Generative AI",
];

const DURATIONS = [
  { value: "7 days", label: "7 days" },
  { value: "30 days", label: "30 days" },
  { value: "3 months", label: "3 months" },
  { value: "6 months", label: "6 months" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function getSubjects(profile: Profile | null): string[] {
  if (!profile) return DEFAULT_SUBJECTS;

  const values = [
    ...(profile.subjects ?? []),
    ...(profile.higherEducationSubjects ?? []),
    ...(profile.currentSubjects ?? []),
    ...(profile.learningSubjects ?? []),
  ];

  const unique = [
    ...new Set(
      values.map((item) => item.trim()).filter(Boolean)
    ),
  ];

  return unique.length ? unique : DEFAULT_SUBJECTS;
}

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function parseRoadmap(raw: string): ParsedRoadmap {
  const cleaned = raw.replace(/```(?:json)?/gi, "").trim();

  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");

  if (first < 0 || last < first) {
    throw new Error(
      "The AI response was not valid JSON. Please generate again."
    );
  }

  const parsed: unknown = JSON.parse(
    cleaned.slice(first, last + 1)
  );

  if (
    !isRecord(parsed) ||
    typeof parsed.title !== "string" ||
    !parsed.title.trim() ||
    !Array.isArray(parsed.weeks) ||
    parsed.weeks.length === 0
  ) {
    throw new Error(
      "The AI response did not contain a valid roadmap."
    );
  }

  const weeks: RoadmapWeek[] = parsed.weeks
    .map((week: unknown, weekIndex: number): RoadmapWeek => {
      if (!isRecord(week) || !Array.isArray(week.tasks)) {
        throw new Error(
          `Week ${weekIndex + 1} has no valid task list.`
        );
      }

      const tasks: RoadmapTask[] = week.tasks
        .map((task: unknown): RoadmapTask | null => {
          if (!isRecord(task)) return null;

          const title = String(task.title || "").trim();
          const description = String(
            task.description || ""
          ).trim();

          if (!title || !description) return null;

          const estimatedHours = Number(task.estimatedHours);

          return {
            id: makeId(),
            title,
            description,
            estimatedHours: Math.max(
              0.25,
              Number.isFinite(estimatedHours)
                ? estimatedHours
                : 1
            ),
            completed: false,
          };
        })
        .filter(
          (task): task is RoadmapTask => task !== null
        );

      return {
        id: makeId(),
        title: String(week.title || `Week ${weekIndex + 1}`),
        objective: String(
          week.objective || "Complete the learning tasks."
        ),
        tasks,
      };
    })
    .filter((week) => week.tasks.length > 0);

  if (!weeks.length) {
    throw new Error("No usable learning tasks were generated.");
  }

  return {
    title: parsed.title,
    weeks,
  };
}

export default function RoadmapPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState("local-user");

  const [subject, setSubject] = useState(
    "Artificial Intelligence"
  );
  const [goal, setGoal] = useState("");
  const [duration, setDuration] = useState("30 days");
  const [level, setLevel] = useState("Beginner");
  const [dailyHours, setDailyHours] = useState("1 hour");
  const [extraInstructions, setExtraInstructions] = useState("");

  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [roadmapsLoaded, setRoadmapsLoaded] = useState(false);

  const [activeRoadmap, setActiveRoadmap] =
    useState<Roadmap | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [expandedWeeks, setExpandedWeeks] = useState<string[]>([]);

  const storageKey = `chronosphere-roadmaps-${userId}`;

  const subjects = useMemo(
    () => getSubjects(profile),
    [profile]
  );

  // Load profile from LocalStorage.
  useEffect(() => {
    if (
      localStorage.getItem("chronosphere-onboarding-complete") !==
      "true"
    ) {
      router.replace("/onboarding");
      return;
    }

    const savedProfile = localStorage.getItem(
      "chronosphere-profile"
    );

    let timeoutId: number | undefined;

    if (savedProfile) {
      try {
        const parsed: unknown = JSON.parse(savedProfile);

        if (!isRecord(parsed)) {
          throw new Error("Invalid profile data.");
        }

        const loadedProfile = parsed as Profile;
        const loadedUserId = loadedProfile.userId || "local-user";
        const firstSubject = getSubjects(loadedProfile)[0];

        timeoutId = window.setTimeout(() => {
          setProfile(loadedProfile);
          setUserId(loadedUserId);

          if (firstSubject) {
            setSubject(firstSubject);
          }

          if (loadedProfile.dailyStudyTime) {
            setDailyHours(loadedProfile.dailyStudyTime);
          }

          if (loadedProfile.goals?.[0]) {
            setGoal(loadedProfile.goals[0]);
          }
        }, 0);
      } catch {
        timeoutId = window.setTimeout(() => {
          setProfile(null);
        }, 0);
      }
    }

    return () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [router]);

  // Load saved roadmaps for the selected user.
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);

    let parsedRoadmaps: Roadmap[] = [];

    if (saved) {
      try {
        const parsed: unknown = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          parsedRoadmaps = parsed as Roadmap[];
        }
      } catch {
        parsedRoadmaps = [];
      }
    }

    const timeoutId = window.setTimeout(() => {
      setRoadmaps(parsedRoadmaps);
      setRoadmapsLoaded(true);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [storageKey]);

  // Save roadmaps only after the correct user's data has loaded.
  useEffect(() => {
    if (!roadmapsLoaded) return;

    localStorage.setItem(
      storageKey,
      JSON.stringify(roadmaps)
    );
  }, [roadmaps, storageKey, roadmapsLoaded]);

  const filteredRoadmaps = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return roadmaps;

    return roadmaps.filter((item) =>
      `${item.title} ${item.subject} ${item.goal}`
        .toLowerCase()
        .includes(term)
    );
  }, [roadmaps, search]);

  const totalTasks =
    activeRoadmap?.weeks.reduce(
      (sum, week) => sum + week.tasks.length,
      0
    ) ?? 0;

  const completedTasks =
    activeRoadmap?.weeks.reduce(
      (sum, week) =>
        sum +
        week.tasks.filter((task) => task.completed).length,
      0
    ) ?? 0;

  const completedHours =
    activeRoadmap?.weeks.reduce(
      (sum, week) =>
        sum +
        week.tasks
          .filter((task) => task.completed)
          .reduce(
            (hours, task) => hours + task.estimatedHours,
            0
          ),
      0
    ) ?? 0;

  const progress = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  // Generate a personalized AI learning roadmap.
  async function generateRoadmap(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!subject || !goal.trim()) {
      setError(
        "Please select a subject and describe your learning goal."
      );
      return;
    }

    setLoading(true);
    setError("");
    setActiveRoadmap(null);

    const learnerContext = [
      profile?.name
        ? `Learner name: ${profile.name}`
        : "",
      profile?.category
        ? `Learner category: ${profile.category}`
        : "",
      profile?.status
        ? `Current status: ${profile.status}`
        : "",
      profile?.course
        ? `Course: ${profile.course}`
        : "",
      profile?.stream
        ? `Stream: ${profile.stream}`
        : "",
      profile?.level
        ? `Education level: ${profile.level}`
        : "",
      profile?.learningStyle
        ? `Learning preference: ${profile.learningStyle}`
        : "",
      profile?.strengths?.length
        ? `Reported strengths: ${profile.strengths.join(", ")}`
        : "",
      profile?.weaknesses?.length
        ? `Reported challenges: ${profile.weaknesses.join(", ")}`
        : "",
      profile?.goals?.length
        ? `Existing goals: ${profile.goals.join(", ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const prompt = `Create a realistic, personalized learning roadmap.

Subject: ${subject}
Learning goal: ${goal.trim()}
Duration: ${duration}
Current level: ${level}
Available study time: ${dailyHours} per day
Additional instructions: ${extraInstructions.trim() || "None"}

Learner context:
${learnerContext || "Not provided"}

Requirements:
- Divide the roadmap into sequential weekly milestones appropriate to the selected duration.
- For 7 days, create one compact week. For 30 days, create about 4–5 weeks. For 3 months, create about 12–13 weeks. For 6 months, create about 24–26 weeks.
- Keep the workload realistic for the stated daily study time. Do not schedule more study than the learner can reasonably complete.
- Order topics from prerequisites and fundamentals to more advanced skills and practical application.
- Every week must have a clear, measurable objective.
- Each task must have a concise title, practical description and estimatedHours as a number.
- Include practice, revision and a small project or assessment where suitable.
- Do not invent certifications, guaranteed outcomes, official syllabus requirements or exam dates.
- Make the plan specific to the selected subject and goal, not generic productivity advice.
- Return ONLY valid JSON in this exact structure:
{
  "title": "A concise roadmap title",
  "weeks": [
    {
      "title": "Week 1: Foundations",
      "objective": "A measurable weekly objective",
      "tasks": [
        {
          "title": "Study the core concepts",
          "description": "Read and understand the foundational concepts and write a short summary.",
          "estimatedHours": 2
        }
      ]
    }
  ]
}
- Use double quotes for JSON strings. Do not include Markdown fences or commentary.`;

    try {
      const response = await fetch(OLLAMA_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL,
          stream: false,
          format: "json",
          messages: [
            {
              role: "system",
              content:
                "You are a practical learning-path designer. Create realistic, sequenced educational roadmaps and return valid JSON only.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          options: {
            temperature: 0.25,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Ollama returned HTTP ${response.status}.`
        );
      }

      const data = await response.json();

      const parsed = parseRoadmap(
        data?.message?.content ?? ""
      );

      const roadmap: Roadmap = {
        id: makeId(),
        title: parsed.title,
        subject,
        goal: goal.trim(),
        duration,
        level,
        createdAt: new Date().toISOString(),
        weeks: parsed.weeks,
      };

      setActiveRoadmap(roadmap);
      setExpandedWeeks([roadmap.weeks[0].id]);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to generate a roadmap.";

      if (
        message.includes("Failed to fetch") ||
        message.includes("NetworkError")
      ) {
        setError(
          "Could not connect to Ollama. Check that Ollama is running and browser access is allowed through OLLAMA_ORIGINS (CORS)."
        );
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  // Update task completion status.
  function updateTask(
    weekId: string,
    taskId: string,
    completed: boolean
  ) {
    setActiveRoadmap((current) => {
      if (!current) return current;

      return {
        ...current,
        weeks: current.weeks.map((week) =>
          week.id !== weekId
            ? week
            : {
                ...week,
                tasks: week.tasks.map((task) =>
                  task.id === taskId
                    ? { ...task, completed }
                    : task
                ),
              }
        ),
      };
    });
  }

  // Save generated roadmap.
  function saveRoadmap() {
    if (!activeRoadmap) return;

    setRoadmaps((current) => {
      const exists = current.some(
        (item) => item.id === activeRoadmap.id
      );

      return exists
        ? current.map((item) =>
            item.id === activeRoadmap.id
              ? activeRoadmap
              : item
          )
        : [activeRoadmap, ...current];
    });

    setError("");
  }

  // Open a saved roadmap.
  function openRoadmap(roadmap: Roadmap) {
    setActiveRoadmap(roadmap);
    setSubject(roadmap.subject);
    setGoal(roadmap.goal);
    setDuration(roadmap.duration);
    setLevel(roadmap.level);

    setExpandedWeeks(
      [roadmap.weeks[0]?.id].filter(Boolean)
    );
  }

  // Delete a saved roadmap.
  function deleteRoadmap(id: string) {
    setRoadmaps((current) =>
      current.filter((item) => item.id !== id)
    );

    if (activeRoadmap?.id === id) {
      setActiveRoadmap(null);
    }
  }

  // Expand or collapse a week.
  function toggleWeek(id: string) {
    setExpandedWeeks((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  // Start a new roadmap.
  function startNew() {
    setActiveRoadmap(null);
    setGoal("");
    setExtraInstructions("");
    setError("");
    setExpandedWeeks([]);
  }

  return (
    <main className="min-h-screen bg-[#080b16] text-white">
      <div className="mx-auto max-w-7xl px-5 py-8 md:px-8">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-7 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
              <Target size={15} />
              Your path to progress
            </div>

            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              AI Study Roadmap
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Turn a learning goal into weekly milestones and
              practical tasks that fit your available time.
            </p>
          </div>

          <button
            onClick={startNew}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/20"
          >
            <Plus size={17} />
            New roadmap
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)]">
          <section className="rounded-2xl border border-slate-800 bg-[#111729] p-5 md:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-300">
                <Sparkles size={20} />
              </div>

              <div>
                <h2 className="font-semibold">
                  Build your roadmap
                </h2>

                <p className="text-xs text-slate-400">
                  Tell the AI what you want to achieve.
                </p>
              </div>
            </div>

            <form
              onSubmit={generateRoadmap}
              className="space-y-4"
            >
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Subject
                </label>

                <select
                  value={subject}
                  onChange={(event) =>
                    setSubject(event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-3 text-sm outline-none focus:border-emerald-400"
                >
                  {subjects.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Learning goal
                </label>

                <textarea
                  value={goal}
                  onChange={(event) =>
                    setGoal(event.target.value)
                  }
                  rows={3}
                  placeholder="e.g. Learn Machine Learning from basics and build a prediction project."
                  className="w-full resize-y rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-3 text-sm outline-none placeholder:text-slate-600 focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Duration
                </label>

                <select
                  value={duration}
                  onChange={(event) =>
                    setDuration(event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-3 text-sm outline-none focus:border-emerald-400"
                >
                  {DURATIONS.map((item) => (
                    <option
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Current level
                </label>

                <select
                  value={level}
                  onChange={(event) =>
                    setLevel(event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-3 text-sm outline-none focus:border-emerald-400"
                >
                  {[
                    "Beginner",
                    "Intermediate",
                    "Advanced",
                  ].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Available study time per day
                </label>

                <select
                  value={dailyHours}
                  onChange={(event) =>
                    setDailyHours(event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-3 text-sm outline-none focus:border-emerald-400"
                >
                  {[
                    "30 minutes",
                    "1 hour",
                    "2 hours",
                    "3 hours",
                    "4 hours",
                    "5+ hours",
                  ].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Additional instructions{" "}
                  <span className="text-slate-500">
                    (optional)
                  </span>
                </label>

                <textarea
                  value={extraInstructions}
                  onChange={(event) =>
                    setExtraInstructions(event.target.value)
                  }
                  rows={2}
                  placeholder="e.g. Include Python practice and one portfolio project."
                  className="w-full resize-y rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-3 text-sm outline-none placeholder:text-slate-600 focus:border-emerald-400"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                    Creating roadmap...
                  </>
                ) : (
                  <>
                    <Sparkles size={17} />
                    Generate AI Roadmap
                  </>
                )}
              </button>

              <p className="text-center text-[11px] text-slate-500">
                Powered by local Ollama model: {MODEL}
              </p>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-[#111729] p-5 md:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">
                  Your learning roadmap
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  {activeRoadmap
                    ? activeRoadmap.title
                    : "Generate a roadmap to see your milestones."}
                </p>
              </div>

              {activeRoadmap && (
                <button
                  onClick={saveRoadmap}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
                >
                  <Save size={15} />
                  Save roadmap
                </button>
              )}
            </div>

            {activeRoadmap ? (
              <>
                <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-[#0b1120] p-3">
                    <p className="text-xl font-bold">
                      {totalTasks}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Total tasks
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#0b1120] p-3">
                    <p className="text-xl font-bold text-emerald-300">
                      {completedTasks}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Completed
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#0b1120] p-3">
                    <p className="text-xl font-bold">
                      {totalTasks - completedTasks}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Remaining
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#0b1120] p-3">
                    <p className="text-xl font-bold">
                      {completedHours.toFixed(1)}h
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Completed hours
                    </p>
                  </div>
                </div>

                <div className="mb-5">
                  <div className="mb-2 flex justify-between text-xs text-slate-400">
                    <span>Actual task completion</span>
                    <span>{progress}%</span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                <div className="max-h-[660px] space-y-3 overflow-y-auto pr-1">
                  {activeRoadmap.weeks.map((week, index) => {
                    const isExpanded = expandedWeeks.includes(
                      week.id
                    );

                    const weekDone = week.tasks.filter(
                      (task) => task.completed
                    ).length;

                    return (
                      <div
                        key={week.id}
                        className="overflow-hidden rounded-xl border border-slate-800 bg-[#0b1120]"
                      >
                        <button
                          onClick={() => toggleWeek(week.id)}
                          className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-slate-800/40"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="mt-0.5 rounded-lg bg-emerald-500/10 p-2 text-emerald-300">
                              <CalendarDays size={17} />
                            </div>

                            <div className="min-w-0">
                              <p className="font-semibold text-slate-200">
                                {week.title || `Week ${index + 1}`}
                              </p>

                              <p className="mt-1 text-xs leading-5 text-slate-500">
                                {week.objective}
                              </p>

                              <p className="mt-1 text-[11px] text-emerald-300">
                                {weekDone}/{week.tasks.length} tasks completed
                              </p>
                            </div>
                          </div>

                          {isExpanded ? (
                            <ChevronDown
                              size={18}
                              className="shrink-0 text-slate-500"
                            />
                          ) : (
                            <ChevronRight
                              size={18}
                              className="shrink-0 text-slate-500"
                            />
                          )}
                        </button>

                        {isExpanded && (
                          <div className="space-y-2 border-t border-slate-800 p-3">
                            {week.tasks.map((task) => (
                              <label
                                key={task.id}
                                className={`flex cursor-pointer gap-3 rounded-lg border p-3 transition ${
                                  task.completed
                                    ? "border-emerald-500/20 bg-emerald-500/5"
                                    : "border-slate-800 bg-[#111729]"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={task.completed}
                                  onChange={(event) =>
                                    updateTask(
                                      week.id,
                                      task.id,
                                      event.target.checked
                                    )
                                  }
                                  className="mt-1 h-4 w-4 accent-emerald-400"
                                />

                                <span className="min-w-0 flex-1">
                                  <span
                                    className={`block text-sm font-medium ${
                                      task.completed
                                        ? "text-emerald-200 line-through"
                                        : "text-slate-200"
                                    }`}
                                  >
                                    {task.title}
                                  </span>

                                  <span className="mt-1 block text-xs leading-5 text-slate-500">
                                    {task.description}
                                  </span>

                                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-500">
                                    <Clock3 size={12} />
                                    {task.estimatedHours} estimated hours
                                  </span>
                                </span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="flex min-h-[430px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#0b1120]/60 px-6 py-12 text-center">
                <div className="mb-4 rounded-2xl bg-emerald-500/10 p-4 text-emerald-300">
                  <Target size={30} />
                </div>

                <h3 className="font-semibold text-slate-200">
                  Your roadmap will appear here
                </h3>

                <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
                  Set a learning goal and let AI organize it into
                  weekly milestones and daily tasks.
                </p>
              </div>
            )}
          </section>
        </div>

        <section className="mt-7 rounded-2xl border border-slate-800 bg-[#111729] p-5 md:p-6">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <Trophy
                size={19}
                className="text-emerald-300"
              />

              <div>
                <h2 className="font-semibold">
                  Saved roadmaps
                </h2>

                <p className="text-xs text-slate-400">
                  {roadmaps.length} saved{" "}
                  {roadmaps.length === 1 ? "roadmap" : "roadmaps"}{" "}
                  on this device
                </p>
              </div>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search saved roadmaps..."
                className="w-full rounded-xl border border-slate-700 bg-[#0b1120] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          {filteredRoadmaps.length ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredRoadmaps.map((roadmap) => {
                const total = roadmap.weeks.reduce(
                  (sum, week) => sum + week.tasks.length,
                  0
                );

                const done = roadmap.weeks.reduce(
                  (sum, week) =>
                    sum +
                    week.tasks.filter(
                      (task) => task.completed
                    ).length,
                  0
                );

                return (
                  <div
                    key={roadmap.id}
                    className={`rounded-xl border p-4 ${
                      activeRoadmap?.id === roadmap.id
                        ? "border-emerald-400/60 bg-emerald-500/5"
                        : "border-slate-800 bg-[#0b1120]"
                    }`}
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-200">
                          {roadmap.title}
                        </p>

                        <p className="mt-1 text-xs text-emerald-300">
                          {roadmap.subject} · {roadmap.duration}
                        </p>
                      </div>

                      <button
                        onClick={() => deleteRoadmap(roadmap.id)}
                        className="shrink-0 rounded-lg p-1.5 text-slate-500 hover:bg-red-500/10 hover:text-red-300"
                        title="Delete roadmap"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <p className="line-clamp-2 text-xs leading-5 text-slate-500">
                      {roadmap.goal}
                    </p>

                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {done}/{total} tasks complete
                      </span>

                      <span>
                        {roadmap.weeks.length} milestones
                      </span>
                    </div>

                    <button
                      onClick={() => openRoadmap(roadmap)}
                      className="mt-4 w-full rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:border-emerald-400 hover:text-emerald-200"
                    >
                      Open roadmap
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-700 py-10 text-center">
              <BookOpen
                size={24}
                className="mx-auto mb-2 text-slate-600"
              />

              <p className="text-sm text-slate-400">
                {search
                  ? "No roadmaps match your search."
                  : "No saved roadmaps yet. Generate and save your first roadmap."}
              </p>
            </div>
          )}
        </section>

        <p className="mt-5 text-center text-xs text-slate-600">
          Roadmaps are saved in this browser using LocalStorage.
          They are not synced to other devices.
        </p>
      </div>
    </main>
  );
}