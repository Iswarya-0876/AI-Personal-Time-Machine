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
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Pencil,
  X,
} from "lucide-react";

type Difficulty = "Easy" | "Medium" | "Hard";

type CardStatus = "new" | "known" | "review";

type Profile = {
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
};

type Flashcard = {
  id: string;
  question: string;
  answer: string;
  subject: string;
  topic: string;
  difficulty: Difficulty;
  status: CardStatus;
};

type FlashcardSet = {
  id: string;
  title: string;
  subject: string;
  topic: string;
  difficulty: Difficulty;
  cards: Flashcard[];
  createdAt: string;
};

const MODEL = "qwen2.5:3b";

const OLLAMA_URL =
  "http://localhost:11434/api/chat";

const DEFAULT_SUBJECTS = [
  "Artificial Intelligence",
  "Machine Learning",
  "Deep Learning",
  "Natural Language Processing",
  "Python",
  "Programming",
  "Data Structures",
  "DBMS",
  "Computer Networks",
  "Operating Systems",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
];

function makeId() {
  return typeof crypto !== "undefined" &&
    "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()
        .toString(16)
        .slice(2)}`;
}

function getSubjects(
  profile: Profile | null
): string[] {
  if (!profile) return DEFAULT_SUBJECTS;

  const subjects = [
    ...(profile.subjects ?? []),
    ...(profile.higherEducationSubjects ?? []),
    ...(profile.currentSubjects ?? []),
    ...(profile.learningSubjects ?? []),
  ];

  const unique = [
    ...new Set(
      subjects
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ];

  return unique.length
    ? unique
    : DEFAULT_SUBJECTS;
}

function parseFlashcards(
  raw: string
): { question: string; answer: string }[] {
  if (!raw || !raw.trim()) {
    throw new Error(
      "Ollama returned an empty response."
    );
  }

  const cleaned = raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  let parsed: unknown;

  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const firstArray = cleaned.indexOf("[");
    const lastArray = cleaned.lastIndexOf("]");

    if (
      firstArray === -1 ||
      lastArray <= firstArray
    ) {
      throw new Error(
        "The AI response was not valid JSON. Please try again."
      );
    }

    try {
      parsed = JSON.parse(
        cleaned.slice(firstArray, lastArray + 1)
      );
    } catch {
      throw new Error(
        "Could not read the AI-generated flashcards. Please try again."
      );
    }
  }

  let items: unknown[] = [];

  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (
    parsed &&
    typeof parsed === "object"
  ) {
    const object = parsed as Record<
      string,
      unknown
    >;

    const possibleArrays = [
      object.flashcards,
      object.cards,
      object.questions,
      object.items,
      object.data,
    ];

    const found = possibleArrays.find(
      Array.isArray
    );

    if (Array.isArray(found)) {
      items = found;
    }
  }

  const result: {
    question: string;
    answer: string;
  }[] = [];

  for (const item of items) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const card = item as Record<
      string,
      unknown
    >;

    const question = String(
      card.question ??
        card.front ??
        card.prompt ??
        card.term ??
        card.q ??
        ""
    ).trim();

    const answer = String(
      card.answer ??
        card.back ??
        card.response ??
        card.definition ??
        card.a ??
        ""
    ).trim();

    if (question && answer) {
      result.push({
        question,
        answer,
      });
    }
  }

  const unique = result.filter(
    (card, index, array) =>
      array.findIndex(
        (other) =>
          other.question.toLowerCase() ===
          card.question.toLowerCase()
      ) === index
  );

  if (unique.length === 0) {
    throw new Error(
      "The AI response contained no readable question-and-answer cards. Try again with a simpler topic."
    );
  }

  return unique;
}

export default function FlashcardsPage() {
  const router = useRouter();

  const [profile, setProfile] =
    useState<Profile | null>(null);

  const [userId, setUserId] =
    useState("local-user");

  const [profileLoaded, setProfileLoaded] =
    useState(false);

  const [subject, setSubject] = useState(
    "Artificial Intelligence"
  );

  const [topic, setTopic] = useState("");

  const [difficulty, setDifficulty] =
    useState<Difficulty>("Medium");

  const [count, setCount] = useState(10);

  const [extraInstructions, setExtraInstructions] =
    useState("");

  const [cards, setCards] =
    useState<Flashcard[]>([]);

  const [activeIndex, setActiveIndex] =
    useState(0);

  const [flipped, setFlipped] =
    useState(false);

  const [sets, setSets] =
    useState<FlashcardSet[]>([]);

  const [loadedStorageKey, setLoadedStorageKey] =
    useState("");

  const [selectedSetId, setSelectedSetId] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  // Edit functionality
  const [editingSetId, setEditingSetId] =
    useState("");

  const [editTitle, setEditTitle] =
    useState("");

  const [editSubject, setEditSubject] =
    useState("");

  const [editTopic, setEditTopic] =
    useState("");

  const [editDifficulty, setEditDifficulty] =
    useState<Difficulty>("Medium");

  const [editCards, setEditCards] =
    useState<Flashcard[]>([]);

  const storageKey =
    `chronosphere-flashcards-${userId}`;

  const subjects = useMemo(
    () => getSubjects(profile),
    [profile]
  );

  const activeCard = cards[activeIndex];

  const knownCount = cards.filter(
    (card) => card.status === "known"
  ).length;

  const reviewCount = cards.filter(
    (card) => card.status === "review"
  ).length;

  const filteredSets = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return sets;

    return sets.filter((set) =>
      `${set.title} ${set.subject} ${set.topic}`
        .toLowerCase()
        .includes(term)
    );
  }, [sets, search]);

  // Load user profile and identify logged-in user
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const storedUser =
          localStorage.getItem("chronosphere-user") ||
          localStorage.getItem("user");

        if (storedUser) {
          const parsed = JSON.parse(storedUser);

          const id =
            parsed.userId ||
            parsed.id ||
            parsed._id ||
            parsed.email ||
            "local-user";

          setUserId(String(id));
          setProfile(parsed);
        }
      } catch (err) {
        console.error(
          "Could not load user profile:",
          err
        );
      } finally {
        setProfileLoaded(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Load saved flashcard sets
  useEffect(() => {
    if (!profileLoaded) return;

    const key =
      `chronosphere-flashcards-${userId}`;

    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(key);

        if (saved) {
          const parsed = JSON.parse(saved);

          setSets(
            Array.isArray(parsed) ? parsed : []
          );
        } else {
          setSets([]);
        }
      } catch (err) {
        console.error(
          "Could not load flashcard sets:",
          err
        );

        setSets([]);
      }

      setLoadedStorageKey(key);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [profileLoaded, userId]);

  // Save flashcard sets whenever they change
  useEffect(() => {
    if (
      !loadedStorageKey ||
      loadedStorageKey !== storageKey
    ) {
      return;
    }

    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(sets)
      );
    } catch (err) {
      console.error(
        "Could not save flashcard sets:",
        err
      );
    }
  }, [sets, storageKey, loadedStorageKey]);

    // Generate flashcards using Ollama
  async function generateFlashcards(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!topic.trim()) {
      setError("Please enter a topic.");
      return;
    }

    setLoading(true);
    setError("");
    setCards([]);
    setActiveIndex(0);
    setFlipped(false);
    setSelectedSetId("");

    const prompt = `
