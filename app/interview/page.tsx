"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  ChevronRight,
  Code2,
  History,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  XCircle,
} from "lucide-react";

type Profile = {
  name?: string;
  category?: string;
  status?: string;
  course?: string;
  stream?: string;
  goals?: string[];
  strengths?: string[];
  weaknesses?: string[];
  skills?: string[];
  interests?: string[];
  additionalInfo?: string;
};

type InterviewType = "Technical" | "HR" | "Mixed";
type Difficulty = "Beginner" | "Intermediate" | "Advanced";

type Turn = {
  question: string;
  answer: string;
  feedback: string;
  score: number;
  improvedAnswer: string;
  tips: string[];
};

type InterviewRecord = {
  id: string;
  role: string;
  type: InterviewType;
  difficulty: Difficulty;
  date: string;
  turns: Turn[];
  overallFeedback: string;
};

const MODEL = "qwen2.5:3b";
const OLLAMA_URL = "http://localhost:11434/api/chat";

const ROLE_OPTIONS = [
  "AI/ML Engineer",
  "Generative AI Engineer",
  "Machine Learning Intern",
  "Data Analyst",
  "Python Developer",
  "Software Developer",
  "Frontend Developer",
  "Backend Developer",
  "DevOps Engineer",
  "Cloud Engineer",
  "Business Analyst",
  "General Fresher",
];

const TECH_TOPICS: Record<string, string[]> = {
  "AI/ML Engineer": [
    "Python",
    "Machine Learning",
    "Deep Learning",
    "NLP",
    "Model evaluation",
    "Data preprocessing",
  ],
  "Generative AI Engineer": [
    "Python",
    "LLMs",
    "Prompt engineering",
    "RAG",
    "Embeddings",
    "Vector databases",
    "Agents",
  ],
  "Machine Learning Intern": [
    "Python",
    "NumPy",
    "Pandas",
    "Scikit-learn",
    "Supervised learning",
    "Model evaluation",
  ],
  "Data Analyst": [
    "SQL",
    "Python",
    "Excel",
    "Pandas",
    "Statistics",
    "Data visualization",
  ],
  "Python Developer": [
    "Python",
    "OOP",
    "Data structures",
    "APIs",
    "Exception handling",
    "SQL",
  ],
  "Software Developer": [
    "Programming",
    "OOP",
    "Data structures",
    "Algorithms",
    "DBMS",
    "Git",
  ],
  "Frontend Developer": [
    "HTML",
    "CSS",
    "JavaScript",
    "React",
    "TypeScript",
    "Responsive design",
  ],
  "Backend Developer": [
    "Python",
    "FastAPI",
    "REST APIs",
    "SQL",
    "Authentication",
    "Testing",
  ],
  "DevOps Engineer": [
    "Linux",
    "Git",
    "Docker",
    "CI/CD",
    "Cloud",
    "Monitoring",
  ],
  "Cloud Engineer": [
    "Cloud concepts",
    "Networking",
    "Linux",
    "IAM",
    "Compute",
    "Storage",
  ],
  "Business Analyst": [
    "Requirements",
    "Communication",
    "SQL",
    "Excel",
    "Analytics",
    "Problem solving",
  ],
  "General Fresher": [
    "Projects",
    "Problem solving",
    "Communication",
    "Teamwork",
    "Learning ability",
  ],
};

function safeArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((x): x is string => typeof x === "string")
    : [];
}

// Safely parse JSON returned by Ollama.
function parseAIJson(raw: string): unknown {
  let cleaned = "";
  let insideString = false;
  let escaped = false;

  for (const char of raw) {
    if (insideString) {
      if (escaped) {
        cleaned += char;
        escaped = false;
      } else if (char === "\\") {
        cleaned += char;
        escaped = true;
      } else if (char === '"') {
        cleaned += char;
        insideString = false;
      } else if (char === "\n") {
        cleaned += "\\n";
      } else if (char === "\r") {
        cleaned += "\\r";
      } else if (char === "\t") {
        cleaned += "\\t";
      } else {
        cleaned += char;
      }
    } else {
      cleaned += char;

      if (char === '"') {
        insideString = true;
      }
    }
  }

  return JSON.parse(cleaned);
}

