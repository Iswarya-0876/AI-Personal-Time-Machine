"use client";

import {
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  ChevronDown,
  GraduationCap,
  Lightbulb,
  MessageCircle,
  NotebookPen,
  Send,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";

type Profile = Record<string, unknown>;

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

type ChatSession = {
  id: string;
  subject: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
};

const MODEL = "qwen2.5:3b";
const OLLAMA_URL = "http://localhost:11434/api/chat";

const DEFAULT_SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "Programming",
  "Python",
  "Data Structures",
  "Database Management Systems",
  "Computer Networks",
  "Operating Systems",
  "Artificial Intelligence",
  "Machine Learning",
  "Deep Learning",
  "Natural Language Processing",
];

function asText(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map(String).join(", ");
  }

  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "";
}

function collectSubjects(profile: Profile): string[] {
  const candidates = [
    profile.subjects,
    profile.higherEducationSubjects,
    profile.currentSubjects,
    profile.learningSubjects,
    profile.subject,
  ];

  const values = candidates.flatMap((value) =>
    Array.isArray(value) ? value : value ? [value] : []
  );

  const subjects = values
    .map(asText)
    .map((value) => value.trim())
    .filter(Boolean);

  return [
    ...new Set(subjects.length ? subjects : DEFAULT_SUBJECTS),
  ];
}