You are an expert teacher and flashcard creator.

Create exactly ${count} useful flashcards.

Subject: ${subject}
Topic: ${topic}
Difficulty: ${difficulty}

Additional instructions:
${extraInstructions.trim() || "No additional instructions."}

Requirements:
1. Questions must be clear and easy to understand.
2. Answers must be accurate and informative.
3. Avoid duplicate questions.
4. Match the requested difficulty level.
5. Cover important concepts, definitions, applications and examples.
6. Keep answers concise but meaningful.
7. Return ONLY valid JSON.
8. Do not include markdown or explanations outside JSON.

Return the following JSON format:

{
  "flashcards": [
    {
      "question": "Question here",
      "answer": "Answer here"
    }
  ]
}
`;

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
              role: "system",
              content:
                "You generate accurate educational flashcards. Always return valid JSON only.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          stream: false,
          format: "json",
          options: {
            temperature: 0.4,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Ollama request failed (${response.status}). Make sure Ollama is running.`
        );
      }

      const data = await response.json();

      const rawContent = data?.message?.content;

      if (!rawContent) {
        throw new Error(
          "The AI did not return a response."
        );
      }

      const generated = parseFlashcards(rawContent);

      const newCards: Flashcard[] = generated.map(
        (card) => ({
          id: makeId(),
          question: card.question,
          answer: card.answer,
          subject,
          topic,
          difficulty,
          status: "new",
        })
      );

      setCards(newCards);
      setActiveIndex(0);
      setFlipped(false);
    } catch (err) {
      console.error(
        "Flashcard generation error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while generating flashcards."
      );
    } finally {
      setLoading(false);
    }
  }

  // Navigate between cards
  function goToCard(index: number) {
    if (index < 0 || index >= cards.length) return;

    setActiveIndex(index);
    setFlipped(false);
  }

  function nextCard() {
    if (activeIndex < cards.length - 1) {
      goToCard(activeIndex + 1);
    }
  }

  function previousCard() {
    if (activeIndex > 0) {
      goToCard(activeIndex - 1);
    }
  }

  // Mark current card as known or requiring revision
  function updateCardStatus(status: CardStatus) {
    if (!activeCard) return;

    setCards((previous) =>
      previous.map((card, index) =>
        index === activeIndex
          ? { ...card, status }
          : card
      )
    );

    setFlipped(false);
  }

  // Reset current flashcard practice
  function resetPractice() {
    setCards((previous) =>
      previous.map((card) => ({
        ...card,
        status: "new",
      }))
    );

    setActiveIndex(0);
    setFlipped(false);
  }

  // Save generated flashcards as a set
  function saveFlashcardSet() {
    if (cards.length === 0) {
      setError(
        "Generate flashcards before saving."
      );
      return;
    }

    const newSet: FlashcardSet = {
      id: makeId(),
      title: `${topic.trim()} Flashcards`,
      subject,
      topic: topic.trim(),
      difficulty,
      cards: cards.map((card) => ({ ...card })),
      createdAt: new Date().toISOString(),
    };

    setSets((previous) => [
      newSet,
      ...previous,
    ]);

    setSelectedSetId(newSet.id);
    setError("");
  }

  // Open a saved flashcard set
  function openFlashcardSet(set: FlashcardSet) {
    setCards(
      set.cards.map((card) => ({ ...card }))
    );

    setActiveIndex(0);
    setFlipped(false);
    setSelectedSetId(set.id);
    setError("");

    setSubject(set.subject);
    setTopic(set.topic);
    setDifficulty(set.difficulty);
  }

  // Delete a saved flashcard set
  function deleteFlashcardSet(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this flashcard set?"
    );

    if (!confirmed) return;

    setSets((previous) =>
      previous.filter((set) => set.id !== id)
    );

    if (selectedSetId === id) {
      setSelectedSetId("");
    }

    if (editingSetId === id) {
      cancelEditingSet();
    }
  }

    // Start editing a saved set
  function startEditingSet(set: FlashcardSet) {
    setEditingSetId(set.id);
    setEditTitle(set.title);
    setEditSubject(set.subject);
    setEditTopic(set.topic);
    setEditDifficulty(set.difficulty);

    setEditCards(
      set.cards.map((card) => ({ ...card }))
    );

    setError("");

    window.setTimeout(() => {
      document
        .getElementById("flashcard-edit-panel")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 100);
  }

  // Cancel editing
  function cancelEditingSet() {
    setEditingSetId("");
    setEditTitle("");
    setEditSubject("");
    setEditTopic("");
    setEditDifficulty("Medium");
    setEditCards([]);
  }

  // Update a particular card while editing
  function updateEditedCard(
    cardId: string,
    field: "question" | "answer",
    value: string
  ) {
    setEditCards((previous) =>
      previous.map((card) =>
        card.id === cardId
          ? { ...card, [field]: value }
          : card
      )
    );
  }

  // Add a new card to the set being edited
  function addEditedCard() {
    const newCard: Flashcard = {
      id: makeId(),
      question: "",
      answer: "",
      subject: editSubject,
      topic: editTopic,
      difficulty: editDifficulty,
      status: "new",
    };

    setEditCards((previous) => [
      ...previous,
      newCard,
    ]);
  }

  // Remove a card from the set being edited
  function removeEditedCard(cardId: string) {
    setEditCards((previous) =>
      previous.filter(
        (card) => card.id !== cardId
      )
    );
  }

  // Save edited flashcard set
  function saveEditedSet() {
    if (!editingSetId) return;

    if (
      !editTitle.trim() ||
      !editSubject.trim() ||
      !editTopic.trim()
    ) {
      setError(
        "Please fill in the title, subject and topic."
      );
      return;
    }

    if (editCards.length === 0) {
      setError(
        "A flashcard set must contain at least one card."
      );
      return;
    }

    const invalidCard = editCards.some(
      (card) =>
        !card.question.trim() ||
        !card.answer.trim()
    );

    if (invalidCard) {
      setError(
        "Please fill in every flashcard question and answer."
      );
      return;
    }

    const updatedCards = editCards.map((card) => ({
      ...card,
      subject: editSubject.trim(),
      topic: editTopic.trim(),
      difficulty: editDifficulty,
      question: card.question.trim(),
      answer: card.answer.trim(),
    }));

    const updatedSets = sets.map((set) =>
      set.id === editingSetId
        ? {
            ...set,
            title: editTitle.trim(),
            subject: editSubject.trim(),
            topic: editTopic.trim(),
            difficulty: editDifficulty,
            cards: updatedCards,
          }
        : set
    );

    setSets(updatedSets);

    if (selectedSetId === editingSetId) {
      setCards(updatedCards);
      setActiveIndex(0);
      setFlipped(false);
    }

    cancelEditingSet();
    setError("");
  }

  // Copy current card content
  async function copyCurrentCard() {
    if (!activeCard) return;

    try {
      await navigator.clipboard.writeText(
        `Question: ${activeCard.question}\n\nAnswer: ${activeCard.answer}`
      );
    } catch (err) {
      console.error(
        "Could not copy flashcard:",
        err
      );

      setError(
        "Could not copy the flashcard."
      );
    }
  }

  // Clear generated cards
  function clearGeneratedCards() {
    setCards([]);
    setActiveIndex(0);
    setFlipped(false);
    setSelectedSetId("");
    setError("");
  }

    return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-6 text-[var(--foreground)] md:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-2.5 text-[var(--muted)] transition hover:opacity-80"
              aria-label="Back to dashboard"
            >
              <ArrowLeft size={20} />
            </button>

            <div>
              <h1 className="text-2xl font-bold md:text-3xl">
                AI Flashcards
              </h1>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Learn faster with AI-powered flashcards.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-sm text-cyan-500">
            <Sparkles size={17} />
            Powered by Ollama
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="mb-7 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="mb-2 flex items-center gap-2 text-[var(--muted)]">
              <Layers size={17} />
              <span className="text-sm">Current Cards</span>
            </div>
            <p className="text-2xl font-bold">{cards.length}</p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="mb-2 flex items-center gap-2 text-green-500">
              <Check size={17} />
              <span className="text-sm">Known</span>
            </div>
            <p className="text-2xl font-bold">{knownCount}</p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="mb-2 flex items-center gap-2 text-amber-500">
              <RotateCcw size={17} />
              <span className="text-sm">Need Review</span>
            </div>
            <p className="text-2xl font-bold">{reviewCount}</p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="mb-2 flex items-center gap-2 text-cyan-500">
              <Bookmark size={17} />
              <span className="text-sm">Saved Sets</span>
            </div>
            <p className="text-2xl font-bold">{sets.length}</p>
          </div>
        </div>

        {/* AI Generator */}
        <section className="mb-7 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 md:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-500">
              <Sparkles size={22} />
            </div>

            <div>
              <h2 className="text-xl font-semibold">
                Generate Flashcards
              </h2>
              <p className="text-sm text-[var(--muted)]">
                Create personalized study cards with AI.
              </p>
            </div>
          </div>

          <form onSubmit={generateFlashcards}>
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="subject"
                  className="mb-2 block text-sm font-medium text-[var(--foreground)]"
                >
                  Subject
                </label>

                <select
                  id="subject"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                >
                  {subjects.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="topic"
                  className="mb-2 block text-sm font-medium text-[var(--foreground)]"
                >
                  Topic
                </label>

                <input
                  id="topic"
                  type="text"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  placeholder="Example: Multi-Agent Systems"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-cyan-400"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="difficulty"
                  className="mb-2 block text-sm font-medium text-[var(--foreground)]"
                >
                  Difficulty
                </label>

                <select
                  id="difficulty"
                  value={difficulty}
                  onChange={(event) =>
                    setDifficulty(event.target.value as Difficulty)
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="count"
                  className="mb-2 block text-sm font-medium text-[var(--foreground)]"
                >
                  Number of Flashcards
                </label>

                <select
                  id="count"
                  value={count}
                  onChange={(event) =>
                    setCount(Number(event.target.value))
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                >
                  <option value={5}>5 Cards</option>
                  <option value={10}>10 Cards</option>
                  <option value={15}>15 Cards</option>
                  <option value={20}>20 Cards</option>
                </select>
              </div>
            </div>

            <div className="mt-5">
              <label
                htmlFor="instructions"
                className="mb-2 block text-sm font-medium text-[var(--foreground)]"
              >
                Additional Instructions (Optional)
              </label>

              <textarea
                id="instructions"
                value={extraInstructions}
                onChange={(event) =>
                  setExtraInstructions(event.target.value)
                }
                rows={3}
                placeholder="Example: Include definitions, examples and important exam points."
                className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-cyan-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Generating Flashcards...
                </>
              ) : (
                <>
                  <Sparkles size={19} />
                  Generate with AI
                </>
              )}
            </button>
          </form>
        </section>

        {/* Flashcard Practice */}
        {cards.length > 0 && activeCard && (
          <section className="mb-7 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 md:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">
                  Flashcard Practice
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {subject} · {topic} · {difficulty}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyCurrentCard}
                  className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--muted)] hover:opacity-80"
                >
                  <Copy size={15} />
                  Copy
                </button>

                <button
                  type="button"
                  onClick={resetPractice}
                  className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--muted)] hover:opacity-80"
                >
                  <RotateCcw size={15} />
                  Reset
                </button>
              </div>
            </div>

            {/* Progress */}
            <div className="mb-5">
              <div className="mb-2 flex justify-between text-sm text-[var(--muted)]">
                <span>
                  Card {activeIndex + 1} of {cards.length}
                </span>

                <span>
                  {Math.round(
                    ((activeIndex + 1) / cards.length) * 100
                  )}
                  %
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all"
                  style={{
                    width: `${
                      ((activeIndex + 1) / cards.length) * 100
                    }%`,
                  }}
                />
              </div>
            </div>

            {/* Card */}
            <button
              type="button"
              onClick={() => setFlipped((previous) => !previous)}
              className="flex min-h-[280px] w-full flex-col items-center justify-center rounded-2xl border border-cyan-400/30 bg-[var(--card-secondary)] p-7 text-center transition hover:border-cyan-400/60 md:min-h-[330px]"
            >
              <span className="mb-5 rounded-full bg-cyan-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-500">
                {flipped ? "Answer" : "Question"}
              </span>

              <p className="max-w-3xl text-xl font-semibold leading-relaxed md:text-2xl">
                {flipped ? activeCard.answer : activeCard.question}
              </p>

              <p className="mt-8 text-sm text-[var(--muted)]">
                Click the card to {flipped ? "see question" : "reveal answer"}
              </p>
            </button>

            {/* Card status */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => updateCardStatus("known")}
                className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${
                  activeCard.status === "known"
                    ? "bg-green-500 text-white"
                    : "border border-green-500/30 bg-green-500/10 text-green-500 hover:bg-green-500/20"
                }`}
              >
                <Check size={17} />
                I Know This
              </button>

              <button
                type="button"
                onClick={() => updateCardStatus("review")}
                className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${
                  activeCard.status === "review"
                    ? "bg-amber-500 text-white"
                    : "border border-amber-500/30 bg-amber-500/10 text-amber-500 hover:bg-amber-500/20"
                }`}
              >
                <RotateCcw size={17} />
                Need Revision
              </button>
            </div>

            {/* Navigation */}
            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                onClick={previousCard}
                disabled={activeIndex === 0}
                className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--muted)] transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft size={18} />
                Previous
              </button>

              <span className="text-sm text-[var(--muted)]">
                {activeIndex + 1} / {cards.length}
              </span>

              <button
                type="button"
                onClick={nextCard}
                disabled={activeIndex === cards.length - 1}
                className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--muted)] transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-30"
              >
                Next
                <ChevronRight size={18} />
              </button>
            </div>

            {/* Save and Clear */}
            <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--border)] pt-5">
              <button
                type="button"
                onClick={saveFlashcardSet}
                className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                <Bookmark size={17} />
                Save Flashcard Set
              </button>

              <button
                type="button"
                onClick={clearGeneratedCards}
                className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-5 py-3 text-sm text-[var(--muted)] transition hover:opacity-80"
              >
                <X size={17} />
                Clear
              </button>
            </div>
          </section>
        )}

        {/* Saved Flashcard Sets */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 md:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">
                Saved Flashcard Sets
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Manage, edit and review your saved flashcards.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-cyan-400/10 px-3 py-2 text-sm text-cyan-500">
              <Bookmark size={16} />
              {sets.length} Sets
            </div>
          </div>

          {/* Search */}
          <div className="relative mb-5">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search saved flashcard sets..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] py-3 pl-10 pr-4 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-cyan-400"
            />
          </div>

          {/* Empty state */}
          {filteredSets.length === 0 && (
            <div className="rounded-xl border border-dashed border-[var(--border)] py-12 text-center">
              <Layers
                size={35}
                className="mx-auto mb-3 text-[var(--muted)]"
              />

              <h3 className="font-semibold text-[var(--foreground)]">
                {sets.length === 0
                  ? "No saved flashcards yet"
                  : "No matching flashcard sets"}
              </h3>

              <p className="mt-2 text-sm text-[var(--muted)]">
                {sets.length === 0
                  ? "Generate and save your first flashcard set."
                  : "Try searching with another subject or topic."}
              </p>
            </div>
          )}

          {/* Saved sets */}
          <div className="grid gap-4 md:grid-cols-2">
            {filteredSets.map((set) => (
              <div
                key={set.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--input)] p-4 transition hover:border-cyan-400/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-[var(--foreground)]">
                      {set.title}
                    </h3>

                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {set.subject}
                    </p>

                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Topic: {set.topic}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {/* Edit */}
                    <button
                      type="button"
                      onClick={() => startEditingSet(set)}
                      className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-cyan-500/10 hover:text-cyan-500"
                      title="Edit set"
                      aria-label={`Edit ${set.title}`}
                    >
                      <Pencil size={16} />
                    </button>

                    {/* Delete */}
                    <button
                      type="button"
                      onClick={() => deleteFlashcardSet(set.id)}
                      className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-red-500/10 hover:text-red-500"
                      title="Delete set"
                      aria-label={`Delete ${set.title}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs text-cyan-500">
                    {set.cards.length} Cards
                  </span>

                  <span className="rounded-full bg-purple-400/10 px-3 py-1 text-xs text-purple-500">
                    {set.difficulty}
                  </span>
                </div>

                <p className="mt-3 text-xs text-[var(--muted)]">
                  Created:{" "}
                  {new Date(set.createdAt).toLocaleDateString()}
                </p>

                <button
                  type="button"
                  onClick={() => openFlashcardSet(set)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-2.5 text-sm font-medium text-cyan-500 transition hover:bg-cyan-400/20"
                >
                  <Layers size={16} />
                  Review Flashcards
                </button>
              </div>
            ))}
          </div>
        </section>

                {/* Edit Flashcard Set Panel */}
        {editingSetId && (
          <section
            id="flashcard-edit-panel"
            className="mt-7 scroll-mt-8 rounded-2xl border border-cyan-400/30 bg-[var(--card)] p-5 md:p-6"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Pencil size={20} className="text-cyan-500" />

                  <h2 className="text-xl font-semibold">
                    Edit Flashcard Set
                  </h2>
                </div>

                <p className="mt-1 text-sm text-[var(--muted)]">
                  Update the set details and individual flashcards.
                </p>
              </div>

              <button
                type="button"
                onClick={cancelEditingSet}
                className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-[var(--input)] hover:text-[var(--foreground)]"
                aria-label="Close editor"
              >
                <X size={20} />
              </button>
            </div>

            {/* Set details */}
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-title"
                  className="mb-2 block text-sm font-medium text-[var(--foreground)]"
                >
                  Set Title
                </label>

                <input
                  id="edit-title"
                  type="text"
                  value={editTitle}
                  onChange={(event) =>
                    setEditTitle(event.target.value)
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-subject"
                  className="mb-2 block text-sm font-medium text-[var(--foreground)]"
                >
                  Subject
                </label>

                <input
                  id="edit-subject"
                  type="text"
                  value={editSubject}
                  onChange={(event) =>
                    setEditSubject(event.target.value)
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-topic"
                  className="mb-2 block text-sm font-medium text-[var(--foreground)]"
                >
                  Topic
                </label>

                <input
                  id="edit-topic"
                  type="text"
                  value={editTopic}
                  onChange={(event) =>
                    setEditTopic(event.target.value)
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-difficulty"
                  className="mb-2 block text-sm font-medium text-[var(--foreground)]"
                >
                  Difficulty
                </label>

                <select
                  id="edit-difficulty"
                  value={editDifficulty}
                  onChange={(event) =>
                    setEditDifficulty(
                      event.target.value as Difficulty
                    )
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>

            {/* Individual cards */}
            <div className="mt-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">
                    Flashcards ({editCards.length})
                  </h3>

                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Edit questions and answers or add and remove cards.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addEditedCard}
                  className="flex items-center gap-2 rounded-lg bg-cyan-500/10 px-4 py-2 text-sm font-medium text-cyan-500 transition hover:bg-cyan-500/20"
                >
                  <Plus size={16} />
                  Add Card
                </button>
              </div>

              <div className="space-y-4">
                {editCards.map((card, index) => (
                  <div
                    key={card.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--input)] p-4"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-sm font-semibold text-cyan-500">
                        Card {index + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeEditedCard(card.id)}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-red-500 transition hover:bg-red-500/10"
                        aria-label={`Remove card ${index + 1}`}
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label
                          htmlFor={`edit-question-${card.id}`}
                          className="mb-2 block text-sm text-[var(--foreground)]"
                        >
                          Question
                        </label>

                        <textarea
                          id={`edit-question-${card.id}`}
                          value={card.question}
                          onChange={(event) =>
                            updateEditedCard(
                              card.id,
                              "question",
                              event.target.value
                            )
                          }
                          rows={2}
                          placeholder="Enter question..."
                          className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-cyan-400"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-answer-${card.id}`}
                          className="mb-2 block text-sm text-[var(--foreground)]"
                        >
                          Answer
                        </label>

                        <textarea
                          id={`edit-answer-${card.id}`}
                          value={card.answer}
                          onChange={(event) =>
                            updateEditedCard(
                              card.id,
                              "answer",
                              event.target.value
                            )
                          }
                          rows={3}
                          placeholder="Enter answer..."
                          className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-cyan-400"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Save and Cancel */}
            <div className="mt-7 flex flex-wrap gap-3 border-t border-[var(--border)] pt-5">
              <button
                type="button"
                onClick={saveEditedSet}
                className="flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                <Check size={17} />
                Save Changes
              </button>

              <button
                type="button"
                onClick={cancelEditingSet}
                className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-6 py-3 text-sm text-[var(--muted)] transition hover:opacity-80"
              >
                <X size={17} />
                Cancel
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}