// Format bold text inside feedback.
function renderInlineMarkdown(text: string) {
  return text.split(/(\*\*.*?\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong
          key={index}
          className="font-semibold text-[var(--foreground)]"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }

    return part;
  });
}

// Render headings, numbered lists and bullet points.
function FormattedFeedback({ text }: { text: string }) {
  return (
    <div className="space-y-2">
      {text.split(/\r?\n/).map((rawLine, index) => {
        const line = rawLine.trim();

        if (!line) {
          return <div key={index} className="h-1" />;
        }

        const heading = line.match(/^#{1,3}\s+(.+)$/);

        if (heading) {
          return (
            <h3
              key={index}
              className="pt-2 text-sm font-bold text-cyan-600 dark:text-cyan-300"
            >
              {heading[1]}
            </h3>
          );
        }

        const numbered = line.match(/^\d+[.)]\s+(.+)$/);

        if (numbered) {
          return (
            <div key={index} className="flex gap-2 pl-1">
              <span className="shrink-0 text-cyan-500">•</span>
              <p>{renderInlineMarkdown(numbered[1])}</p>
            </div>
          );
        }

        const bullet = line.match(/^[-•]\s+(.+)$/);

        if (bullet) {
          return (
            <div key={index} className="flex gap-2 pl-1">
              <span className="shrink-0 text-cyan-500">•</span>
              <p>{renderInlineMarkdown(bullet[1])}</p>
            </div>
          );
        }

        return (
          <p key={index}>
            {renderInlineMarkdown(line)}
          </p>
        );
      })}
    </div>
  );
}

