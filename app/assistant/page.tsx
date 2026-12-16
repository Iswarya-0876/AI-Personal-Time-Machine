"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bot,
  Send,
  Sparkles,
  UserRound,
  Trash2,
  BookOpen,
  CalendarDays,
  Target,
  Lightbulb,
  MessageCircle,
  LoaderCircle,
  GraduationCap,
  Plus,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

type ChatMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
  createdAt: string;
};

type Profile = Record<string, unknown>;

type Task = {
  title?: string;
  completed?: boolean;
};

type ChatSession = {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
};

const OLLAMA_URL = "http://localhost:11434/api/chat";
const MODEL_NAME = "qwen2.5:3b";

const SUBJECTS = [
  "Auto-detect from my question",
  "General",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "Computer Science",
  "Python Programming",
  "Data Structures & Algorithms",
  "Artificial Intelligence",
  "Machine Learning",
  "Deep Learning",
  "Natural Language Processing",
  "Computer Vision",
  "Statistics",
  "Database Management Systems",
  "Operating Systems",
  "Computer Networks",
  "Economics",
  "Accountancy",
  "Business Studies",
  "Anatomy",
  "Physiology",
  "Pharmacology",
  "Other",
];

const MODES = [
  {
    id: "tutor",
    label: "Explain a concept",
    instruction:
      "Explain the concept clearly with a short definition, logical steps, and a relevant example.",
  },
  {
    id: "problem",
    label: "Solve a problem",
    instruction:
      "Solve the problem step by step. Show necessary calculations and the final answer.",
  },
  {
    id: "exam",
    label: "Exam preparation",
    instruction:
      "Give organized, exam-ready notes with headings, definitions, and important points.",
  },
  {
    id: "quiz",
    label: "Quiz & MCQs",
    instruction:
      "When appropriate, create 5 MCQs with four options and provide answers with brief explanations.",
  },
  {
    id: "code",
    label: "Code assistant",
    instruction:
      "Provide correct, runnable code when needed. Explain the approach, important lines, and expected output. Help debug errors.",
  },
  {
    id: "coach",
    label: "Study and work coach",
    instruction:
      "Give realistic, practical steps based on the user's goals, available time, and tasks.",
  },
];

const QUICK = [
  "Explain this topic with a simple example",
  "Give me 5 MCQs with answers",
  "Solve a question step by step",
  "Make short revision notes",
];

function asText(value: unknown): string {
  if (Array.isArray(value)) return value.map(String).join(", ");
  if (
    value === null ||
    value === undefined ||
    typeof value === "object"
  ) {
    return "";
  }
  return String(value);
}

function getProfileText(profile: Profile): string {
  return Object.entries(profile)
    .filter(([key, value]) => {
      const excluded = [
        "password",
        "userId",
        "id",
        "createdAt",
        "updatedAt",
      ];
      return (
        !excluded.includes(key) &&
        value !== null &&
        value !== undefined
      );
    })
    .map(([key, value]) => {
      const text =
        Array.isArray(value)
          ? value.join(", ")
          : typeof value === "object"
            ? JSON.stringify(value)
            : String(value);
      return `${key}: ${text}`;
    })
    .join("\n");
}

function detectUserCategory(profile: Profile): string {
  const text = getProfileText(profile).toLowerCase();

  if (
    /\b(mbbs|bds|nursing|medical|pharmacy|physiotherapy|medicine|clinical)\b/.test(
      text
    )
  ) {
    return "Medical learner";
  }

  if (
    /\b(b\.?tech|b\.?e\.?|engineering|computer science|aiml|artificial intelligence|machine learning)\b/.test(
      text
    )
  ) {
    return "Engineering learner";
  }

  if (
    /\b(class 11|class 12|\+1|\+2|intermediate|mpc|bipc|hpc)\b/.test(
      text
    )
  ) {
    return "Intermediate student";
  }

  if (
    /\b(class 1|class 2|class 3|class 4|class 5|class 6|class 7|class 8|class 9|class 10|school student)\b/.test(
      text
    )
  ) {
    return "School student";
  }

  if (
    /\b(professional|employee|working|freelancer|entrepreneur)\b/.test(
      text
    )
  ) {
    return "Working professional";
  }

  return "General learner";
}

