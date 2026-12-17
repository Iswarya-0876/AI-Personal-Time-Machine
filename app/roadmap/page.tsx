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
  GraduationCap,
  BrainCircuit,
} from "lucide-react";

// ============================================
// TYPES
// ============================================

type Profile = {
  name?: string;
  fullName?: string;
  userId?: string;

  category?: string;
  status?: string;

  course?: string;
  stream?: string;
  level?: string;

  educationLevel?: string;
  studyYear?: string;
  board?: string;
  experience?: string;

  goals?: string[];
  goal?: string[];

  subjects?: string[];
  higherEducationSubjects?: string[];
  currentSubjects?: string[];
  learningSubjects?: string[];

  learningStyle?: string;

  dailyStudyTime?: string;
  dailyHours?: string;

  strengths?: string[] | string;
  weaknesses?: string[] | string;

  targetDate?: string;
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

// ============================================
// AI CONFIGURATION
// ============================================

const MODEL = "qwen2.5:3b";

const OLLAMA_URL = "http://localhost:11434/api/chat";

// ============================================
// EDUCATION CATEGORY OPTIONS
// ============================================

const EDUCATION_OPTIONS = [
  { value: "MPC", label: "Intermediate MPC" },
  { value: "BIPC", label: "Intermediate BiPC" },
  { value: "MEC", label: "Intermediate MEC" },
  { value: "CEC", label: "Intermediate CEC" },

  { value: "AIML", label: "B.Tech AIML" },
  { value: "CSE", label: "B.Tech CSE" },
  { value: "ECE", label: "B.Tech ECE" },
  { value: "EEE", label: "B.Tech EEE" },
  { value: "MECHANICAL", label: "B.Tech Mechanical" },
  { value: "CIVIL", label: "B.Tech Civil" },

  { value: "BCA", label: "BCA" },
  { value: "BSC", label: "B.Sc" },
  { value: "BCOM", label: "B.Com" },
  { value: "BBA", label: "BBA" },

  { value: "MBBS", label: "Medical / MBBS" },

  { value: "MTECH", label: "M.Tech" },
  { value: "MCA", label: "MCA" },
  { value: "MBA", label: "MBA" },
  { value: "MSC", label: "M.Sc" },

  { value: "SCHOOL", label: "School Student" },
  { value: "WORKING", label: "Working Professional" },
  { value: "JOBSEEKER", label: "Job Seeker" },

  { value: "GENERAL", label: "Other" },
];

// ============================================
// SUBJECTS BASED ON EDUCATION CATEGORY
// ============================================

const EDUCATION_SUBJECTS: Record<string, string[]> = {
  // Intermediate MPC
  MPC: [
    "Mathematics",
    "Physics",
    "Chemistry",
  ],

  // Intermediate BiPC
  BIPC: [
    "Biology",
    "Botany",
    "Zoology",
    "Physics",
    "Chemistry",
  ],

  // Intermediate MEC
  MEC: [
    "Mathematics",
    "Economics",
    "Commerce",
    "Business Studies",
  ],

  // Intermediate CEC
  CEC: [
    "Civics",
    "Economics",
    "Commerce",
    "History",
  ],

  // B.Tech AIML
  AIML: [
    "Python",
    "Artificial Intelligence",
    "Machine Learning",
    "Deep Learning",
    "Natural Language Processing",
    "Data Structures and Algorithms",
    "DBMS",
    "Generative AI",
  ],

  // B.Tech CSE
  CSE: [
    "Programming",
    "Python",
    "Java",
    "Data Structures and Algorithms",
    "DBMS",
    "Operating Systems",
    "Computer Networks",
    "Web Development",
    "Software Engineering",
  ],

  // B.Tech ECE
  ECE: [
    "Digital Electronics",
    "Analog Electronics",
    "Signals and Systems",
    "Communication Systems",
    "Microprocessors",
    "Embedded Systems",
    "Electronic Devices",
  ],

  // B.Tech EEE
  EEE: [
    "Electrical Machines",
    "Power Systems",
    "Control Systems",
    "Electrical Circuits",
    "Power Electronics",
  ],

  // B.Tech Mechanical
  MECHANICAL: [
    "Engineering Mechanics",
    "Thermodynamics",
    "Fluid Mechanics",
    "Manufacturing Technology",
    "Machine Design",
  ],

  // B.Tech Civil
  CIVIL: [
    "Structural Engineering",
    "Surveying",
    "Geotechnical Engineering",
    "Fluid Mechanics",
    "Construction Management",
  ],

  // BCA
  BCA: [
    "Programming",
    "Python",
    "Java",
    "Data Structures",
    "DBMS",
    "Web Development",
  ],

  // B.Sc
  BSC: [
    "Mathematics",
    "Physics",
    "Chemistry",
    "Computer Science",
    "Statistics",
  ],

  // B.Com
  BCOM: [
    "Financial Accounting",
    "Business Economics",
    "Corporate Accounting",
    "Business Law",
    "Taxation",
  ],

  // BBA
  BBA: [
    "Management",
    "Marketing",
    "Business Economics",
    "Finance",
    "Human Resources",
  ],

  // Medical
  MBBS: [
    "Anatomy",
    "Physiology",
    "Biochemistry",
    "Pathology",
    "Pharmacology",
  ],

  // M.Tech
  MTECH: [
    "Advanced Engineering",
    "Research Methodology",
    "Specialization Subjects",
    "Project Work",
  ],

  // MCA
  MCA: [
    "Programming",
    "Advanced Data Structures",
    "DBMS",
    "Operating Systems",
    "Software Engineering",
  ],

  // MBA
  MBA: [
    "Marketing Management",
    "Financial Management",
    "Human Resource Management",
    "Business Analytics",
    "Operations Management",
  ],

  // M.Sc
  MSC: [
    "Advanced Mathematics",
    "Research Methodology",
    "Statistics",
    "Specialization Subjects",
  ],

  // School
  SCHOOL: [
    "Mathematics",
    "Science",
    "English",
    "Social Studies",
  ],

  // Working Professional
  WORKING: [
    "Programming",
    "Data Analytics",
    "Communication Skills",
    "Project Management",
    "Professional Development",
  ],

  // Job Seeker
  JOBSEEKER: [
    "Aptitude",
    "Logical Reasoning",
    "Programming",
    "Interview Preparation",
    "Communication Skills",
  ],

  // General
  GENERAL: [
    "Mathematics",
    "Science",
    "English",
    "Computer Science",
    "General Knowledge",
  ],
};

// ============================================
// ROADMAP DURATIONS
// ============================================

const DURATIONS = [
  { value: "7 days", label: "7 days" },
  { value: "30 days", label: "30 days" },
  { value: "3 months", label: "3 months" },
  { value: "6 months", label: "6 months" },
];

// ============================================
// HELPER FUNCTIONS
// ============================================

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function makeId() {
  return typeof crypto !== "undefined" &&
    "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()
        .toString(16)
        .slice(2)}`;
}

// ============================================
// EDUCATION DETECTION
// ============================================

function getEducationType(profile: Profile | null): string {
  if (!profile) return "GENERAL";

  const text = [
    profile.category,
    profile.status,
    profile.course,
    profile.stream,
    profile.educationLevel,
    profile.level,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (
    text.includes("aiml") ||
    text.includes("artificial intelligence") ||
    text.includes("machine learning")
  ) {
    return "AIML";
  }

  if (
    text.includes("computer science") ||
    text.includes("cse")
  ) {
    return "CSE";
  }

  if (text.includes("ece") || text.includes("electronics")) {
    return "ECE";
  }

  if (text.includes("eee") || text.includes("electrical")) {
    return "EEE";
  }

  if (text.includes("mechanical")) {
    return "MECHANICAL";
  }

  if (text.includes("civil")) {
    return "CIVIL";
  }

  if (text.includes("bipc") || text.includes("bi.p.c")) {
    return "BIPC";
  }

  if (text.includes("mpc") || text.includes("m.p.c")) {
    return "MPC";
  }

  if (text.includes("mec") || text.includes("m.e.c")) {
    return "MEC";
  }

  if (text.includes("cec") || text.includes("c.e.c")) {
    return "CEC";
  }

  return "GENERAL";
}

// ============================================
// EDUCATION CONTEXT
// ============================================

function getEducationContext(
  profile: Profile | null
): string {
  if (!profile) {
    return "Education details unavailable";
  }

  return [
    profile.status,
    profile.course,
    profile.stream,
    profile.educationLevel,
    profile.studyYear,
    profile.board,
  ]
    .filter(Boolean)
    .join(" | ");
}

// ============================================
// AI ROADMAP RESPONSE PARSER
// ============================================

function parseRoadmap(raw: string): ParsedRoadmap {
  const cleaned = raw
    .replace(/```(?:json)?/gi, "")
    .trim();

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
    .map(
      (
        week: unknown,
        weekIndex: number
      ): RoadmapWeek => {
        if (
          !isRecord(week) ||
          !Array.isArray(week.tasks)
        ) {
          throw new Error(
            `Week ${weekIndex + 1} has no valid task list.`
          );
        }

        const tasks: RoadmapTask[] = week.tasks
          .map((task: unknown): RoadmapTask | null => {
            if (!isRecord(task)) return null;

            const title = String(
              task.title || ""
            ).trim();

            const description = String(
              task.description || ""
            ).trim();

            if (!title || !description) {
              return null;
            }

            const estimatedHours = Number(
              task.estimatedHours
            );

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
            (task): task is RoadmapTask =>
              task !== null
          );

        return {
          id: makeId(),
          title: String(
            week.title || `Week ${weekIndex + 1}`
          ),
          objective: String(
            week.objective ||
              "Complete the learning tasks."
          ),
          tasks,
        };
      }
    )
    .filter((week) => week.tasks.length > 0);

  if (!weeks.length) {
    throw new Error(
      "No usable learning tasks were generated."
    );
  }

  return {
    title: parsed.title,
    weeks,
  };
}