export default function InterviewPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState("local-user");

  const [role, setRole] = useState("AI/ML Engineer");
  const [type, setType] = useState<InterviewType>("Mixed");
  const [difficulty, setDifficulty] =
    useState<Difficulty>("Beginner");
  const [questionCount, setQuestionCount] = useState(5);

  const [stage, setStage] = useState<
    "setup" | "interview" | "result"
  >("setup");

  const [questions, setQuestions] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<InterviewRecord[]>([]);
  const [notice, setNotice] = useState("");

  const storageKey = `chronosphere-interviews-${userId}`;

  const currentQuestion = questions[currentIndex] || "";

  const topics = useMemo(
    () => TECH_TOPICS[role] || TECH_TOPICS["General Fresher"],
    [role]
  );

  // Load profile and current user.
  useEffect(() => {
    const rawProfile = localStorage.getItem("chronosphere-profile");
    const rawUser = localStorage.getItem("chronosphere-current-user");

    let parsedProfile: Profile | null = null;
    let resolvedUserId = "local-user";

    if (rawProfile) {
      try {
        parsedProfile = JSON.parse(rawProfile) as Profile;

        const profileWithUserId = parsedProfile as Profile & {
          userId?: string;
        };

        if (profileWithUserId.userId) {
          resolvedUserId = profileWithUserId.userId;
        }
      } catch {
        // Ignore invalid profile data.
      }
    }

    if (rawUser) {
      try {
        const user = JSON.parse(rawUser);

        if (user.id) {
          resolvedUserId = user.id;
        }
      } catch {
        // Ignore invalid user data.
      }
    }

    const timer = window.setTimeout(() => {
      setProfile(parsedProfile);
      setUserId(resolvedUserId);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Load interview history.
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    let parsedHistory: InterviewRecord[] = [];

    if (saved) {
      try {
        parsedHistory = JSON.parse(saved) as InterviewRecord[];
      } catch {
        parsedHistory = [];
      }
    }

    const timer = window.setTimeout(() => {
      setHistory(parsedHistory);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [storageKey]);

  // Save interview history.
  function saveHistory(records: InterviewRecord[]) {
    setHistory(records);
    localStorage.setItem(storageKey, JSON.stringify(records));
  }

  // Build personalized candidate context.
  function buildContext() {
    if (!profile) {
      return "No saved learner profile is available.";
    }

    return [
      `Learner name: ${profile.name || "Not provided"}`,
      `Education/status: ${profile.status || profile.category || "Not provided"}`,
      `Course/stream: ${profile.course || profile.stream || "Not provided"}`,
      `Goals: ${safeArray(profile.goals).join(", ") || "Not provided"}`,
      `Strengths: ${safeArray(profile.strengths).join(", ") || "Not provided"}`,
      `Skills: ${safeArray(profile.skills).join(", ") || "Not provided"}`,
      `Interests: ${safeArray(profile.interests).join(", ") || "Not provided"}`,
      `Additional information: ${profile.additionalInfo || "Not provided"}`,
    ].join("\n");
  }

  // Ollama API connection.
  async function callAI(
    prompt: string,
    system: string,
    jsonMode = false
  ) {
    const response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        stream: false,
        ...(jsonMode ? { format: "json" } : {}),
        options: {
          temperature: 0.2,
        },
        messages: [
          {
            role: "system",
            content: system,
          },
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(
        `Ollama request failed (${response.status}).`
      );
    }

    const data = await response.json();
    const content = data?.message?.content;

    if (typeof content !== "string" || !content.trim()) {
      throw new Error("The AI returned an empty response.");
    }

    return content.trim();
  }

  // Generate interview questions.
  async function startInterview() {
    setLoading(true);
    setError("");
    setNotice("");

    try {
      const system =
        "You are a realistic, supportive job interviewer. Generate relevant, clear interview questions. Never invent facts about the candidate. Return only a JSON array of strings, with no markdown.";

      const prompt = `Create exactly ${questionCount} interview questions for the role "${role}".

Interview type: ${type}.
Difficulty: ${difficulty}.

Topics to cover where relevant:
${topics.join(", ")}

Candidate context:
${buildContext()}

Rules:
- Mix role-specific questions with practical questions.
- Avoid duplicate questions.
- For HR questions, ask realistic fresher questions.
- For technical questions, match the selected difficulty.
- Return only a valid JSON array of exactly ${questionCount} question strings.`;

      const result = await callAI(prompt, system, true);

      const match = result.match(/\[[\s\S]*\]/);

      let parsed: unknown;

      if (match) {
        parsed = parseAIJson(match[0]);
      }

      if (!Array.isArray(parsed)) {
        throw new Error(
          "The AI did not return a valid question list. Please try again."
        );
      }

      const list = parsed
        .filter(
          (q): q is string =>
            typeof q === "string" && q.trim().length > 0
        )
        .slice(0, questionCount);

      if (list.length !== questionCount) {
        throw new Error(
          "The AI returned an incomplete question list. Please try again."
        );
      }

      setQuestions(list);
      setCurrentIndex(0);
      setTurns([]);
      setAnswer("");
      setStage("interview");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to start interview."
      );
    } finally {
      setLoading(false);
    }
  }

  // Evaluate candidate answer.
  async function submitAnswer() {
    if (!answer.trim() || !currentQuestion) return;

    setLoading(true);
    setError("");

    try {
      const system = `You are an experienced interviewer and practical career coach.

Evaluate only the candidate's answer to the question.
Be fair, constructive, specific and suitable for a ${difficulty.toLowerCase()} ${role} interview.

Do not claim the candidate has experience or skills they did not mention.

Return valid JSON only with keys:
score (integer 0-10),
feedback (2-4 sentences),
improvedAnswer (a natural sample answer that does not invent personal facts; use placeholders in square brackets where details are missing),
tips (array of exactly 3 concise strings).`;

      const prompt = `Role: ${role}
Interview type: ${type}
Difficulty: ${difficulty}

Candidate context:
${buildContext()}

Question:
${currentQuestion}

Candidate answer:
${answer}

Evaluate clarity, relevance, correctness where applicable, structure and completeness. Score honestly.`;

      const raw = await callAI(prompt, system, true);

      const match = raw.match(/\{[\s\S]*\}/);

      if (!match) {
        throw new Error(
          "The AI response could not be read. Please submit again."
        );
      }

      const parsed = parseAIJson(match[0]) as {
        score?: unknown;
        feedback?: unknown;
        improvedAnswer?: unknown;
        tips?: unknown;
      };

      const score = Math.max(
        0,
        Math.min(10, Number(parsed.score) || 0)
      );

      const turn: Turn = {
        question: currentQuestion,
        answer: answer.trim(),
        feedback: String(
          parsed.feedback ||
            "Review your answer for clarity and relevance."
        ),
        score,
        improvedAnswer: String(
          parsed.improvedAnswer ||
            "Add a specific example and explain your contribution."
        ),
        tips: Array.isArray(parsed.tips)
          ? parsed.tips.slice(0, 3).map(String)
          : [],
      };

      const updated = [...turns, turn];

      setTurns(updated);
      setAnswer("");

      if (currentIndex + 1 >= questions.length) {
        const avg =
          updated.reduce((sum, item) => sum + item.score, 0) /
          updated.length;

        const overall = await callAI(
          `Role: ${role}
Interview type: ${type}

Scores:
${updated.map((t, i) => `Q${i + 1}: ${t.score}/10`).join(", ")}

Feedback:
${updated.map((t, i) => `${i + 1}. ${t.feedback}`).join("\n")}

Give a concise overall assessment, two strengths if supported, and three priorities to improve. Do not invent candidate facts.`,
          "You are a constructive interview coach. Write a short plain-text final assessment with headings: Overall assessment, Strengths, Improve next. Be specific and realistic."
        );

        const record: InterviewRecord = {
          id: `${Date.now()}`,
          role,
          type,
          difficulty,
          date: new Date().toISOString(),
          turns: updated,
          overallFeedback: `Average score: ${avg.toFixed(1)}/10\n\n${overall}`,
        };

        saveHistory([record, ...history].slice(0, 20));

        setNotice(
          "Interview completed and saved to your history."
        );

        setStage("result");
      } else {
        setCurrentIndex((index) => index + 1);
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to evaluate this answer."
      );
    } finally {
      setLoading(false);
    }
  }

  // Restart interview.
  function restart() {
    setStage("setup");
    setQuestions([]);
    setTurns([]);
    setCurrentIndex(0);
    setAnswer("");
    setError("");
    setNotice("");
  }

  // Delete interview history record.
  function deleteRecord(id: string) {
    saveHistory(history.filter((item) => item.id !== id));
  }

  const averageScore = turns.length
    ? turns.reduce((sum, item) => sum + item.score, 0) / turns.length
    : 0;

    return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Back Button */}
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--muted)] transition hover:text-cyan-500"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </button>

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-cyan-500">
              <Sparkles size={18} />
              <span className="text-xs font-bold tracking-[0.2em]">
                AI PERSONAL TIME MACHINE
              </span>
            </div>

            <h1 className="text-3xl font-bold sm:text-4xl">
              AI Interview Preparation
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
              Practise realistic interviews, receive answer feedback and
              improve one question at a time.
            </p>
          </div>

          {/* AI Model */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm text-[var(--muted)]">
            <span className="text-xs">AI model</span>

            <div className="mt-1 flex items-center gap-2 font-medium text-[var(--foreground)]">
              <Bot size={16} className="text-cyan-500" />
              {MODEL}
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-500"
          >
            <XCircle size={18} className="mt-0.5 shrink-0" />
            <span className="flex-1">{error}</span>

            <button
              type="button"
              className="ml-auto"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <XCircle size={16} />
            </button>
          </div>
        )}

        {/* Success Notice */}
        {notice && (
          <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-300">
            {notice}
          </div>
        )}

        {/* SETUP SCREEN */}
        {stage === "setup" && (
          <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">

            {/* Setup Form */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-500">
                  <MessageCircle size={23} />
                </div>

                <div>
                  <h2 className="text-xl font-semibold">
                    Set up your mock interview
                  </h2>

                  <p className="text-sm text-[var(--muted)]">
                    Choose the role and interview style.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">

                {/* Target Role */}
                <label className="text-sm text-[var(--foreground)]">
                  Target role

                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                  >
                    {ROLE_OPTIONS.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>

                {/* Interview Type */}
                <label className="text-sm text-[var(--foreground)]">
                  Interview type

                  <select
                    value={type}
                    onChange={(e) =>
                      setType(e.target.value as InterviewType)
                    }
                    className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                  >
                    <option>Mixed</option>
                    <option>Technical</option>
                    <option>HR</option>
                  </select>
                </label>

                {/* Difficulty */}
                <label className="text-sm text-[var(--foreground)]">
                  Difficulty

                  <select
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as Difficulty)
                    }
                    className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </label>

                {/* Question Count */}
                <label className="text-sm text-[var(--foreground)]">
                  Number of questions

                  <select
                    value={questionCount}
                    onChange={(e) =>
                      setQuestionCount(Number(e.target.value))
                    }
                    className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                  >
                    <option value={5}>5 questions</option>
                    <option value={8}>8 questions</option>
                    <option value={10}>10 questions</option>
                  </select>
                </label>
              </div>

              {/* Topics */}
              <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--input)] p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <Code2 size={17} className="text-cyan-500" />
                  Topics likely to be covered
                </h3>

                <div className="flex flex-wrap gap-2">
                  {(type === "HR"
                    ? [
                        "Self-introduction",
                        "Strengths",
                        "Teamwork",
                        "Problem solving",
                        "Career goals",
                      ]
                    : type === "Technical"
                      ? topics
                      : [
                          ...topics.slice(0, 4),
                          "Self-introduction",
                          "Teamwork",
                        ]
                  ).map((topic) => (
                    <span
                      key={topic}
                      className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-xs text-[var(--muted)]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              {/* Start Interview */}
              <button
                type="button"
                onClick={startInterview}
                disabled={loading}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3.5 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900/30 border-t-slate-900" />
                    Preparing questions...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    Start Mock Interview
                    <ChevronRight size={18} />
                  </>
                )}
              </button>

              <p className="mt-3 text-center text-xs text-[var(--muted)]">
                Questions and feedback are generated locally through your
                Ollama model.
              </p>
            </section>

            {/* Right Sidebar */}
            <aside className="space-y-5">

              {/* Candidate Context */}
              <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-5">
                <h3 className="font-semibold">
                  Personalized candidate context
                </h3>

                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  The interviewer uses your saved profile when available.
                  It will not assume experience you have not provided.
                </p>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-[var(--muted)]">Name</span>
                    <span>
                      {profile?.name || "Not set"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-[var(--muted)]">Education</span>
                    <span className="text-right">
                      {profile?.course || profile?.status || "Not set"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-[var(--muted)]">Profile</span>
                    <span>
                      {profile ? "Loaded" : "Not found"}
                    </span>
                  </div>
                </div>
              </div>

              {/* How It Works */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
                <h3 className="mb-3 font-semibold">
                  How it works
                </h3>

                {[
                  "AI prepares role-specific questions.",
                  "Answer each question in your own words.",
                  "AI scores and reviews your answer.",
                  "Get an improved sample answer and tips.",
                ].map((item, i) => (
                  <div
                    key={item}
                    className="mb-3 flex gap-3 text-sm text-[var(--muted)]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 text-xs text-cyan-500">
                      {i + 1}
                    </span>

                    {item}
                  </div>
                ))}
              </div>

              {/* Past Interviews Summary */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
                <div className="flex items-center gap-2 font-semibold">
                  <History size={17} className="text-cyan-500" />
                  Past interviews

                  <span className="ml-auto text-cyan-500">
                    {history.length}
                  </span>
                </div>

                <p className="mt-2 text-sm text-[var(--muted)]">
                  Your latest 20 completed interviews are stored in this
                  browser.
                </p>
              </div>
            </aside>
          </div>
        )}

        {/* INTERVIEW SCREEN */}
        {stage === "interview" && (
          <section className="mx-auto max-w-3xl rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-8">

            {/* Interview Header */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-cyan-500">
                  {role} · {type} interview
                </p>

                <h2 className="mt-1 text-xl font-semibold">
                  Question {currentIndex + 1} of {questions.length}
                </h2>
              </div>

              <span className="rounded-full border border-[var(--border)] px-3 py-1 text-xs text-[var(--muted)]">
                {difficulty}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="mb-6 h-2 overflow-hidden rounded-full bg-[var(--border)]">
              <div
                className="h-full rounded-full bg-cyan-400 transition-all"
                style={{
                  width: `${((currentIndex + 1) / questions.length) * 100}%`,
                }}
              />
            </div>

            {/* Question */}
            <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-5">
              <div className="mb-3 flex items-center gap-2 text-sm text-cyan-500">
                <Bot size={17} />
                Interviewer
              </div>

              <p className="text-lg leading-relaxed">
                {currentQuestion}
              </p>
            </div>

            {/* Answer */}
            <label className="mt-6 block text-sm font-medium text-[var(--foreground)]">
              Your answer

              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                rows={7}
                placeholder="Type your answer here. Include examples where possible..."
                className="mt-2 w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--input)] p-4 text-sm leading-relaxed text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-cyan-400"
              />
            </label>

            {/* Interview Actions */}
            <div className="mt-4 flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={restart}
                className="rounded-xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--muted)] transition hover:bg-[var(--input)]"
              >
                End interview
              </button>

              <button
                type="button"
                onClick={submitAnswer}
                disabled={loading || !answer.trim()}
                className="flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900/30 border-t-slate-900" />
                    Evaluating...
                  </>
                ) : (
                  <>
                    <Send size={17} />
                    Submit answer
                  </>
                )}
              </button>
            </div>

            <p className="mt-3 text-xs text-[var(--muted)]">
              Your answer is evaluated before moving to the next question.
            </p>
          </section>
        )}

        {/* RESULT SCREEN */}
        {stage === "result" && (
          <section className="space-y-6">

            {/* Performance Summary */}
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-emerald-600 dark:text-emerald-300">
                    <Trophy size={20} />
                    Interview completed
                  </div>

                  <h2 className="text-2xl font-bold">
                    Your performance review
                  </h2>

                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {role} · {type} · {difficulty}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-6 py-4 text-center">
                  <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-300">
                    {averageScore.toFixed(1)}
                    <span className="text-base text-[var(--muted)]">/10</span>
                  </div>

                  <div className="text-xs text-[var(--muted)]">
                    Average score
                  </div>
                </div>
              </div>

              {/* Overall Feedback */}
              <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-sm leading-relaxed text-[var(--foreground)]">
                <FormattedFeedback
                  text={
                    history[0]?.overallFeedback ||
                    "Your interview feedback has been saved."
                  }
                />
              </div>

              {/* Restart */}
              <button
                type="button"
                onClick={restart}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                <RotateCcw size={17} />
                Start another interview
              </button>
            </div>

            {/* Individual Question Reviews */}
            <div className="space-y-4">
              {turns.map((turn, index) => (
                <article
                  key={index}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-cyan-500">
                        QUESTION {index + 1}
                      </p>

                      <h3 className="mt-1 font-semibold">
                        {turn.question}
                      </h3>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-sm font-semibold ${
                        turn.score >= 7
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                          : turn.score >= 4
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-300"
                            : "bg-rose-500/10 text-rose-600 dark:text-rose-300"
                      }`}
                    >
                      {turn.score}/10
                    </span>
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                        Your answer
                      </p>

                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)]">
                        {turn.answer}
                      </p>
                    </div>

                    <div>
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-cyan-600 dark:text-cyan-300">
                        Interviewer feedback
                      </p>

                      <p className="text-sm leading-relaxed text-[var(--foreground)]">
                        {turn.feedback}
                      </p>
                    </div>
                  </div>

                  {/* Improved Answer */}
                  <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                    <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-300">
                      <Star size={14} />
                      Suggested improved answer
                    </p>

                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)]">
                      {turn.improvedAnswer}
                    </p>
                  </div>

                  {/* Tips */}
                  {turn.tips.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {turn.tips.map((tip, i) => (
                        <li
                          key={i}
                          className="flex gap-2 text-sm text-[var(--muted)]"
                        >
                          <CheckCircle2
                            size={15}
                            className="mt-0.5 shrink-0 text-cyan-500"
                          />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* INTERVIEW HISTORY */}
        {stage === "setup" && history.length > 0 && (
          <section className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <History size={19} className="text-cyan-500" />

              <h2 className="text-lg font-semibold">
                Interview history
              </h2>

              <span className="ml-auto text-sm font-semibold text-cyan-500">
                {history.length}
              </span>
            </div>

            <div className="space-y-3">
              {history.map((record) => {
                const score = record.turns.length
                  ? record.turns.reduce((s, t) => s + t.score, 0) /
                    record.turns.length
                  : 0;

                return (
                  <div
                    key={record.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--input)] p-4"
                  >
                    <div>
                      <p className="font-medium">
                        {record.role}
                      </p>

                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {record.type} · {record.difficulty} ·{" "}
                        {new Date(record.date).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-cyan-500">
                        {score.toFixed(1)}/10
                      </span>

                      <button
                        type="button"
                        onClick={() => deleteRecord(record.id)}
                        aria-label="Delete interview record"
                        className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-rose-500/10 hover:text-rose-500"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="mt-8 text-center text-xs text-[var(--muted)]">
          AI Personal Time Machine · Interview practice data stays in this browser.
        </footer>
      </div>
    </main>
  );
}