function buildSystemPrompt(
  profile: Profile,
  tasks: Task[],
  subject: string,
  mode: string
): string {
  const details = getProfileText(profile);
  const category = detectUserCategory(profile);

  const pending =
    tasks
      .filter((task) => !task.completed)
      .map((task) => task.title)
      .filter(Boolean)
      .join("; ") || "None";

  const completed =
    tasks
      .filter((task) => task.completed)
      .map((task) => task.title)
      .filter(Boolean)
      .join("; ") || "None";

  const selectedMode =
    MODES.find((item) => item.id === mode) ?? MODES[0];

  return `You are AI Personal Time Machine, a fast, accurate, friendly, general-purpose AI assistant.

USER PROFILE:
${details || "No profile details available."}

AUTOMATICALLY DETECTED USER CATEGORY:
${category}

CURRENT SUBJECT SETTING:
${subject}

CURRENT RESPONSE MODE:
${selectedMode.label}
${selectedMode.instruction}

PENDING TASKS:
${pending}

COMPLETED TASKS:
${completed}

IMPORTANT BEHAVIOUR:
- Answer questions from all domains. Never restrict topics based on the user's education or profession.
- Use the detected category only to adjust explanation depth, vocabulary, and examples.
- Engineering: explain technical ideas, algorithms, implementation, debugging, and provide code when useful.
- Medical: support educational topics such as anatomy, physiology, pharmacology, and pathology. Do not present yourself as a doctor or diagnose personal conditions. Encourage professional care for personal medical concerns.
- Intermediate: use clear school/intermediate-level explanations, formulas, and examples.
- School: use simple language and short step-by-step explanations.
- Professionals: give practical, industry-oriented answers and examples.
- General learner: explain clearly without assuming specialist knowledge.
- If the selected subject is auto-detect, infer the topic from the user's question. If a specific subject is selected, use it as helpful context but do not force an unrelated question into it.
- Answer the actual question directly. Avoid long introductions and repeating the question.
- Keep simple answers short. Give detailed answers only when the question needs detail or the user asks for it.
- For code requests, provide complete, usable code when enough information is available.
- For calculations, show the essential steps.
- Use headings and bullets when they improve readability.
- Never invent facts, sources, values, or user information. State uncertainty when needed.
- Ask a clarification only when essential.
- Use saved profile and task information only when relevant.
- Be concise, useful, and quick. Do not add unrelated content.`;
}

function makeWelcomeMessage(name: string): ChatMessage {
  return {
    id: "welcome",
    role: "assistant",
    content: `Hello ${name || "there"}! I'm AI Personal Time Machine. Ask me about your studies, coding, work, or any general topic. I'll adapt my explanations to your profile.`,
    createdAt: new Date().toISOString(),
  };
}

function makeChat(name: string): ChatSession {
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    title: "New chat",
    messages: [makeWelcomeMessage(name)],
    createdAt: now,
    updatedAt: now,
  };
}