export default function LearningPage() {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement>(null);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [subjects, setSubjects] = useState<string[]>(DEFAULT_SUBJECTS);
  const [subject, setSubject] = useState("Python");
  const [level, setLevel] = useState("Beginner");
  const [mode, setMode] = useState("Explain a concept");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const userId = useMemo(
    () =>
      typeof profile?.userId === "string" && profile.userId
        ? profile.userId
        : "local-user",
    [profile]
  );

  const storageKey = `chronosphere-learning-${userId}`;

  // Load profile and learning history.
  useEffect(() => {
    const raw = localStorage.getItem("chronosphere-profile");

    if (
      !raw ||
      localStorage.getItem("chronosphere-onboarding-complete") !== "true"
    ) {
      router.replace("/onboarding");
      return;
    }

    let parsed: Profile;
    let list: string[];
    let savedSessions: ChatSession[] = [];

    try {
      parsed = JSON.parse(raw) as Profile;
      list = collectSubjects(parsed);

      const savedUserId =
        typeof parsed.userId === "string" && parsed.userId
          ? parsed.userId
          : "local-user";

      const saved = localStorage.getItem(
        `chronosphere-learning-${savedUserId}`
      );

      if (saved) {
        savedSessions = JSON.parse(saved) as ChatSession[];
      }
    } catch {
      const timer = window.setTimeout(() => {
        setError(
          "Your saved profile or learning history could not be read."
        );
      }, 0);

      return () => {
        window.clearTimeout(timer);
      };
    }

    const timer = window.setTimeout(() => {
      setProfile(parsed);
      setSubjects(list);
      setSubject(list[0] || "Python");
      setSessions(savedSessions);
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [router]);

  // Save learning history.
  useEffect(() => {
    if (profile) {
      localStorage.setItem(storageKey, JSON.stringify(sessions));
    }
  }, [sessions, profile, storageKey]);

  // Keep the latest message visible.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  function startNewSession(nextSubject = subject) {
    setSubject(nextSubject);
    setMessages([]);
    setActiveSession("");
    setInput("");
    setError("");
  }

  function loadSession(session: ChatSession) {
    setActiveSession(session.id);
    setSubject(session.subject);
    setMessages(session.messages);
    setError("");
  }

  function deleteSession(id: string) {
    setSessions((current) =>
      current.filter((session) => session.id !== id)
    );

    if (activeSession === id) {
      startNewSession();
    }
  }

  async function sendMessage(
    event?: FormEvent,
    preset?: string
  ) {
    event?.preventDefault();

    const question = (preset ?? input).trim();

    if (!question || loading) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
      createdAt: new Date().toISOString(),
    };

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput("");
    setLoading(true);
    setError("");

    const profileContext = [
      `Learner name: ${asText(profile?.name) || "Not provided"}`,
      `Education/status: ${asText(profile?.status) || asText(profile?.category) || "Not provided"}`,
      `Course/stream: ${asText(profile?.course) || asText(profile?.stream) || "Not provided"}`,
      `Learning goals: ${asText(profile?.goals) || "Not provided"}`,
      `Learning style: ${asText(profile?.learningStyle) || "Not provided"}`,
      `Strengths: ${asText(profile?.strengths) || "Not provided"}`,
      `Areas to improve: ${asText(profile?.weaknesses) || asText(profile?.challenges) || "Not provided"}`,
    ].join("\n");

    const systemPrompt = `You are ChronoSphere AI, an expert, patient and accurate academic tutor.

Selected subject: ${subject}
Learner level: ${level}
Requested learning mode: ${mode}

Learner context:
${profileContext}

Teaching instructions:

1. Answer the learner's actual question and stay focused on the selected subject.

2. Adapt vocabulary, depth and examples to the selected learner level.

3. Explain difficult concepts step by step. Define important terms before using them.

4. Include a simple example and, where useful, a practical real-world application.

5. For programming questions:
   - Provide complete, syntactically correct and runnable code when code is requested or useful.
   - Include all necessary imports and clearly state required packages.
   - Use realistic input data that matches the algorithm and library requirements.
   - Do not pass raw text directly to models that require numerical features.
   - For text machine-learning examples, use suitable preprocessing such as a scikit-learn Pipeline with TfidfVectorizer when appropriate.
   - Check variable names, input shapes, data types and function calls for consistency.
   - Explain important code sections and show expected output when it can be determined.
   - Never claim that code was executed or tested unless an execution tool actually did so.

6. For mathematics, show each calculation step and check the final result.

7. For AI and machine-learning topics, explain the intuition, workflow, suitable algorithms and practical use cases.

8. For science topics, distinguish established facts from simplified explanations.

9. If asked for practice questions or a quiz, provide questions first and a clearly separated answer key at the end.

10. If asked for revision notes, use clear headings, definitions, key points and a short recap.

11. If asked for an exam-oriented answer, organize it with an appropriate introduction, explanation, examples and conclusion.

12. Do not invent facts, citations, syllabus requirements, learner achievements or personal weaknesses.

13. If the question is ambiguous, briefly state the assumption you are using.

14. If you are uncertain, say so instead of guessing.

Use readable Markdown with headings, numbered steps, tables and fenced code blocks when they improve clarity.`;

    try {
      const response = await fetch(OLLAMA_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL,
          stream: false,
          messages: [
            {
              role: "system",
              content: systemPrompt,
            },
            ...updatedMessages.slice(-12).map((message) => ({
              role: message.role,
              content: message.content,
            })),
          ],
          options: {
            temperature: 0.35,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Ollama returned ${response.status}: ${
            (await response.text()).slice(0, 200)
          }`
        );
      }

      const data = await response.json();
      const answer = data?.message?.content;

      if (
        typeof answer !== "string" ||
        !answer.trim()
      ) {
        throw new Error(
          "The model returned an empty response. Please try again."
        );
      }

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: answer.trim(),
        createdAt: new Date().toISOString(),
      };

      const finalMessages = [
        ...updatedMessages,
        assistantMessage,
      ];

      setMessages(finalMessages);

      const sessionId = activeSession || crypto.randomUUID();

      setActiveSession(sessionId);

      setSessions((current) => {
        const existing = current.find(
          (session) => session.id === sessionId
        );

        const session: ChatSession = {
          id: sessionId,
          subject,
          title: existing?.title || question.slice(0, 52),
          updatedAt: new Date().toISOString(),
          messages: finalMessages,
        };

        return [
          session,
          ...current.filter((item) => item.id !== sessionId),
        ].slice(0, 30);
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown error.";

      setError(
        message.toLowerCase().includes("failed to fetch") ||
        message.toLowerCase().includes("networkerror")
          ? "Cannot reach Ollama. Confirm it is running at localhost:11434. If the browser reports a CORS error, Ollama must allow requests from http://localhost:3000."
          : message
      );
    } finally {
      setLoading(false);
    }
  }

  const quickPrompts = [
    {
      label: "Explain a topic",
      icon: Lightbulb,
      text: `Teach me an important ${subject} concept at ${level.toLowerCase()} level with an example.`,
    },
    {
      label: "Make revision notes",
      icon: NotebookPen,
      text: `Create well-organized revision notes for an important ${subject} topic at ${level.toLowerCase()} level.`,
    },
    {
      label: "Practice quiz",
      icon: Trophy,
      text: `Give me 5 ${level.toLowerCase()}-level practice questions about ${subject}. Put the answer key at the end.`,
    },
  ];

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-7 text-[var(--foreground)]">
      <div className="mx-auto max-w-7xl">

                {/* Back Button */}
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-5 inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        {/* Page Header */}
        <header className="mb-6">
          <div className="mb-2 flex items-center gap-2 text-violet-500">
            <GraduationCap size={20} />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Personalized learning space
            </span>
          </div>

          <h1 className="text-3xl font-bold">
            Subject-wise Learning Workspace
          </h1>

          <p className="mt-2 text-sm text-[var(--muted)]">
            Learn, ask questions, create notes and practice with your local AI tutor.
          </p>
        </header>

        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">

          {/* Left Sidebar */}
          <aside className="space-y-4">

            {/* Subjects */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
              <h2 className="mb-3 flex items-center gap-2 font-semibold">
                <BookOpen size={17} className="text-violet-500" />
                Your subjects
              </h2>

              <div className="max-h-72 space-y-1 overflow-y-auto">
                {subjects.map((item) => (
                  <button
                    key={item}
                    onClick={() => startNewSession(item)}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
                      subject === item
                        ? "bg-violet-600 text-white"
                        : "text-[var(--foreground)] hover:bg-[var(--card-secondary)]"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <p className="mt-3 text-xs leading-5 text-[var(--muted)]">
                Subjects are loaded from your saved profile when available.
                Select a subject to begin a new chat.
              </p>
            </section>

            {/* Recent Chats */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-semibold">
                  Recent learning chats
                </h2>

                <button
                  onClick={() => startNewSession()}
                  title="New chat"
                  className="text-xs text-violet-500 hover:text-violet-400"
                >
                  New
                </button>
              </div>

              {sessions.length === 0 ? (
                <p className="text-xs text-[var(--muted)]">
                  Your saved chats will appear here.
                </p>
              ) : (
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className={`flex items-center gap-1 rounded-lg border ${
                        activeSession === session.id
                          ? "border-violet-500/50 bg-violet-500/10"
                          : "border-[var(--border)]"
                      }`}
                    >
                      <button
                        onClick={() => loadSession(session)}
                        className="min-w-0 flex-1 p-2 text-left"
                      >
                        <span className="block truncate text-xs font-medium">
                          {session.title}
                        </span>

                        <span className="text-[10px] text-[var(--muted)]">
                          {session.subject}
                        </span>
                      </button>

                      <button
                        onClick={() => deleteSession(session.id)}
                        title="Delete chat"
                        className="p-2 text-[var(--muted)] hover:text-red-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>

          {/* Main Learning Area */}
          <section className="flex min-h-[720px] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)]">

            {/* Tutor Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                  <Brain size={21} />
                </div>

                <div>
                  <h2 className="font-semibold">
                    {subject} Tutor
                  </h2>

                  <p className="text-xs text-emerald-500">
                    Local Ollama model · {MODEL}
                  </p>
                </div>
              </div>

              <button
                onClick={() => startNewSession()}
                className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs text-[var(--muted)] hover:bg-[var(--card-secondary)]"
              >
                New conversation
              </button>
            </div>

            {/* Learning Settings */}
            <div className="flex flex-wrap gap-3 border-b border-[var(--border)] p-4">

              <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
                Level

                <span className="relative">
                  <select
                    value={level}
                    onChange={(event) => setLevel(event.target.value)}
                    className="appearance-none rounded-lg border border-[var(--border)] bg-[var(--input)] py-2 pl-3 pr-8 text-[var(--foreground)] outline-none focus:border-violet-500"
                  >
                    {["Beginner", "Intermediate", "Advanced"].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>

                  <ChevronDown
                    size={13}
                    className="pointer-events-none absolute right-2 top-2.5"
                  />
                </span>
              </label>

              <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
                Learning mode

                <span className="relative">
                  <select
                    value={mode}
                    onChange={(event) => setMode(event.target.value)}
                    className="appearance-none rounded-lg border border-[var(--border)] bg-[var(--input)] py-2 pl-3 pr-8 text-[var(--foreground)] outline-none focus:border-violet-500"
                  >
                    {[
                      "Explain a concept",
                      "Step-by-step solution",
                      "Create revision notes",
                      "Practice questions",
                      "Real-world examples",
                    ].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>

                  <ChevronDown
                    size={13}
                    className="pointer-events-none absolute right-2 top-2.5"
                  />
                </span>
              </label>
            </div>

                        {/* Chat Messages Area */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">

              {messages.length === 0 && (
                <div className="mx-auto max-w-2xl py-10 text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-500">
                    <Sparkles size={27} />
                  </div>

                  <h3 className="text-xl font-semibold">
                    What would you like to learn?
                  </h3>

                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Ask any question about {subject}, or choose a learning activity below.
                  </p>

                  <div className="mt-7 grid gap-3 sm:grid-cols-3">
                    {quickPrompts.map((item) => (
                      <button
                        key={item.label}
                        onClick={() => sendMessage(undefined, item.text)}
                        disabled={loading}
                        className="rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] p-4 text-left hover:border-violet-500/60 disabled:opacity-50"
                      >
                        <item.icon
                          size={19}
                          className="mb-3 text-violet-500"
                        />

                        <span className="block text-sm font-medium">
                          {item.label}
                        </span>

                        <span className="mt-1 block text-xs text-[var(--muted)]">
                          {item.label === "Practice quiz"
                            ? "Test your understanding"
                            : item.label === "Make revision notes"
                            ? "Prepare for revision"
                            : "Understand with examples"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-7 ${
                      message.role === "user"
                        ? "bg-violet-600 text-white"
                        : "border border-[var(--border)] bg-[var(--card-secondary)] text-[var(--foreground)]"
                    }`}
                  >
                    {message.role === "assistant" && (
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-violet-500">
                        <Sparkles size={13} />
                        AI Personal Time Machine Tutor
                      </div>
                    )}

                    <div className="whitespace-pre-wrap break-words">
                      {message.content}
                    </div>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-sm text-violet-500">
                  <Sparkles size={16} className="animate-pulse" />
                  Your tutor is preparing an answer...
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Error Message */}
            {error && (
              <div
                role="alert"
                className="mx-4 mb-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs leading-5 text-red-500"
              >
                {error}
              </div>
            )}

            {/* Message Input */}
            <form
              onSubmit={sendMessage}
              className="border-t border-[var(--border)] p-4"
            >
              <div className="flex items-end gap-2 rounded-xl border border-[var(--border)] bg-[var(--input)] p-2 focus-within:border-violet-500">

                <MessageCircle
                  size={18}
                  className="mb-2 ml-1 shrink-0 text-[var(--muted)]"
                />

                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void sendMessage();
                    }
                  }}
                  placeholder={`Ask a ${subject} question...`}
                  rows={2}
                  className="max-h-36 min-h-12 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)]"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  className="mb-1 flex h-10 w-10 items-center justify-center rounded-lg bg-violet-600 text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Send question"
                >
                  <Send size={17} />
                </button>
              </div>

              <p className="mt-2 text-center text-[10px] text-[var(--muted)]">
                Responses are generated by your local Ollama model.
                Verify important academic information with your course materials.
              </p>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}