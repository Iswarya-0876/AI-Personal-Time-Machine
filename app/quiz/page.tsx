"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  History,
  Loader2,
  RefreshCw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";

type Profile = {
  name?: string;
  userId?: string;
  status?: string;
  category?: string;
  course?: string;
  stream?: string;
  subjects?: string[];
  higherEducationSubjects?: string[];
  currentSubjects?: string[];
  learningSubjects?: string[];
  goals?: string[];
  learningStyle?: string;
};

type Question = {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

type QuizAttempt = {
  id: string;
  subject: string;
  difficulty: string;
  questionCount: number;
  score: number;
  total: number;
  completedAt: string;
};

const MODEL = "qwen2.5:3b";
const OLLAMA_URL = "http://localhost:11434/api/chat";

const FALLBACK_SUBJECTS = [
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

function getSubjects(profile: Profile | null): string[] {
  if (!profile) return FALLBACK_SUBJECTS;

  const values = [
    ...(Array.isArray(profile.subjects) ? profile.subjects : []),
    ...(Array.isArray(profile.higherEducationSubjects)
      ? profile.higherEducationSubjects
      : []),
    ...(Array.isArray(profile.currentSubjects)
      ? profile.currentSubjects
      : []),
    ...(Array.isArray(profile.learningSubjects)
      ? profile.learningSubjects
      : []),
  ];

  const unique = [
    ...new Set(
      values.map((item) => String(item).trim()).filter(Boolean)
    ),
  ];

  return unique.length ? unique : FALLBACK_SUBJECTS;
}

function parseQuestions(
  raw: string,
  expectedCount: number
): Question[] {
  const cleaned = raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error(
      "The AI response did not contain valid JSON. Please generate the quiz again."
    );
  }

  const parsed = JSON.parse(cleaned.slice(start, end + 1));

  if (!Array.isArray(parsed.questions)) {
    throw new Error(
      "The AI response did not include a questions list. Please try again."
    );
  }

  const questions: Question[] = parsed.questions
    .map((item: Record<string, unknown>) => {
      const options = Array.isArray(item.options)
        ? item.options.map(String)
        : [];

      return {
        question: String(item.question ?? "").trim(),
        options,
        answerIndex: Number(item.answerIndex),
        explanation: String(item.explanation ?? "").trim(),
      };
    })
    .filter(
      (item: Question) =>
        item.question.length > 0 &&
        item.options.length === 4 &&
        Number.isInteger(item.answerIndex) &&
        item.answerIndex >= 0 &&
        item.answerIndex < 4
    )
    .slice(0, expectedCount);

  if (questions.length < expectedCount) {
    throw new Error(
      `The AI returned ${questions.length} valid questions instead of ${expectedCount}. Please generate again.`
    );
  }

  return questions;
}

export default function QuizPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [subjects, setSubjects] = useState<string[]>(FALLBACK_SUBJECTS);
  const [subject, setSubject] = useState("Machine Learning");
  const [difficulty, setDifficulty] = useState("Medium");
  const [questionCount, setQuestionCount] = useState(5);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [currentQuestion, setCurrentQuestion] = useState(0);

  const [quizStarted, setQuizStarted] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [history, setHistory] = useState<QuizAttempt[]>([]);
  const [userId, setUserId] = useState("local-user");

  // Load learner profile and quiz history.
  useEffect(() => {
    const rawProfile = localStorage.getItem("chronosphere-profile");

    const onboardingComplete = localStorage.getItem(
      "chronosphere-onboarding-complete"
    );

    if (!rawProfile || onboardingComplete !== "true") {
      router.replace("/onboarding");
      return;
    }

    let timeoutId: number | undefined;

    try {
      const savedProfile = JSON.parse(rawProfile) as Profile;
      const foundSubjects = getSubjects(savedProfile);
      const id = savedProfile.userId || "local-user";

      const savedHistory = localStorage.getItem(
        `chronosphere-quiz-history-${id}`
      );

      let parsedHistory: QuizAttempt[] = [];

      if (savedHistory) {
        const parsed = JSON.parse(savedHistory);

        if (Array.isArray(parsed)) {
          parsedHistory = parsed;
        }
      }

      timeoutId = window.setTimeout(() => {
        setProfile(savedProfile);
        setSubjects(foundSubjects);
        setSubject(foundSubjects[0] ?? "Machine Learning");
        setUserId(id);
        setHistory(parsedHistory);
      }, 0);
    } catch {
      timeoutId = window.setTimeout(() => {
        setError(
          "Your saved learner profile could not be read. Please check your profile."
        );
      }, 0);
    }

    return () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [router]);

  // Save quiz history in LocalStorage.
  useEffect(() => {
    localStorage.setItem(
      `chronosphere-quiz-history-${userId}`,
      JSON.stringify(history)
    );
  }, [history, userId]);

  const score = useMemo(
    () =>
      questions.reduce(
        (total, question, index) =>
          total +
          (answers[index] === question.answerIndex ? 1 : 0),
        0
      ),
    [answers, questions]
  );

  const answeredCount = Object.keys(answers).length;
  const activeQuestion = questions[currentQuestion];

  // Generate AI quiz.
  async function generateQuiz(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setQuestions([]);
    setAnswers({});
    setCurrentQuestion(0);
    setQuizStarted(false);
    setQuizFinished(false);

    const learnerContext = profile
      ? `Learner category/status: ${
          profile.status || profile.category || "Not specified"
        }.
Course or stream: ${
          profile.course || profile.stream || "Not specified"
        }.
Learning goals: ${
          (profile.goals || []).join(", ") || "Not specified"
        }.
Learning preference: ${
          profile.learningStyle || "Not specified"
        }.`
      : "No additional learner profile information is available.";

    const prompt = `Create exactly ${questionCount} multiple-choice quiz questions.
Subject: ${subject}
Difficulty: ${difficulty}
${learnerContext}

Requirements:
- Questions must be accurate, unambiguous, and appropriate for the requested difficulty.
- Each question must have exactly four answer options.
- There must be exactly one correct answer.
- answerIndex must be a zero-based integer from 0 to 3.
- Provide a concise explanation of why the correct option is right.
- Do not repeat questions.
- Do not include markdown, code fences, an introduction, or text outside the JSON.
- Return only valid JSON in this exact structure:
{
  "questions": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answerIndex": 0,
      "explanation": "Short explanation"
    }
  ]
}`;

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
                "You are a careful academic quiz creator. Follow the requested JSON schema exactly. Verify that each answerIndex points to the correct option. Never invent facts.",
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
          `Ollama returned an error (${response.status}). Check that Ollama is running.`
        );
      }

      const data = await response.json();
      const responseText = data?.message?.content;

      if (
        typeof responseText !== "string" ||
        !responseText.trim()
      ) {
        throw new Error(
          "Ollama returned an empty response. Please try again."
        );
      }

      setQuestions(parseQuestions(responseText, questionCount));
      setQuizStarted(true);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while generating the quiz.";

      setError(
        message.includes("Failed to fetch")
          ? "Could not connect to Ollama. Make sure Ollama is running at http://localhost:11434 and browser access (CORS / OLLAMA_ORIGINS) allows this app."
          : message
      );
    } finally {
      setLoading(false);
    }
  }

  function chooseAnswer(optionIndex: number) {
    if (!quizFinished) {
      setAnswers((previous) => ({
        ...previous,
        [currentQuestion]: optionIndex,
      }));
    }
  }

  function finishQuiz() {
    const attempt: QuizAttempt = {
      id: `${Date.now()}`,
      subject,
      difficulty,
      questionCount: questions.length,
      score,
      total: questions.length,
      completedAt: new Date().toISOString(),
    };

    setHistory((previous) =>
      [attempt, ...previous].slice(0, 20)
    );

    setQuizFinished(true);
  }

  function resetQuiz() {
    setQuestions([]);
    setAnswers({});
    setCurrentQuestion(0);
    setQuizStarted(false);
    setQuizFinished(false);
    setError("");
  }

  const progress = questions.length
    ? ((currentQuestion + 1) / questions.length) * 100
    : 0;

  const cardClass =
    "rounded-3xl border border-[var(--border)] bg-[var(--card)]";

  const secondaryCardClass =
    "rounded-3xl border border-[var(--border)] bg-[var(--card-secondary)]";

  const mutedText = "text-[var(--muted)]";
  const mainText = "text-[var(--foreground)]";

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => router.push("/dashboard")}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--muted)] transition hover:border-cyan-400/50 hover:text-cyan-500"
          >
            <ArrowLeft size={17} />
            Dashboard
          </button>

          <div className={`flex items-center gap-2 text-sm ${mutedText}`}>
            <Sparkles size={16} className="text-cyan-500" />
            Powered by Ollama · {MODEL}
          </div>
        </header>

        <section className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-600 dark:text-cyan-300">
            <Trophy size={14} />
            Practice and improve
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            AI Quiz Generator
          </h1>

          <p className={`mt-2 max-w-2xl text-sm leading-6 sm:text-base ${mutedText}`}>
            Create subject-wise quizzes, test your understanding, and
            review explanations for every answer.
          </p>
        </section>

        {!quizStarted && !quizFinished && (
          <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
            <form
              onSubmit={generateQuiz}
              className={`${cardClass} p-5 sm:p-7`}
            >
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-2xl bg-cyan-400/10 p-3 text-cyan-500">
                  <BookOpen size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-semibold">
                    Configure your quiz
                  </h2>

                  <p className={`text-sm ${mutedText}`}>
                    Choose what you want to practise.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className={`text-sm sm:col-span-2 ${mainText}`}>
                  Subject

                  <select
                    value={subject}
                    onChange={(event) =>
                      setSubject(event.target.value)
                    }
                    className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                  >
                    {subjects.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={`text-sm ${mainText}`}>
                  Difficulty

                  <select
                    value={difficulty}
                    onChange={(event) =>
                      setDifficulty(event.target.value)
                    }
                    className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                  >
                    <option>Easy</option>
                    <option>Medium</option>
                    <option>Hard</option>
                  </select>
                </label>

                <label className={`text-sm ${mainText}`}>
                  Number of questions

                  <select
                    value={questionCount}
                    onChange={(event) =>
                      setQuestionCount(Number(event.target.value))
                    }
                    className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-[var(--foreground)] outline-none focus:border-cyan-400"
                  >
                    <option value={5}>5 Questions</option>
                    <option value={10}>10 Questions</option>
                    <option value={15}>15 Questions</option>
                  </select>
                </label>
              </div>

              {error && (
                <div className="mt-5 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-500">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3.5 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Generating questions...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    Generate AI Quiz
                  </>
                )}
              </button>

              <p className={`mt-3 text-center text-xs ${mutedText}`}>
                Questions are generated locally through your Ollama
                model.
              </p>
            </form>

            <aside className="space-y-5">
              <div className={`${cardClass} p-6`}>
                <h3 className="font-semibold">
                  Your quiz settings
                </h3>

                <div className={`mt-5 space-y-4 text-sm ${mainText}`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className={mutedText}>Learner</span>
                    <span className="text-right">
                      {profile?.name || "Student"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className={mutedText}>Subject</span>
                    <span className="text-right">{subject}</span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className={mutedText}>Difficulty</span>
                    <span className="text-right">{difficulty}</span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className={mutedText}>Questions</span>
                    <span className="text-right">{questionCount}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/10 to-blue-500/5 p-6">
                <div className="mb-3 flex items-center gap-2 text-cyan-600 dark:text-cyan-300">
                  <Sparkles size={18} />
                  <h3 className="font-semibold">How it works</h3>
                </div>

                <ol className={`space-y-3 text-sm leading-5 ${mainText}`}>
                  <li>1. Choose a subject and difficulty.</li>
                  <li>2. AI creates multiple-choice questions.</li>
                  <li>3. Answer each question and submit.</li>
                  <li>4. Review your score and explanations.</li>
                </ol>
              </div>
            </aside>
          </div>
        )}

                {quizStarted && !quizFinished && activeQuestion && (
          <section className="mx-auto max-w-4xl">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-cyan-500">
                  {subject} · {difficulty}
                </p>

                <h2 className="mt-1 text-xl font-semibold">
                  Your quiz
                </h2>
              </div>

              <div className={`${secondaryCardClass} px-4 py-2 text-sm ${mutedText}`}>
                {answeredCount}/{questions.length} answered
              </div>
            </div>

            <div className="mb-6 h-2 overflow-hidden rounded-full bg-[var(--border)]">
              <div
                className="h-full rounded-full bg-cyan-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className={`${cardClass} p-5 sm:p-8`}>
              <div className={`mb-6 flex items-center justify-between text-sm ${mutedText}`}>
                <span>
                  Question {currentQuestion + 1} of {questions.length}
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Clock3 size={15} />
                  No time limit
                </span>
              </div>

              <h3 className="text-xl font-semibold leading-8 sm:text-2xl">
                {activeQuestion.question}
              </h3>

              <div className="mt-7 space-y-3">
                {activeQuestion.options.map((option, index) => {
                  const selected =
                    answers[currentQuestion] === index;

                  return (
                    <button
                      key={`${currentQuestion}-${index}`}
                      onClick={() => chooseAnswer(index)}
                      className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
                        selected
                          ? "border-cyan-500 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300"
                          : "border-[var(--border)] bg-[var(--card-secondary)] text-[var(--foreground)] hover:border-cyan-400/50"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${
                          selected
                            ? "bg-cyan-500 text-slate-950"
                            : "bg-[var(--border)] text-[var(--foreground)]"
                        }`}
                      >
                        {String.fromCharCode(65 + index)}
                      </span>

                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={() =>
                    setCurrentQuestion((value) =>
                      Math.max(0, value - 1)
                    )
                  }
                  disabled={currentQuestion === 0}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--foreground)] transition hover:bg-[var(--card-secondary)] disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                {currentQuestion < questions.length - 1 ? (
                  <button
                    onClick={() =>
                      setCurrentQuestion((value) =>
                        Math.min(questions.length - 1, value + 1)
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
                  >
                    Next
                    <ChevronRight size={17} />
                  </button>
                ) : (
                  <button
                    onClick={finishQuiz}
                    disabled={answeredCount !== questions.length}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CheckCircle2 size={17} />
                    Submit quiz
                  </button>
                )}
              </div>

              {answeredCount !== questions.length &&
                currentQuestion === questions.length - 1 && (
                  <p className="mt-3 text-right text-xs text-amber-500">
                    Answer all questions before submitting.
                  </p>
                )}
            </div>
          </section>
        )}

        {quizFinished && (
          <section className="mx-auto max-w-4xl">
            <div className={`${cardClass} p-6 text-center sm:p-10`}>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
                <Trophy size={32} />
              </div>

              <p className="mt-5 text-sm font-medium text-cyan-500">
                Quiz completed
              </p>

              <h2 className="mt-2 text-3xl font-bold">
                Your score: {score}/{questions.length}
              </h2>

              <p className={`mt-2 ${mutedText}`}>
                {Math.round((score / questions.length) * 100)}% ·{" "}
                {subject} · {difficulty}
              </p>

              <div className="mt-8 grid gap-3 text-left">
                {questions.map((question, index) => {
                  const correct =
                    answers[index] === question.answerIndex;

                  return (
                    <div
                      key={index}
                      className={`rounded-2xl border border-[var(--border)] bg-[var(--card-secondary)] p-4`}
                    >
                      <div className="flex items-start gap-3">
                        {correct ? (
                          <CheckCircle2
                            className="mt-0.5 shrink-0 text-emerald-500"
                            size={19}
                          />
                        ) : (
                          <XCircle
                            className="mt-0.5 shrink-0 text-rose-500"
                            size={19}
                          />
                        )}

                        <div className="min-w-0">
                          <p className="font-medium text-[var(--foreground)]">
                            {index + 1}. {question.question}
                          </p>

                          <p className={`mt-2 text-sm ${mutedText}`}>
                            Your answer: {question.options[answers[index]]}
                          </p>

                          {!correct && (
                            <p className="mt-1 text-sm text-emerald-500">
                              Correct answer:{" "}
                              {question.options[question.answerIndex]}
                            </p>
                          )}

                          <p className="mt-2 text-sm leading-6 text-[var(--foreground)]">
                            {question.explanation ||
                              "No explanation was provided."}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <button
                  onClick={resetQuiz}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400"
                >
                  <RefreshCw size={17} />
                  Create another quiz
                </button>

                <button
                  onClick={() => router.push("/analytics")}
                  className="rounded-xl border border-[var(--border)] px-5 py-3 text-sm text-[var(--foreground)] transition hover:bg-[var(--card-secondary)]"
                >
                  View analytics
                </button>
              </div>
            </div>
          </section>
        )}

        <section className={`${secondaryCardClass} mt-10 p-5 sm:p-7`}>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-violet-500/10 p-2.5 text-violet-500">
              <History size={20} />
            </div>

            <div>
              <h2 className="font-semibold">
                Recent quiz history
              </h2>

              <p className={`text-sm ${mutedText}`}>
                Your completed attempts on this browser.
              </p>
            </div>
          </div>

          {history.length === 0 ? (
            <p className={`rounded-2xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-sm ${mutedText}`}>
              No quiz attempts yet. Complete your first quiz to see
              it here.
            </p>
          ) : (
            <div className="space-y-3">
              {history.map((attempt) => (
                <div
                  key={attempt.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4"
                >
                  <div>
                    <p className="font-medium text-[var(--foreground)]">
                      {attempt.subject}
                    </p>

                    <p className={`mt-1 text-xs ${mutedText}`}>
                      {attempt.difficulty} · {attempt.total} questions
                      ·{" "}
                      {new Date(
                        attempt.completedAt
                      ).toLocaleString()}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold text-cyan-500">
                      {attempt.score}/{attempt.total}
                    </p>

                    <p className={`text-xs ${mutedText}`}>
                      {Math.round(
                        (attempt.score / attempt.total) * 100
                      )}
                      %
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}