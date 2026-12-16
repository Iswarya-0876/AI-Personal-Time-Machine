"use client";

import {
  ChangeEvent,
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
  FileText,
  FileUp,
  Lightbulb,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

type Doc = {
  id: string;
  name: string;
  size: number;
  pages: number;
  text: string;
  createdAt: string;
  messages: Message[];
};

type Profile = {
  userId?: string;
};

const MODEL = "qwen2.5:3b";
const OLLAMA_URL = "http://localhost:11434/api/chat";
const MAX_CONTEXT = 18000;
const MAX_SAVED_TEXT = 180000;

function id() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}

function sizeLabel(bytes: number) {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function DocumentsPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [userId, setUserId] = useState("local-user");
  const [docs, setDocs] = useState<Doc[]>([]);
  const [docsLoaded, setDocsLoaded] = useState(false);
  const [activeId, setActiveId] = useState("");
  const [question, setQuestion] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"chat" | "tools">("chat");
  const [uploading, setUploading] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const key = `chronosphere-documents-${userId}`;

  const active = useMemo(
    () => docs.find((d) => d.id === activeId) ?? null,
    [docs, activeId]
  );

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();

    return term
      ? docs.filter((d) => d.name.toLowerCase().includes(term))
      : docs;
  }, [docs, search]);

  const cardClass =
    "rounded-2xl border border-[var(--border)] bg-[var(--card)]";

  const secondaryClass =
    "rounded-xl border border-[var(--border)] bg-[var(--card-secondary)]";

  const mutedText = "text-[var(--muted)]";

  // Load learner profile and saved documents.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (
        localStorage.getItem("chronosphere-onboarding-complete") !== "true"
      ) {
        router.replace("/onboarding");
        return;
      }

      let uid = "local-user";

      try {
        const profile = JSON.parse(
          localStorage.getItem("chronosphere-profile") || "{}"
        ) as Profile;

        uid = profile.userId || "local-user";
      } catch {
        uid = "local-user";
      }

      let savedDocs: Doc[] = [];

      try {
        const parsed = JSON.parse(
          localStorage.getItem(`chronosphere-documents-${uid}`) || "[]"
        );

        savedDocs = Array.isArray(parsed) ? (parsed as Doc[]) : [];
      } catch {
        savedDocs = [];
      }

      setUserId(uid);
      setDocs(savedDocs);
      setActiveId(savedDocs[0]?.id || "");
      setDocsLoaded(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [router]);

  // Save documents in LocalStorage.
  useEffect(() => {
    if (!docsLoaded) return;

    localStorage.setItem(key, JSON.stringify(docs));
  }, [docs, docsLoaded, key]);

  // Extract text from PDF.
  async function extractPdf(file: File) {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");

    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

    const pdf = await pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      useSystemFonts: true,
    }).promise;

    const pages: string[] = [];

    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();

      const text = content.items
        .map((item: unknown) =>
          typeof item === "object" &&
          item !== null &&
          "str" in item
            ? String((item as { str: unknown }).str)
            : ""
        )
        .join(" ");

      pages.push(`Page ${n}\n${text}`);
    }

    return {
      text: pages.join("\n\n").slice(0, MAX_SAVED_TEXT),
      pages: pdf.numPages,
    };
  }

  // Handle PDF upload.
  async function onFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    setError("");
    setNotice("");

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Please select a PDF file.");
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError("Please choose a PDF smaller than 15 MB.");
      return;
    }

    setUploading(true);

    try {
      const result = await extractPdf(file);

      if (!result.text.trim()) {
        setError(
          "No selectable text was found. This may be a scanned PDF; OCR is not included yet."
        );
        return;
      }

      const item: Doc = {
        id: id(),
        name: file.name,
        size: file.size,
        pages: result.pages,
        text: result.text,
        createdAt: new Date().toISOString(),
        messages: [],
      };

      setDocs((old) => [item, ...old]);
      setActiveId(item.id);
      setTab("chat");

      setNotice(`Uploaded ${file.name} successfully.`);
    } catch (e) {
      setError(
        `Could not read the PDF: ${
          e instanceof Error ? e.message : "Unknown error"
        }`
      );
    } finally {
      setUploading(false);
    }
  }

  // Send document content to Ollama.
  async function askModel(prompt: string, text: string) {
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
            content:
              "You are a careful document-grounded study assistant. Answer only from the supplied document excerpt. If it does not contain the answer, say so. Never invent quotations, page numbers, facts or conclusions.",
          },
          {
            role: "user",
            content: `${prompt}\n\nDOCUMENT EXCERPT:\n${text.slice(
              0,
              MAX_CONTEXT
            )}`,
          },
        ],
        options: {
          temperature: 0.2,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama returned HTTP ${response.status}.`);
    }

    const data = await response.json();
    const answer = String(data?.message?.content || "").trim();

    if (!answer) {
      throw new Error("The AI returned an empty response.");
    }

    return answer;
  }

  // Generate summaries, key points, notes, or answers.
  async function processDocument(
    kind: "summary" | "keypoints" | "notes" | "question",
    customQuestion = ""
  ) {
    if (!active) return;

    setWorking(true);
    setError("");
    setNotice("");

    const prompts = {
      summary:
        "Summarize this document. Give a short overview, then explain the main sections and important details. Do not add unsupported facts.",

      keypoints:
        "Extract the important key points as concise bullet points. Preserve terminology and figures from the document. Do not invent details.",

      notes:
        "Create structured study notes with headings, definitions, important concepts and a short revision recap. Use only information supported by the document.",

      question: `Answer this question using the document: ${customQuestion}. If the document does not answer it, say so clearly.`,
    };

    const userMessage: Message | null =
      kind === "question"
        ? {
            id: id(),
            role: "user",
            content: customQuestion,
            createdAt: new Date().toISOString(),
          }
        : null;

    try {
      const answer = await askModel(prompts[kind], active.text);

      const assistant: Message = {
        id: id(),
        role: "assistant",
        content: answer,
        createdAt: new Date().toISOString(),
      };

      setDocs((old) =>
        old.map((d) =>
          d.id === active.id
            ? {
                ...d,
                messages: [
                  ...d.messages,
                  ...(userMessage ? [userMessage] : []),
                  assistant,
                ],
              }
            : d
        )
      );

      setQuestion("");

      setNotice(
        kind === "question"
          ? "Answer generated."
          : "Document content generated."
      );
    } catch (e) {
      const message =
        e instanceof Error
          ? e.message
          : "Unable to process document.";

      setError(
        message.includes("fetch") ||
          message.includes("NetworkError")
          ? "Could not connect to Ollama. Check that Ollama is running and browser access is allowed through OLLAMA_ORIGINS (CORS)."
          : message
      );
    } finally {
      setWorking(false);
    }
  }

  function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (question.trim() && !working) {
      void processDocument("question", question.trim());
    }
  }

  // Delete one document.
  function removeDoc(docId: string) {
    const remaining = docs.filter((d) => d.id !== docId);

    setDocs(remaining);

    if (activeId === docId) {
      setActiveId(remaining[0]?.id || "");
    }

    setNotice("Document removed from this browser.");
  }

  // Export document conversation.
  function exportChat() {
    if (!active) return;

    const content = active.messages
      .map(
        (m) =>
          `${m.role.toUpperCase()}\n${m.content}`
      )
      .join("\n\n---\n\n");

    const url = URL.createObjectURL(
      new Blob(
        [content || "No conversation yet."],
        { type: "text/plain;charset=utf-8" }
      )
    );

    const link = window.document.createElement("a");

    link.href = url;
    link.download = `${active.name.replace(/\.pdf$/i, "")}-chat.txt`;
    link.click();

    URL.revokeObjectURL(url);
  }

  // Clear conversation for active document.
  function clearChat() {
    if (!active) return;

    setDocs((old) =>
      old.map((d) =>
        d.id === active.id
          ? { ...d, messages: [] }
          : d
      )
    );

    setNotice("Document conversation cleared.");
  }

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors">
      <div className="mx-auto max-w-7xl px-5 py-8 md:px-8">

                <button
          onClick={() => router.push("/dashboard")}
          className="mb-7 inline-flex items-center gap-2 text-sm text-[var(--muted)] transition hover:text-cyan-500"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-500">
              <BookOpen size={15} />
              Understand your documents
            </div>

            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              AI Document Intelligence
            </h1>

            <p className={`mt-2 max-w-2xl text-sm ${mutedText}`}>
              Upload PDFs, create study material and ask questions grounded in the extracted content.
            </p>
          </div>

          <button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Upload size={16} />
            )}
            {uploading ? "Reading PDF..." : "Upload PDF"}
          </button>

          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={onFileChange}
          />
        </div>

        {(error || notice) && (
          <div
            className={`mb-5 flex items-start justify-between gap-3 rounded-xl border p-3 text-sm ${
              error
                ? "border-red-500/30 bg-red-500/10 text-red-500"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
            }`}
          >
            <p>{error || notice}</p>

            <button
              onClick={() => {
                setError("");
                setNotice("");
              }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Documents sidebar */}
          <aside className={`${cardClass} p-5`}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Your documents</h2>
                <p className={`mt-1 text-xs ${mutedText}`}>
                  {docs.length} saved on this device
                </p>
              </div>

              <button
                onClick={() => inputRef.current?.click()}
                className="rounded-lg border border-[var(--border)] p-2 text-cyan-500 transition hover:border-cyan-400"
              >
                <Plus size={16} />
              </button>
            </div>

            <div className="relative mb-4">
              <Search
                size={15}
                className={`absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`}
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search documents..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--input)] py-2.5 pl-9 pr-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-cyan-400"
              />
            </div>

            {filtered.length ? (
              <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
                {filtered.map((d) => (
                  <div
                    key={d.id}
                    className={`rounded-xl border p-3 transition ${
                      activeId === d.id
                        ? "border-cyan-400/50 bg-cyan-500/5"
                        : "border-[var(--border)] bg-[var(--card-secondary)]"
                    }`}
                  >
                    <button
                      onClick={() => setActiveId(d.id)}
                      className="flex w-full items-start gap-3 text-left"
                    >
                      <FileText
                        size={19}
                        className="mt-0.5 shrink-0 text-cyan-500"
                      />

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {d.name}
                        </span>

                        <span className={`mt-1 block text-[11px] ${mutedText}`}>
                          {d.pages} pages · {sizeLabel(d.size)}
                        </span>

                        <span className={`mt-1 block text-[11px] ${mutedText}`}>
                          {d.messages.length} chat messages
                        </span>
                      </span>
                    </button>

                    <div className="mt-2 flex justify-end">
                      <button
                        onClick={() => removeDoc(d.id)}
                        className="rounded-md p-1 text-[var(--muted)] transition hover:bg-red-500/10 hover:text-red-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--border)] px-4 py-10 text-center">
                <FileUp
                  size={25}
                  className="mx-auto mb-2 text-[var(--muted)]"
                />

                <p className={`text-sm ${mutedText}`}>
                  {search
                    ? "No matching documents."
                    : "No documents uploaded yet."}
                </p>

                <p className={`mt-1 text-xs ${mutedText}`}>
                  Upload a PDF to get started.
                </p>
              </div>
            )}

            {docs.length > 0 && (
              <button
                onClick={() => {
                  setDocs([]);
                  setActiveId("");
                  setNotice("All documents removed.");
                }}
                className="mt-4 w-full rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-500 transition hover:bg-red-500/10"
              >
                Clear all documents
              </button>
            )}
          </aside>

          {/* Main document area */}
          <section className={`min-w-0 ${cardClass} p-5 md:p-6`}>
            {active ? (
              <>
                <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-start">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-500">
                      <FileText size={21} />
                    </div>

                    <div className="min-w-0">
                      <h2 className="truncate font-semibold">
                        {active.name}
                      </h2>

                      <p className={`mt-1 text-xs ${mutedText}`}>
                        {active.pages} pages · {sizeLabel(active.size)} ·{" "}
                        {active.text.length.toLocaleString()} extracted characters
                      </p>

                      <p className={`mt-2 text-xs ${mutedText}`}>
                        {active.text.replace(/\s+/g, " ").slice(0, 180)}...
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={exportChat}
                    className="shrink-0 rounded-lg border border-[var(--border)] px-3 py-2 text-xs text-[var(--foreground)] transition hover:border-cyan-400"
                  >
                    Export chat
                  </button>
                </div>

                {/* Tabs */}
                <div className="mb-5 flex gap-2 border-b border-[var(--border)]">
                  <button
                    onClick={() => setTab("chat")}
                    className={`border-b-2 px-3 py-2 text-sm ${
                      tab === "chat"
                        ? "border-cyan-400 text-cyan-500"
                        : "border-transparent text-[var(--muted)]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <MessageCircle size={15} />
                      Document chat
                    </span>
                  </button>

                  <button
                    onClick={() => setTab("tools")}
                    className={`border-b-2 px-3 py-2 text-sm ${
                      tab === "tools"
                        ? "border-cyan-400 text-cyan-500"
                        : "border-transparent text-[var(--muted)]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Sparkles size={15} />
                      AI tools
                    </span>
                  </button>
                </div>

                {/* AI tools */}
                {tab === "tools" ? (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <button
                      disabled={working}
                      onClick={() => void processDocument("summary")}
                      className={`p-4 text-left transition hover:border-cyan-400 disabled:opacity-50 ${secondaryClass}`}
                    >
                      <FileText
                        size={20}
                        className="mb-3 text-cyan-500"
                      />

                      <p className="text-sm font-semibold">
                        Summarize PDF
                      </p>

                      <p className={`mt-1 text-xs leading-5 ${mutedText}`}>
                        Create an overview and explain the main sections.
                      </p>
                    </button>

                    <button
                      disabled={working}
                      onClick={() => void processDocument("keypoints")}
                      className={`p-4 text-left transition hover:border-cyan-400 disabled:opacity-50 ${secondaryClass}`}
                    >
                      <Lightbulb
                        size={20}
                        className="mb-3 text-amber-500"
                      />

                      <p className="text-sm font-semibold">
                        Extract key points
                      </p>

                      <p className={`mt-1 text-xs leading-5 ${mutedText}`}>
                        Find important concepts, terms and details.
                      </p>
                    </button>

                    <button
                      disabled={working}
                      onClick={() => void processDocument("notes")}
                      className={`p-4 text-left transition hover:border-cyan-400 disabled:opacity-50 ${secondaryClass}`}
                    >
                      <BookOpen
                        size={20}
                        className="mb-3 text-emerald-500"
                      />

                      <p className="text-sm font-semibold">
                        Create study notes
                      </p>

                      <p className={`mt-1 text-xs leading-5 ${mutedText}`}>
                        Turn the PDF into organized revision notes.
                      </p>
                    </button>
                  </div>
                ) : (
                  /* Document chat */
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold">
                          Ask questions about this PDF
                        </h3>

                        <p className={`mt-1 text-xs ${mutedText}`}>
                          Answers are based on the extracted text excerpt sent to the model.
                        </p>
                      </div>

                      {active.messages.length > 0 && (
                        <button
                          onClick={clearChat}
                          className="text-xs text-[var(--muted)] transition hover:text-red-500"
                        >
                          Clear chat
                        </button>
                      )}
                    </div>

                    <div className={`max-h-[520px] min-h-[250px] space-y-4 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--card-secondary)] p-4`}>
                      {active.messages.length ? (
                        active.messages.map((m) => (
                          <div
                            key={m.id}
                            className={`flex ${
                              m.role === "user"
                                ? "justify-end"
                                : "justify-start"
                            }`}
                          >
                            <div
                              className={`max-w-[90%] rounded-xl px-4 py-3 ${
                                m.role === "user"
                                  ? "bg-cyan-500/15 text-cyan-700 dark:text-cyan-100"
                                  : "border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)]"
                              }`}
                            >
                              <p className="whitespace-pre-wrap text-sm leading-6">
                                {m.content}
                              </p>

                              <p className={`mt-2 text-[10px] ${mutedText}`}>
                                {new Date(m.createdAt).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="flex min-h-[220px] flex-col items-center justify-center text-center">
                          <MessageCircle
                            size={27}
                            className="mb-3 text-[var(--muted)]"
                          />

                          <p className="text-sm font-medium">
                            Start a document conversation
                          </p>

                          <p className={`mt-1 max-w-sm text-xs leading-5 ${mutedText}`}>
                            Try: &quot;Explain the main idea&quot;, &quot;List important definitions&quot;, or &quot;What are the conclusions?&quot;
                          </p>
                        </div>
                      )}

                      {working && (
                        <div className="flex items-center gap-2 text-xs text-cyan-500">
                          <Loader2 size={15} className="animate-spin" />
                          Reading document and preparing an answer...
                        </div>
                      )}
                    </div>

                    <form
                      onSubmit={submitQuestion}
                      className="flex flex-col gap-2 sm:flex-row"
                    >
                      <input
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder="Ask a question about this document..."
                        className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 py-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-cyan-400"
                      />

                      <button
                        type="submit"
                        disabled={working || !question.trim()}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Send size={16} />
                        Ask AI
                      </button>
                    </form>
                  </div>
                )}
              </>
            ) : (
              <div className="flex min-h-[570px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--card-secondary)] px-6 py-12 text-center">
                <div className="mb-4 rounded-2xl bg-cyan-500/10 p-4 text-cyan-500">
                  <FileUp size={30} />
                </div>

                <h3 className="font-semibold">
                  Upload a PDF to begin
                </h3>

                <p className={`mt-2 max-w-sm text-sm leading-6 ${mutedText}`}>
                  Process a text-based PDF, generate summaries and notes, and ask questions about its contents.
                </p>

                <button
                  onClick={() => inputRef.current?.click()}
                  disabled={uploading}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
                >
                  <Upload size={16} />
                  Choose PDF
                </button>
              </div>
            )}
          </section>
        </div>

        <div className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <p className="text-xs leading-5 text-amber-600 dark:text-amber-200/80">
            Prototype limitations: PDF text extraction runs in your browser.
            Scanned/image-only PDFs require OCR, which is not included.
            The AI receives only the first {MAX_CONTEXT.toLocaleString()}{" "}
            characters of extracted text, so answers may miss information
            later in long documents. Extracted text and chat history are
            stored in this browser and do not sync across devices.
          </p>
        </div>

        <p className={`mt-4 text-center text-xs ${mutedText}`}>
          Powered by local Ollama model: {MODEL}
        </p>
      </div>
    </main>
  );
}