// ============================================
// MAIN ROADMAP COMPONENT
// ============================================

export default function RoadmapPage() {
  const router = useRouter();

  // --------------------------------------------
  // PROFILE STATE
  // --------------------------------------------

  const [profile, setProfile] =
    useState<Profile | null>(null);

  const [userId, setUserId] = useState("local-user");

  // --------------------------------------------
  // EDUCATION CATEGORY STATE
  // --------------------------------------------

  const [selectedEducationType, setSelectedEducationType] =
    useState("GENERAL");

  const educationType = selectedEducationType;

  const subjects =
    EDUCATION_SUBJECTS[selectedEducationType] ||
    EDUCATION_SUBJECTS.GENERAL;

  const educationContext = useMemo(
    () => getEducationContext(profile),
    [profile]
  );

  const educationLabel =
    EDUCATION_OPTIONS.find(
      (item) => item.value === selectedEducationType
    )?.label || "General Education";

  // --------------------------------------------
  // FORM STATE
  // --------------------------------------------

  const [subject, setSubject] = useState("");

  const [goal, setGoal] = useState("");

  const [duration, setDuration] = useState("30 days");

  const [level, setLevel] = useState("Beginner");

  const [dailyHours, setDailyHours] = useState("1 hour");

  const [extraInstructions, setExtraInstructions] =
    useState("");

  // --------------------------------------------
  // ROADMAP STATE
  // --------------------------------------------

  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);

  const [roadmapsLoaded, setRoadmapsLoaded] =
    useState(false);

  const [activeRoadmap, setActiveRoadmap] =
    useState<Roadmap | null>(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [expandedWeeks, setExpandedWeeks] =
    useState<string[]>([]);

  // --------------------------------------------
  // LOCAL STORAGE KEY
  // --------------------------------------------

  const storageKey = `chronosphere-roadmaps-${userId}`;

  // ============================================
  // LOAD USER PROFILE
  // ============================================

  useEffect(() => {
    if (
      localStorage.getItem(
        "chronosphere-onboarding-complete"
      ) !== "true"
    ) {
      router.replace("/onboarding");
      return;
    }

    const savedProfile = localStorage.getItem(
      "chronosphere-profile"
    );

    const timeoutId = window.setTimeout(() => {
      if (!savedProfile) return;

      try {
        const parsed: unknown = JSON.parse(savedProfile);

        if (!isRecord(parsed)) {
          throw new Error("Invalid profile data.");
        }

        const loadedProfile = parsed as Profile;

        const loadedUserId =
          loadedProfile.userId || "local-user";

        setProfile(loadedProfile);
        setUserId(loadedUserId);

        // Detect the education category from onboarding.
        const detectedCategory =
          getEducationType(loadedProfile);

        setSelectedEducationType(detectedCategory);

        // Automatically select the first relevant subject.
        const availableSubjects =
          EDUCATION_SUBJECTS[detectedCategory] ||
          EDUCATION_SUBJECTS.GENERAL;

        setSubject(availableSubjects[0] || "");

        // Automatically fill daily study time.
        const availableTime =
          loadedProfile.dailyStudyTime ||
          loadedProfile.dailyHours;

        if (availableTime) {
          setDailyHours(availableTime);
        }

        // Automatically fill the existing goal.
        const existingGoal =
          loadedProfile.goals?.[0] ||
          loadedProfile.goal?.[0];

        if (existingGoal) {
          setGoal(existingGoal);
        }

        // Keep learning level separate from academic year.
        const experience =
          loadedProfile.experience?.toLowerCase() || "";

        if (
          experience.includes("advanced")
        ) {
          setLevel("Advanced");
        } else if (
          experience.includes("intermediate")
        ) {
          setLevel("Intermediate");
        } else {
          setLevel("Beginner");
        }
      } catch (err) {
        console.error("Profile loading error:", err);
        setProfile(null);
      }
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [router]);

  // ============================================
  // LOAD SAVED ROADMAPS
  // ============================================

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

  // ============================================
  // SAVE ROADMAPS
  // ============================================

  useEffect(() => {
    if (!roadmapsLoaded) return;

    localStorage.setItem(
      storageKey,
      JSON.stringify(roadmaps)
    );
  }, [roadmaps, storageKey, roadmapsLoaded]);

  // ============================================
  // FILTER SAVED ROADMAPS
  // ============================================

  const filteredRoadmaps = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return roadmaps;

    return roadmaps.filter((item) =>
      `${item.title} ${item.subject} ${item.goal}`
        .toLowerCase()
        .includes(term)
    );
  }, [roadmaps, search]);

  // ============================================
  // ROADMAP PROGRESS CALCULATIONS
  // ============================================

  const totalTasks =
    activeRoadmap?.weeks.reduce(
      (sum, week) => sum + week.tasks.length,
      0
    ) ?? 0;

  const completedTasks =
    activeRoadmap?.weeks.reduce(
      (sum, week) =>
        sum +
        week.tasks.filter((task) => task.completed)
          .length,
      0
    ) ?? 0;

  const completedHours =
    activeRoadmap?.weeks.reduce(
      (sum, week) =>
        sum +
        week.tasks
          .filter((task) => task.completed)
          .reduce(
            (hours, task) =>
              hours + task.estimatedHours,
            0
          ),
      0
    ) ?? 0;

  const progress = totalTasks
    ? Math.round(
        (completedTasks / totalTasks) * 100
      )
    : 0;

  // ============================================
  // CHANGE EDUCATION CATEGORY
  // ============================================

  function handleEducationChange(newCategory: string) {
    setSelectedEducationType(newCategory);

    const newSubjects =
      EDUCATION_SUBJECTS[newCategory] ||
      EDUCATION_SUBJECTS.GENERAL;

    setSubject(newSubjects[0] || "");

    // Clear the previous generated roadmap.
    setActiveRoadmap(null);

    setExpandedWeeks([]);
    setError("");
  }

  // ============================================
  // GENERATE PERSONALIZED AI ROADMAP
  // ============================================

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

    const profileName =
      profile?.fullName || profile?.name || "Learner";

    const profileGoals = [
      ...(profile?.goals ?? []),
      ...(profile?.goal ?? []),
    ];

    const profileStrengths = Array.isArray(
      profile?.strengths
    )
      ? profile.strengths.join(", ")
      : profile?.strengths || "";

    const profileWeaknesses = Array.isArray(
      profile?.weaknesses
    )
      ? profile.weaknesses.join(", ")
      : profile?.weaknesses || "";

    const learnerContext = `
Learner name: ${profileName}

Education: ${educationLabel}

Education details: ${educationContext}

Education category: ${educationType}

Selected subject: ${subject}

Learning goal: ${goal.trim()}

Current learning level: ${level}

Daily available study time: ${dailyHours}

Learning style: ${profile?.learningStyle || "Not provided"}

Existing goals: ${profileGoals.join(", ") || "Not provided"}

Strengths: ${profileStrengths || "Not provided"}

Areas to improve: ${profileWeaknesses || "Not provided"}

Target date: ${profile?.targetDate || "Not provided"}
`;

    const prompt = `
You are an expert educational mentor and personalized AI learning-path designer.

Create a detailed educational roadmap based on the learner's selected education category.

LEARNER INFORMATION:
${learnerContext}

ROADMAP SETTINGS:

Subject: ${subject}

Goal: ${goal.trim()}

Duration: ${duration}

Current level: ${level}

Daily study time: ${dailyHours}

Additional instructions:
${extraInstructions.trim() || "None"}

IMPORTANT PERSONALIZATION RULES:

1. Design the roadmap specifically for the selected education category and subject.

2. For B.Tech AIML students, include relevant AI, ML, Python, mathematics and practical project topics where appropriate.

3. For CSE students, include programming, DSA, DBMS, operating systems and computer science topics.

4. For ECE students, include electronics, communication and embedded systems topics.

5. For EEE students, include electrical machines, power systems and control systems.

6. For Mechanical students, include mechanics, thermodynamics and machine design.

7. For Civil students, include structural engineering, surveying and construction topics.

8. For MPC students, focus on Mathematics, Physics and Chemistry.

9. For BiPC students, focus on Biology, Botany, Zoology, Physics and Chemistry.

10. For MEC and CEC students, use relevant commerce, economics and civics topics.

11. For BCA, B.Sc, B.Com and BBA students, use relevant undergraduate subjects.

12. For medical students, use relevant medical subjects.

13. For postgraduate students, use advanced subjects and research-oriented tasks where appropriate.

14. For working professionals and job seekers, create practical skill-development roadmaps.

15. Do not mix subjects from unrelated education streams.

16. Respect the learner's available study hours.

17. Include practical exercises, revision and assessments.

18. Do not invent official examination dates, syllabus requirements, certifications or guaranteed results.

ROADMAP STRUCTURE:

- Divide the roadmap into sequential weekly milestones.
- For 7 days, create one compact week.
- For 30 days, create approximately 4–5 weeks.
- For 3 months, create approximately 12–13 weeks.
- For 6 months, create approximately 24–26 weeks.
- Every week must have a measurable objective.
- Each task must include a title, description and estimated study hours.
- Keep the workload realistic.

RETURN ONLY VALID JSON IN THIS STRUCTURE:

{
  "title": "Personalized education roadmap",
  "weeks": [
    {
      "title": "Week 1: Foundations",
      "objective": "A measurable weekly objective",
      "tasks": [
        {
          "title": "Study the core concepts",
          "description": "Understand the important foundational concepts and practise related questions.",
          "estimatedHours": 2
        }
      ]
    }
  ]
}

Use double quotes for all JSON strings.

Do not return Markdown, explanations or commentary.
`;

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
                "You are an expert educational mentor. Generate realistic, personalized education roadmaps. Respect the learner's selected education stream, subject and learning level. Return valid JSON only.",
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

      setExpandedWeeks([
        roadmap.weeks[0].id,
      ]);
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

  // ============================================
  // UPDATE TASK COMPLETION
  // ============================================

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

  // ============================================
  // SAVE GENERATED ROADMAP
  // ============================================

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

  // ============================================
  // OPEN SAVED ROADMAP
  // ============================================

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

  // ============================================
  // DELETE SAVED ROADMAP
  // ============================================

  function deleteRoadmap(id: string) {
    setRoadmaps((current) =>
      current.filter((item) => item.id !== id)
    );

    if (activeRoadmap?.id === id) {
      setActiveRoadmap(null);
    }
  }

  // ============================================
  // EXPAND / COLLAPSE WEEK
  // ============================================

  function toggleWeek(id: string) {
    setExpandedWeeks((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  // ============================================
  // START NEW ROADMAP
  // ============================================

  function startNew() {
    setActiveRoadmap(null);

    setGoal(
      profile?.goals?.[0] ||
        profile?.goal?.[0] ||
        ""
    );

    setSubject(subjects[0] || "");

    setExtraInstructions("");

    setError("");

    setExpandedWeeks([]);
  }

    return (
    <main className="min-h-screen bg-[#080b16] text-white">
      <div className="mx-auto max-w-7xl px-5 py-8 md:px-8">

        {/* Back Button */}
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-7 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        {/* Page Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
              <Target size={15} />
              Your personalized learning journey
            </div>

            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              AI Study Roadmap
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Your education profile powers a personalized
              learning roadmap designed around your academic
              stream, goals and available study time.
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

        {/* Education Profile Card */}
        <section className="mb-7 rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-950/60 via-[#111729] to-[#102333] p-5 md:p-6">

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300">
                <GraduationCap size={30} />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-violet-300">
                  Your selected education category
                </p>

                <h2 className="mt-1 text-lg font-bold">
                  {educationLabel}
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  {profile?.studyYear ||
                    profile?.level ||
                    profile?.educationLevel ||
                    "Select your education category below"}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <Sparkles size={16} />
                Personalized Learning
              </div>

              <p className="mt-1 text-xs text-slate-400">
                Education-based subject recommendations
              </p>
            </div>

          </div>

          <div className="mt-5 border-t border-slate-700/60 pt-4">
            <p className="text-xs text-slate-400">
              Choose any education category. Your selection
              changes the recommended subjects without
              modifying your saved onboarding profile.
            </p>
          </div>

        </section>

        {/* Main Content */}
        <div className="grid gap-6 lg:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)]">

          {/* ================================= */}
          {/* ROADMAP GENERATION FORM */}
          {/* ================================= */}

          <section className="rounded-2xl border border-slate-800 bg-[#111729] p-5 md:p-6">

            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-300">
                <BrainCircuit size={20} />
              </div>

              <div>
                <h2 className="font-semibold">
                  Build your roadmap
                </h2>

                <p className="text-xs text-slate-400">
                  Create a roadmap based on your education.
                </p>
              </div>
            </div>

            <form
              onSubmit={generateRoadmap}
              className="space-y-4"
            >

              {/* Education Category */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Select your education category
                </label>

                <div className="flex items-center gap-3">
                  <GraduationCap
                    size={19}
                    className="shrink-0 text-violet-300"
                  />

                  <select
                    value={selectedEducationType}
                    onChange={(event) =>
                      handleEducationChange(event.target.value)
                    }
                    className="w-full rounded-xl border border-violet-500/30 bg-[#0b1120] px-3 py-3 text-sm text-violet-200 outline-none focus:border-violet-400"
                  >
                    {EDUCATION_OPTIONS.map((item) => (
                      <option
                        key={item.value}
                        value={item.value}
                      >
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="mt-2 text-[11px] text-slate-500">
                  Changing this selection automatically updates
                  the available subjects.
                </p>
              </div>

              {/* Subject */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Select your subject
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

                <p className="mt-2 text-[11px] text-slate-500">
                  Subjects are recommended according to
                  your selected education category.
                </p>
              </div>

              {/* Learning Goal */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  What do you want to achieve?
                </label>

                <textarea
                  value={goal}
                  onChange={(event) =>
                    setGoal(event.target.value)
                  }
                  rows={3}
                  placeholder="Example: Prepare for my semester exams, strengthen fundamentals and complete practical projects."
                  className="w-full resize-y rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-3 text-sm outline-none placeholder:text-slate-600 focus:border-emerald-400"
                />
              </div>

              {/* Duration */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Roadmap duration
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

              {/* Current Level */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Current learning level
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
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              {/* Daily Study Time */}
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
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              {/* Additional Instructions */}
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
                  placeholder="Example: Include practical exercises, revision and a mini project."
                  className="w-full resize-y rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-3 text-sm outline-none placeholder:text-slate-600 focus:border-emerald-400"
                />
              </div>

              {/* Error Message */}
              {error && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                  {error}
                </p>
              )}

              {/* Generate Button */}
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
                    Creating personalized roadmap...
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

          {/* ================================= */}
          {/* GENERATED ROADMAP DISPLAY */}
          {/* ================================= */}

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

                        {/* Generated Roadmap */}
            {activeRoadmap ? (
              <>
                {/* Statistics */}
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

                {/* Progress Bar */}
                <div className="mb-5">
                  <div className="mb-2 flex justify-between text-xs text-slate-400">
                    <span>Actual task completion</span>
                    <span>{progress}%</span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{
                        width: `${progress}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Weekly Milestones */}
                <div className="max-h-[660px] space-y-3 overflow-y-auto pr-1">

                  {activeRoadmap.weeks.map(
                    (week, index) => {
                      const isExpanded =
                        expandedWeeks.includes(week.id);

                      const weekDone =
                        week.tasks.filter(
                          (task) => task.completed
                        ).length;

                      return (
                        <div
                          key={week.id}
                          className="overflow-hidden rounded-xl border border-slate-800 bg-[#0b1120]"
                        >
                          <button
                            onClick={() =>
                              toggleWeek(week.id)
                            }
                            className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-slate-800/40"
                          >
                            <div className="flex min-w-0 items-start gap-3">

                              <div className="mt-0.5 rounded-lg bg-emerald-500/10 p-2 text-emerald-300">
                                <CalendarDays size={17} />
                              </div>

                              <div className="min-w-0">
                                <p className="font-semibold text-slate-200">
                                  {week.title ||
                                    `Week ${index + 1}`}
                                </p>

                                <p className="mt-1 text-xs leading-5 text-slate-500">
                                  {week.objective}
                                </p>

                                <p className="mt-1 text-[11px] text-emerald-300">
                                  {weekDone}/
                                  {week.tasks.length} tasks completed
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
                    }
                  )}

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
                  Select your education category, choose
                  your subject and set a learning goal.
                  AI will organize it into weekly
                  milestones and practical tasks.
                </p>

              </div>
            )}

          </section>

        </div>

        {/* ================================= */}
        {/* SAVED ROADMAPS */}
        {/* ================================= */}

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
                  {roadmaps.length === 1
                    ? "roadmap"
                    : "roadmaps"}{" "}
                  on this device
                </p>
              </div>

            </div>

            {/* Search */}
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

          {/* Saved Roadmap Cards */}
          {filteredRoadmaps.length ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">

              {filteredRoadmaps.map((roadmap) => {

                const total =
                  roadmap.weeks.reduce(
                    (sum, week) =>
                      sum + week.tasks.length,
                    0
                  );

                const done =
                  roadmap.weeks.reduce(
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
                        onClick={() =>
                          deleteRoadmap(roadmap.id)
                        }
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
                      onClick={() =>
                        openRoadmap(roadmap)
                      }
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

        {/* Footer */}
        <p className="mt-5 text-center text-xs text-slate-600">
          AI Personal Time Machine · Personalized learning,
          powered by local AI.
        </p>

        <p className="mt-2 text-center text-[11px] text-slate-600">
          Roadmaps are saved in this browser using LocalStorage.
          They are not synced to other devices.
        </p>

      </div>
    </main>
  );
}