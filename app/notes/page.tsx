"use client";

import {
  FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  WandSparkles,
} from "lucide-react";

type Profile = {
  name?: string;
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
};

type StudyNote = {
  id: string;
  title: string;
  subject: string;
  topic: string;
  style: "Quick Revision" | "Detailed Notes" | "Exam Preparation";
  content: string;
  createdAt: string;
  updatedAt: string;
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
  "DBMS",
  "Computer Networks",
  "Operating Systems",
  "Artificial Intelligence",
  "Machine Learning",
  "Deep Learning",
  "Natural Language Processing",
];

function collectSubjects(profile: Profile | null): string[] {
  if (!profile) return DEFAULT_SUBJECTS;

  const values = [
    ...(profile.subjects ?? []),
    ...(profile.higherEducationSubjects ?? []),
    ...(profile.currentSubjects ?? []),
    ...(profile.learningSubjects ?? []),
  ];

  const unique = [
    ...new Set(values.map((item) => item.trim()).filter(Boolean)),
  ];

  return unique.length ? unique : DEFAULT_SUBJECTS;
}

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function NotesPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState("local-user");
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [style, setStyle] =
    useState<StudyNote["style"]>("Quick Revision");
  const [extraInstructions, setExtraInstructions] = useState("");
  const [generatedContent, setGeneratedContent] = useState("");
  const [generatedTitle, setGeneratedTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedNoteId, setSelectedNoteId] = useState("");
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [storageReady, setStorageReady] = useState(false);

  const storageKey = `chronosphere-notes-${userId}`;
  const subjects = useMemo(() => collectSubjects(profile), [profile]);

  // Load profile and saved notes before enabling LocalStorage writes.
  useEffect(() => {
    const completed = localStorage.getItem(
      "chronosphere-onboarding-complete"
    );

    if (completed !== "true") {
      router.replace("/onboarding");
      return;
    }

    let resolvedUserId = "local-user";
    let parsedProfile: Profile | null = null;
    let parsedNotes: StudyNote[] = [];

    const savedProfile = localStorage.getItem("chronosphere-profile");

    if (savedProfile) {
      try {
        const parsed = JSON.parse(savedProfile) as Profile & {
          userId?: string;
        };

        parsedProfile = parsed;
        resolvedUserId = parsed.userId || "local-user";
      } catch {
        parsedProfile = null;
      }
    }

    const savedNotes = localStorage.getItem(
      `chronosphere-notes-${resolvedUserId}`
    );

    if (savedNotes) {
      try {
        const parsed = JSON.parse(savedNotes);
        parsedNotes = Array.isArray(parsed) ? parsed : [];
      } catch {
        parsedNotes = [];
      }
    }

    const timeoutId = window.setTimeout(() => {
      setProfile(parsedProfile);

      if (parsedProfile) {
        setSubject(
          collectSubjects(parsedProfile)[0] ?? DEFAULT_SUBJECTS[0]
        );
      }

      setUserId(resolvedUserId);
      setNotes(parsedNotes);
      setStorageReady(true);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [router]);

  // Save notes only after the correct user's notes have loaded.
  useEffect(() => {
    if (!storageReady) return;

    localStorage.setItem(storageKey, JSON.stringify(notes));
  }, [notes, storageKey, storageReady]);

  const filteredNotes = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return notes;

    return notes.filter((note) =>
      `${note.title} ${note.subject} ${note.topic}`
        .toLowerCase()
        .includes(term)
    );
  }, [notes, search]);

  async function generateNotes(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!subject || !topic.trim()) {
      setError("Please select a subject and enter a topic.");
      return;
    }

    setLoading(true);
    setError("");
    setGeneratedContent("");
    setGeneratedTitle("");
    setSelectedNoteId("");
    setEditing(false);

    const learnerContext = [
      profile?.category
        ? `Learner: ${profile.category}`
        : "",
      profile?.course
        ? `Course: ${profile.course}`
        : "",
      profile?.stream
        ? `Stream: ${profile.stream}`
        : "",
      profile?.level
        ? `Level: ${profile.level}`
        : "",
      profile?.learningStyle
        ? `Learning preference: ${profile.learningStyle}`
        : "",
    ]
      .filter(Boolean)
      .join("; ");

    const normalizedTopic = topic.trim().toLowerCase();

        const isAiHistory =
      normalizedTopic.includes(
        "history of artificial intelligence"
      ) ||
      normalizedTopic === "history of ai" ||
      normalizedTopic.includes(
        "introduction to artificial intelligence"
      );

    const isNeuralNetwork =
      normalizedTopic.includes("neural network");

    const isRobotics =
      normalizedTopic.includes("robotics");

    const isExpertSystem =
      normalizedTopic.includes("expert system");

    const formatInstruction =
      style === "Quick Revision"
        ? "Create concise revision notes: definition, 5-8 key points, essential terms, one short example, and a brief recap. Target about 350-500 words."
        : style === "Detailed Notes"
          ? "Create well-structured notes with clear explanations, important terminology, examples, applications, advantages and limitations where relevant, and a concise summary. Target about 700-1000 words."
          : "Create exam-focused notes with definitions, important points, relevant comparisons, and exactly 5 practice questions with answers at the end. Do not claim these are guaranteed exam questions. Target about 600-850 words.";

    const specialistGuidance = isAiHistory
      ? `For AI history, use a concise accurate chronology. Include: 1943 McCulloch-Pitts artificial neuron model; 1950 Turing's Computing Machinery and Intelligence/imitation game; 1956 Dartmouth workshop and John McCarthy's use of the term AI; early symbolic AI in the 1950s-60s including ELIZA and DENDRAL; first AI winter in 1974-1980; expert systems in the 1980s and second AI winter around 1987-1993; Deep Blue's 1997 chess victory; data/computing growth in the 2000s; AlexNet in 2012; AlphaGo in 2016; and generative AI/LLMs in the 2020s. Explain significance without saying any one event created modern AI.`
      : isNeuralNetwork
        ? "For neural networks, explain inputs, weights, bias, weighted sum, activation, input/hidden/output layers, forward propagation, loss, backpropagation and optimizer updates. Explain ReLU, sigmoid and softmax. Briefly cover feedforward, CNN, RNN and transformer architectures. Do not equate artificial neurons with biological neurons."
        : isRobotics
          ? "For robotics, distinguish robotics engineering from AI. Explain sensors, actuators, controller, power supply and end effector; describe the sense-plan-act-feedback cycle; explain how AI can support perception and planning; clarify that not every robot uses AI."
          : isExpertSystem
            ? "For expert systems, explain the knowledge base, inference engine, working memory and user interface; explain forward and backward chaining; distinguish stored domain knowledge from reasoning; include a suitable example and limitations."
            : "";

    const prompt = `Act as an accurate academic tutor. Create ${style.toLowerCase()} for the following learner.

Subject: ${subject}
Topic: ${topic.trim()}
Learner context: ${learnerContext || "Not provided"}
Additional instructions: ${extraInstructions.trim() || "None"}

Requirements:
- ${formatInstruction}
- Use clear Markdown headings, bullets and numbered steps where useful.
- Explain technical terms in simple language without losing accuracy.
- Include formulas or code only when relevant; code must be syntactically correct.
- Use practical examples relevant to the topic.

FACTUAL ACCURACY RULES (MANDATORY):
1. Verify every date, historical event, researcher, invention, technical definition and milestone before including it.
2. Never invent facts, dates, statistics, quotations, references or syllabus claims.
3. Keep historical events in the correct chronological order and in the correct year or decade.
4. Distinguish when an idea was proposed, when research began, when a system was demonstrated, and when it became widely adopted or commercialized.
5. Use exact dates only when they are well-established. If uncertain, give an appropriately broad period or clearly state that the date is uncertain.
6. Do not describe a person, system or event as the first unless that claim is well-established and relevant.
7. Distinguish established facts from estimates, interpretations and examples. Do not present assumptions as facts.
8. Before finishing, review the notes for incorrect dates, misplaced milestones, contradictions, unsupported claims and inaccurate examples. Correct any issue you find.
9. Prioritize factual correctness over length or detail. If you cannot confidently verify a detail from your knowledge, omit it or state the uncertainty rather than guessing.

- Avoid repetition and irrelevant sections.
${specialistGuidance ? `

Topic-specific accuracy guidance:
${specialistGuidance}` : ""}

Return only the notes, without a conversational introduction or closing message.`;

    const maxTokens =
      style === "Quick Revision"
        ? 600
        : style === "Detailed Notes"
          ? 1200
          : 1000;

    try {
      const response = await fetch(OLLAMA_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL,
          stream: true,
          messages: [
            {
              role: "system",
              content:
                "You create accurate, structured educational notes. Follow the requested length and never fabricate facts.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          options: {
            temperature: 0.2,
            num_predict: maxTokens,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Ollama returned HTTP ${response.status}.`
        );
      }

      if (!response.body) {
        throw new Error(
          "The browser could not read the streaming response."
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let accumulated = "";

      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, {
          stream: true,
        });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;

          const chunk = JSON.parse(line);

          const textChunk =
            chunk?.message?.content ?? "";

          if (textChunk) {
            accumulated += textChunk;
            setGeneratedContent(accumulated);
          }

          if (chunk?.error) {
            throw new Error(chunk.error);
          }
        }
      }

      buffer += decoder.decode();

      if (buffer.trim()) {
        const finalChunk = JSON.parse(buffer);

        const finalText =
          finalChunk?.message?.content ?? "";

        if (finalText) {
          accumulated += finalText;
          setGeneratedContent(accumulated);
        }

        if (finalChunk?.error) {
          throw new Error(finalChunk.error);
        }
      }

      if (!accumulated.trim()) {
        throw new Error(
          "The AI returned an empty response. Please try again."
        );
      }

      setGeneratedTitle(
        `${topic.trim()} – ${style}`
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to generate notes.";

      if (
        message.includes("Failed to fetch") ||
        message.includes("NetworkError")
      ) {
        setError(
          "Could not connect to Ollama. Make sure Ollama is running and browser access is allowed through OLLAMA_ORIGINS (CORS)."
        );
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

    // Save generated notes or update an existing note.
  function saveNote() {
    if (!generatedContent.trim()) return;

    const now = new Date().toISOString();

    if (selectedNoteId) {
      setNotes((current) =>
        current.map((note) =>
          note.id === selectedNoteId
            ? {
                ...note,
                title:
                  generatedTitle.trim() || note.title,
                subject,
                topic: topic.trim(),
                style,
                content: generatedContent,
                updatedAt: now,
              }
            : note
        )
      );

      setEditing(false);
    } else {
      const newNote: StudyNote = {
        id: makeId(),
        title:
          generatedTitle.trim() ||
          `${topic.trim()} – ${style}`,
        subject,
        topic: topic.trim(),
        style,
        content: generatedContent,
        createdAt: now,
        updatedAt: now,
      };

      setNotes((current) => [
        newNote,
        ...current,
      ]);

      setSelectedNoteId(newNote.id);
      setEditing(false);
    }
  }

  // Open an existing note.
  function openNote(note: StudyNote) {
    setSelectedNoteId(note.id);
    setSubject(note.subject);
    setTopic(note.topic);
    setStyle(note.style);
    setGeneratedTitle(note.title);
    setGeneratedContent(note.content);
    setEditing(false);
    setError("");
  }

  // Delete a saved note.
  function deleteNote(id: string) {
    setNotes((current) =>
      current.filter((note) => note.id !== id)
    );

    if (selectedNoteId === id) {
      setSelectedNoteId("");
      setGeneratedContent("");
      setGeneratedTitle("");
      setEditing(false);
    }
  }

  // Start creating a new note.
  function startNewNote() {
    setSelectedNoteId("");
    setTopic("");
    setGeneratedTitle("");
    setGeneratedContent("");
    setStyle("Quick Revision");
    setExtraInstructions("");
    setEditing(false);
    setError("");
  }

  // Copy generated notes.
  async function copyNotes() {
    if (!generatedContent) return;

    try {
      await navigator.clipboard.writeText(
        generatedContent
      );

      setCopied(true);

      window.setTimeout(
        () => setCopied(false),
        1800
      );
    } catch {
      setError(
        "Clipboard access was blocked by the browser."
      );
    }
  }

  // Download notes as Markdown.
  function downloadNotes() {
    if (!generatedContent) return;

    const blob = new Blob(
      [
        `# ${generatedTitle || topic}\n\n${generatedContent}`,
      ],
      {
        type: "text/markdown;charset=utf-8",
      }
    );

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;

    anchor.download = `${
      (topic || "study-notes")
        .replace(/[^a-z0-9]+/gi, "-")
        .toLowerCase()
    }.md`;

    anchor.click();
    URL.revokeObjectURL(url);
  }

    return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors">
      <div className="mx-auto max-w-7xl px-5 py-8 md:px-8">

        {/* Back button */}
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-7 inline-flex items-center gap-2 text-sm text-[var(--muted)] transition hover:text-[var(--foreground)]"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-500">
              <Sparkles size={15} />
              Your personal learning workspace
            </div>

            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              AI Study Notes
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
              Turn any subject and topic into clear,
              personalized notes with your local AI tutor.
            </p>
          </div>

          <button
            onClick={startNewNote}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-600 transition hover:bg-violet-500/20"
          >
            <Plus size={17} />
            New notes
          </button>
        </div>

        {/* Main layout */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,0.85fr)]">

          {/* Create notes section */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 md:p-6">

            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/10 p-2.5 text-violet-500">
                <WandSparkles size={20} />
              </div>

              <div>
                <h2 className="font-semibold">
                  Create study notes
                </h2>

                <p className="text-xs text-[var(--muted)]">
                  Choose a subject, topic and format.
                </p>
              </div>
            </div>

            <form
              onSubmit={generateNotes}
              className="space-y-4"
            >

              {/* Subject */}
              <div>
                <label className="mb-2 block text-sm text-[var(--foreground)]">
                  Subject
                </label>

                <select
                  value={subject}
                  onChange={(event) =>
                    setSubject(event.target.value)
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none focus:border-violet-500"
                >
                  {subjects.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              {/* Topic */}
              <div>
                <label className="mb-2 block text-sm text-[var(--foreground)]">
                  Topic
                </label>

                <input
                  value={topic}
                  onChange={(event) =>
                    setTopic(event.target.value)
                  }
                  placeholder="e.g. Supervised Learning, Photosynthesis, DBMS Normalization"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-violet-500"
                />
              </div>

              {/* Notes format */}
              <div>
                <label className="mb-2 block text-sm text-[var(--foreground)]">
                  Notes format
                </label>

                <div className="grid gap-2 sm:grid-cols-3">
                  {(
                    [
                      "Quick Revision",
                      "Detailed Notes",
                      "Exam Preparation",
                    ] as const
                  ).map((item) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setStyle(item)}
                      className={`rounded-xl border px-3 py-3 text-left text-xs font-medium transition ${
                        style === item
                          ? "border-violet-500 bg-violet-500/10 text-violet-600"
                          : "border-[var(--border)] bg-[var(--input)] text-[var(--muted)] hover:border-violet-400"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              {/* Additional instructions */}
              <div>
                <label className="mb-2 block text-sm text-[var(--foreground)]">
                  Additional instructions{" "}
                  <span className="text-[var(--muted)]">
                    (optional)
                  </span>
                </label>

                <textarea
                  value={extraInstructions}
                  onChange={(event) =>
                    setExtraInstructions(event.target.value)
                  }
                  rows={3}
                  placeholder="e.g. Explain with simple examples and include important formulas."
                  className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--input)] px-3 py-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-violet-500"
                />
              </div>

              {/* Error */}
              {error && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
                  {error}
                </p>
              )}

              {/* Generate button */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                    Generating notes... (live)
                  </>
                ) : (
                  <>
                    <Sparkles size={17} />
                    Generate AI Notes
                  </>
                )}
              </button>

              <p className="text-center text-[11px] text-[var(--muted)]">
                Powered by your local Ollama model: {MODEL}
              </p>
            </form>
          </section>

          {/* Notes preview */}
          <section className="flex min-h-[480px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 md:p-6">

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileText
                  size={19}
                  className="text-violet-500"
                />

                <h2 className="font-semibold">
                  Notes preview
                </h2>
              </div>

              {generatedContent && (
                <div className="flex gap-2">
                  <button
                    onClick={copyNotes}
                    className="rounded-lg border border-[var(--border)] p-2 text-[var(--muted)] transition hover:bg-[var(--input)]"
                    title="Copy notes"
                  >
                    {copied ? (
                      <Check size={16} />
                    ) : (
                      <Copy size={16} />
                    )}
                  </button>

                  <button
                    onClick={downloadNotes}
                    className="rounded-lg border border-[var(--border)] p-2 text-[var(--muted)] transition hover:bg-[var(--input)]"
                    title="Download Markdown"
                  >
                    <Download size={16} />
                  </button>
                </div>
              )}
            </div>

            {generatedContent ? (
              <div className="flex min-h-0 flex-1 flex-col">

                {/* Note title */}
                <input
                  value={generatedTitle}
                  onChange={(event) =>
                    setGeneratedTitle(event.target.value)
                  }
                  className="mb-3 rounded-lg border border-[var(--border)] bg-[var(--input)] px-3 py-2 text-sm font-semibold text-[var(--foreground)] outline-none focus:border-violet-500"
                  aria-label="Note title"
                />

                {/* Generated content */}
                <textarea
                  value={generatedContent}
                  onChange={(event) =>
                    setGeneratedContent(event.target.value)
                  }
                  readOnly={
                    !editing && Boolean(selectedNoteId)
                  }
                  className="min-h-[320px] flex-1 resize-y rounded-xl border border-[var(--border)] bg-[var(--input)] p-4 text-sm leading-7 text-[var(--foreground)] outline-none focus:border-violet-500"
                  aria-label="Generated study notes"
                />

                {/* Actions */}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={saveNote}
                    className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
                  >
                    <Save size={16} />
                    {editing ? "Save changes" : "Save notes"}
                  </button>

                  {selectedNoteId && (
                    <button
                      onClick={() => setEditing(!editing)}
                      className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--foreground)] transition hover:bg-[var(--input)]"
                    >
                      {editing
                        ? "Lock editing"
                        : "Edit notes"}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--input)] px-6 py-12 text-center">

                <div className="mb-4 rounded-2xl bg-violet-500/10 p-4 text-violet-500">
                  <BookOpen size={30} />
                </div>

                <h3 className="font-semibold">
                  Your notes will appear here
                </h3>

                <p className="mt-2 max-w-xs text-sm leading-6 text-[var(--muted)]">
                  Choose a subject and topic, then generate
                  notes to start learning.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Saved notes */}
        <section className="mt-7 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 md:p-6">

          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <Bookmark
                size={19}
                className="text-violet-500"
              />

              <div>
                <h2 className="font-semibold">
                  My saved notes
                </h2>

                <p className="text-xs text-[var(--muted)]">
                  {notes.length} saved{" "}
                  {notes.length === 1 ? "note" : "notes"}{" "}
                  on this device
                </p>
              </div>
            </div>

            {/* Search */}
            <div className="relative w-full sm:max-w-xs">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search saved notes..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] py-2.5 pl-9 pr-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-violet-500"
              />
            </div>
          </div>

          {/* Notes list */}
          {filteredNotes.length ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredNotes.map((note) => (
                <div
                  key={note.id}
                  className={`rounded-xl border p-4 transition ${
                    selectedNoteId === note.id
                      ? "border-violet-500/60 bg-violet-500/5"
                      : "border-[var(--border)] bg-[var(--input)]"
                  }`}
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {note.title}
                      </p>

                      <p className="mt-1 text-xs text-violet-500">
                        {note.subject} · {note.style}
                      </p>
                    </div>

                    <button
                      onClick={() => deleteNote(note.id)}
                      className="shrink-0 rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-red-500/10 hover:text-red-500"
                      title="Delete note"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <p className="line-clamp-2 text-xs leading-5 text-[var(--muted)]">
                    {note.content
                      .replace(/[#*`>-]/g, "")
                      .slice(0, 150)}
                  </p>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-[10px] text-[var(--muted)]">
                      {new Date(
                        note.updatedAt
                      ).toLocaleDateString()}
                    </span>

                    <button
                      onClick={() => openNote(note)}
                      className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] transition hover:border-violet-500 hover:text-violet-500"
                    >
                      Open notes
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border)] py-10 text-center">
              <FileText
                size={24}
                className="mx-auto mb-2 text-[var(--muted)]"
              />

              <p className="text-sm text-[var(--muted)]">
                {search
                  ? "No notes match your search."
                  : "No saved notes yet. Generate and save your first set of notes."}
              </p>
            </div>
          )}
        </section>

        {/* Footer */}
        <p className="mt-5 text-center text-xs text-[var(--muted)]">
          Your saved notes stay in this browser using
          LocalStorage. They are not synced to other devices.
        </p>
      </div>
    </main>
  );
}