export default function AssistantPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [activeChatId, setActiveChatId] = useState("");
  const [input, setInput] = useState("");
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [mode, setMode] = useState("tutor");
  const [ready, setReady] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const userId = useMemo(
    () => asText(profile?.userId) || "local-user",
    [profile]
  );

  const chatsStorageKey = `chronosphere-chats-${userId}`;

  const activeChat =
    chats.find((chat) => chat.id === activeChatId) ?? null;

  const messages = activeChat?.messages ?? [];

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const rawProfile = localStorage.getItem(
        "chronosphere-profile"
      );

      if (
        !rawProfile ||
        localStorage.getItem("chronosphere-onboarding-complete") !==
          "true"
      ) {
        router.replace("/onboarding");
        return;
      }

      try {
        const parsed = JSON.parse(rawProfile) as Profile;
        setProfile(parsed);

        const id = asText(parsed.userId) || "local-user";

        const savedTasks = localStorage.getItem(
          `chronosphere-tasks-${id}`
        );

        if (savedTasks) {
          setTasks(JSON.parse(savedTasks) as Task[]);
        }

        const savedChats = localStorage.getItem(
          `chronosphere-chats-${id}`
        );

        if (savedChats) {
          const parsedChats = JSON.parse(savedChats) as ChatSession[];

          if (
            Array.isArray(parsedChats) &&
            parsedChats.length > 0
          ) {
            setChats(parsedChats);
            setActiveChatId(parsedChats[0].id);
          } else {
            const fresh = makeChat(asText(parsed.name));
            setChats([fresh]);
            setActiveChatId(fresh.id);
          }
        } else {
          // Migrate the previous single-chat history without deleting it.
          const oldHistory = localStorage.getItem(
            `chronosphere-chat-${id}`
          );

          let firstChat: ChatSession;

          if (oldHistory) {
            const oldMessages = JSON.parse(
              oldHistory
            ) as ChatMessage[];

            const firstUserMessage = Array.isArray(oldMessages)
              ? oldMessages.find(
                  (message) => message.role === "user"
                )
              : undefined;

            firstChat = {
              id: crypto.randomUUID(),
              title:
                firstUserMessage?.content.slice(0, 32) ||
                "Previous chat",
              messages:
                Array.isArray(oldMessages) &&
                oldMessages.length > 0
                  ? oldMessages
                  : [makeWelcomeMessage(asText(parsed.name))],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
          } else {
            firstChat = makeChat(asText(parsed.name));
          }

          setChats([firstChat]);
          setActiveChatId(firstChat.id);
        }

        setReady(true);
      } catch {
        setError("Unable to load your profile or chat history.");
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [router]);

  useEffect(() => {
    if (!ready || !profile || chats.length === 0) return;

    localStorage.setItem(
      chatsStorageKey,
      JSON.stringify(chats)
    );

    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats, ready, profile, chatsStorageKey]);

  const updateActiveChat = useCallback(
    (updater: (current: ChatSession) => ChatSession) => {
      setChats((previous) =>
        previous.map((chat) =>
          chat.id === activeChatId ? updater(chat) : chat
        )
      );
    },
    [activeChatId]
  );

  function createNewChat() {
    if (thinking || !profile) return;

    const chat = makeChat(asText(profile.name));

    setChats((previous) => [chat, ...previous]);
    setActiveChatId(chat.id);
    setInput("");
    setError("");
    setSidebarOpen(false);
  }

  function selectChat(id: string) {
    if (thinking) return;

    setActiveChatId(id);
    setError("");
    setSidebarOpen(false);
  }

  function deleteChat(id: string) {
    if (thinking) return;

    const remaining = chats.filter((chat) => chat.id !== id);

    if (remaining.length === 0) {
      const fresh = makeChat(asText(profile?.name));
      setChats([fresh]);
      setActiveChatId(fresh.id);
      return;
    }

    setChats(remaining);

    if (id === activeChatId) {
      setActiveChatId(remaining[0].id);
    }
  }

    // Send message and receive streamed response from Ollama
  async function sendMessage(
    event?: FormEvent,
    suggested?: string
  ) {
    event?.preventDefault();

    if (!profile || thinking || !activeChat) return;

    const content = (suggested ?? input).trim();
    if (!content) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      createdAt: new Date().toISOString(),
    };

    const assistantId = crypto.randomUUID();

    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
    };

    const updatedMessages = [
      ...activeChat.messages,
      userMessage,
      assistantPlaceholder,
    ];

    const title =
      activeChat.title === "New chat"
        ? content.slice(0, 36) +
          (content.length > 36 ? "…" : "")
        : activeChat.title;

    updateActiveChat((current) => ({
      ...current,
      title,
      messages: updatedMessages,
      updatedAt: new Date().toISOString(),
    }));

    setInput("");
    setError("");
    setThinking(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // Keep a short context window to reduce prompt processing time.
      const history = [...activeChat.messages, userMessage]
        .filter((message) => message.id !== "welcome")
        .slice(-10)
        .map((message) => ({
          role: message.role,
          content: message.content,
        }));

      const response = await fetch(OLLAMA_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: MODEL_NAME,
          messages: [
            {
              role: "system",
              content: buildSystemPrompt(
                profile,
                tasks,
                subject,
                mode
              ),
            },
            ...history,
          ],
          stream: true,
          keep_alive: "10m",
          options: {
            temperature: 0.4,
            num_predict: 384,
            num_ctx: 2048,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Ollama returned ${response.status}: ${(await response.text()).slice(0, 250)}`
        );
      }

      if (!response.body) {
        throw new Error(
          "Streaming is not supported by this response."
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let fullAnswer = "";

      const appendChunk = (chunk: string) => {
        if (!chunk) return;

        fullAnswer += chunk;

        updateActiveChat((current) => ({
          ...current,
          messages: current.messages.map((message) =>
            message.id === assistantId
              ? { ...message, content: fullAnswer }
              : message
          ),
          updatedAt: new Date().toISOString(),
        }));
      };

      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;

          const data = JSON.parse(line);

          appendChunk(data?.message?.content ?? "");

          if (data?.error) {
            throw new Error(data.error);
          }
        }
      }

      buffer += decoder.decode();

      if (buffer.trim()) {
        const data = JSON.parse(buffer);

        appendChunk(data?.message?.content ?? "");

        if (data?.error) {
          throw new Error(data.error);
        }
      }

      if (!fullAnswer.trim()) {
        throw new Error(
          "Ollama returned an empty response. Please try again."
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }

      const message =
        err instanceof Error
          ? err.message
          : "Unknown connection error.";

      setError(
        message.toLowerCase().includes("failed to fetch") ||
          message.toLowerCase().includes("networkerror")
          ? "Could not connect to Ollama. Check that Ollama is running and that its browser-origin settings allow your Next.js address."
          : message
      );

      updateActiveChat((current) => ({
        ...current,
        messages: current.messages.filter(
          (message) => message.id !== assistantId
        ),
      }));
    } finally {
      setThinking(false);
      abortRef.current = null;
    }
  }

  // Clear current conversation
  function clearCurrentChat() {
    if (thinking || !activeChat) return;

    updateActiveChat((current) => ({
      ...current,
      title: "New chat",
      messages: [
        makeWelcomeMessage(asText(profile?.name)),
      ],
      updatedAt: new Date().toISOString(),
    }));

    setError("");
  }

  // Loading state
  if (!ready || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--background)] p-8 text-[var(--foreground)]">
        {error || "Loading your assistant..."}
      </main>
    );
  }

  const category = detectUserCategory(profile);

  return (
    <main className="min-h-screen bg-[var(--background)] p-2 text-[var(--foreground)] sm:p-4">
      <div className="mx-auto flex h-[calc(100vh-1rem)] max-w-[1500px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-2xl sm:h-[calc(100vh-2rem)]">

        {/* Chat history sidebar */}
        <aside
          className={`${
            sidebarOpen ? "flex" : "hidden"
          } w-72 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--card-secondary)]`}
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] p-4">
            <div>
              <p className="font-semibold">
                AI Personal Time Machine
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Your AI conversations
              </p>
            </div>

            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--card)]"
              aria-label="Close chat history"
            >
              <PanelLeftClose size={18} />
            </button>
          </div>

          <button
            onClick={createNewChat}
            disabled={thinking}
            className="mx-3 my-3 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-3 py-3 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-50"
          >
            <Plus size={17} />
            New Chat
          </button>

          <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
            {chats.map((chat) => (
              <div
                key={chat.id}
                className={`group flex items-center gap-1 rounded-lg ${
                  chat.id === activeChatId
                    ? "bg-violet-500/15 text-violet-600 dark:text-violet-300"
                    : "text-[var(--muted)] hover:bg-[var(--card)]"
                }`}
              >
                <button
                  onClick={() => selectChat(chat.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 px-3 py-3 text-left text-sm"
                >
                  <MessageSquare size={15} className="shrink-0" />
                  <span className="truncate">{chat.title}</span>
                </button>

                <button
                  onClick={() => deleteChat(chat.id)}
                  disabled={thinking}
                  aria-label={`Delete ${chat.title}`}
                  className="mr-2 rounded p-1.5 text-[var(--muted)] opacity-0 hover:bg-red-500/15 hover:text-red-500 group-hover:opacity-100 disabled:opacity-30"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="border-t border-[var(--border)] p-3 text-xs text-[var(--muted)]">
            History is saved in this browser.
          </div>
        </aside>

        {/* Main chat */}
        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-[var(--border)] px-3 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              {!sidebarOpen && (
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--card-secondary)]"
                  aria-label="Open chat history"
                >
                  <PanelLeftOpen size={18} />
                </button>
              )}

              <button
                onClick={() => router.push("/dashboard")}
                className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--card-secondary)] hover:text-[var(--foreground)]"
                aria-label="Back to dashboard"
              >
                <ArrowLeft size={18} />
              </button>

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                <Bot size={21} />
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold sm:text-base">
                  AI Personal Time Machine
                </h1>

                <p className="text-xs text-emerald-500">
                  Local AI · {MODEL_NAME}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              <button
                onClick={createNewChat}
                disabled={thinking}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2 py-2 text-xs text-[var(--muted)] hover:bg-[var(--card-secondary)] disabled:opacity-50 sm:px-3"
              >
                <Plus size={14} />
                <span className="hidden sm:inline">New Chat</span>
              </button>

              <button
                onClick={clearCurrentChat}
                disabled={thinking}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2 py-2 text-xs text-[var(--muted)] hover:bg-[var(--card-secondary)] disabled:opacity-50 sm:px-3"
              >
                <Trash2 size={14} />
                <span className="hidden sm:inline">Clear</span>
              </button>
            </div>
          </header>

                    {/* Subject and response mode */}
          <section className="grid gap-3 border-b border-[var(--border)] bg-[var(--card-secondary)] px-3 py-3 sm:grid-cols-2 sm:px-6">
            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]">
                <GraduationCap
                  size={15}
                  className="text-violet-500"
                />
                Choose subject
              </span>

              <select
                value={subject}
                onChange={(event) =>
                  setSubject(event.target.value)
                }
                disabled={thinking}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-2.5 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
              >
                {SUBJECTS.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]">
                <Sparkles
                  size={15}
                  className="text-violet-500"
                />
                Response mode
              </span>

              <select
                value={mode}
                onChange={(event) =>
                  setMode(event.target.value)
                }
                disabled={thinking}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-2.5 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
              >
                {MODES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <p className="text-[11px] text-[var(--muted)] sm:col-span-2">
              Profile detected: {category}. Your profile adjusts
              the explanation level, but you can ask about any
              topic.
            </p>
          </section>

          {/* Chat messages */}
          <div className="flex-1 space-y-5 overflow-y-auto px-3 py-5 sm:px-6">
            <div className="mx-auto max-w-3xl rounded-xl border border-violet-500/20 bg-violet-500/5 p-3 sm:p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-violet-500">
                <Sparkles size={16} />
                Personalized assistant
              </div>

              <p className="text-xs leading-5 text-[var(--muted)]">
                {asText(profile.name) || "Your profile"} · {category}
                {asText(profile.course || profile.stream)
                  ? ` · ${asText(profile.course || profile.stream)}`
                  : ""}
                {" · "}
                {tasks.filter((task) => !task.completed).length}{" "}
                pending task(s)
              </p>
            </div>

            {messages.map((message) => (
              <div
                key={message.id}
                className={`mx-auto flex max-w-3xl items-start gap-3 ${
                  message.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                {message.role === "assistant" && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-500/15 text-violet-500">
                    <Bot size={17} />
                  </div>
                )}

                <div
                  className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
                    message.role === "user"
                      ? "rounded-tr-sm bg-violet-600 text-white"
                      : "min-h-10 rounded-tl-sm border border-[var(--border)] bg-[var(--card-secondary)] text-[var(--foreground)]"
                  }`}
                >
                  {message.content ||
                    (thinking && message.role === "assistant" ? (
                      <span className="text-[var(--muted)]">
                        Generating answer…
                      </span>
                    ) : null)}
                </div>

                {message.role === "user" && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--card-secondary)] text-[var(--foreground)]">
                    <UserRound size={16} />
                  </div>
                )}
              </div>
            ))}

            {thinking && (
              <div className="mx-auto flex max-w-3xl items-center gap-2 text-xs text-violet-500">
                <LoaderCircle
                  size={14}
                  className="animate-spin"
                />
                Streaming response from {MODEL_NAME}…
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Message input area */}
          <div className="border-t border-[var(--border)] bg-[var(--card-secondary)] px-3 py-3 sm:px-6 sm:py-4">
            {error && (
              <div
                role="alert"
                className="mx-auto mb-3 max-w-3xl rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs leading-5 text-red-500"
              >
                {error}
              </div>
            )}

            {/* Quick prompts */}
            <div className="mx-auto mb-3 flex max-w-3xl flex-wrap gap-2">
              {QUICK.map((question, index) => {
                const Icon = [
                  BookOpen,
                  CalendarDays,
                  Target,
                  Lightbulb,
                ][index];

                return (
                  <button
                    key={question}
                    disabled={thinking}
                    onClick={() =>
                      sendMessage(undefined, question)
                    }
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-3 py-2 text-xs text-[var(--muted)] transition hover:border-violet-500 hover:bg-violet-500/10 disabled:opacity-50"
                  >
                    <Icon size={13} />
                    {question}
                  </button>
                );
              })}
            </div>

                        {/* Message form */}
            <form
              onSubmit={sendMessage}
              className="mx-auto flex max-w-3xl items-end gap-2 rounded-xl border border-[var(--border)] bg-[var(--input)] p-2 focus-within:border-violet-500"
            >
              <MessageCircle
                className="mb-3 ml-2 shrink-0 text-[var(--muted)]"
                size={18}
              />

              <textarea
                value={input}
                onChange={(event) =>
                  setInput(event.target.value)
                }
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey
                  ) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask me anything…"
                rows={1}
                className="max-h-32 min-h-11 flex-1 resize-y bg-transparent px-2 py-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)]"
              />

              <button
                type="submit"
                disabled={!input.trim() || thinking}
                className="mb-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Send message"
              >
                {thinking ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <Send size={17} />
                )}
              </button>
            </form>

            <p className="mt-2 text-center text-[11px] text-[var(--muted)]">
              Powered by local Ollama · Responses stream as they
              are generated · Chat history is saved in this
              browser.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}