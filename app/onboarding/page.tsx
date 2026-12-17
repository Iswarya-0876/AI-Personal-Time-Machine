"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "../providers";

import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  Check,
  GraduationCap,
  Sparkles,
  Target,
  User,
} from "lucide-react";

// ---------------------------------------------
// OPTIONS
// ---------------------------------------------

const categories = [
  "School Student",
  "Intermediate Student",
  "Undergraduate Student",
  "Postgraduate Student",
  "Medical Student",
  "Research Scholar / PhD",
  "Working Professional",
  "Job Seeker",
  "Freelancer",
  "Entrepreneur",
  "Other",
];

const boards = [
  "CBSE",
  "CISCE / ICSE",
  "Andhra Pradesh State Board",
  "Telangana State Board",
  "Other State Board",
  "International Board",
  "Other",
];

const streams = [
  "MPC",
  "BiPC",
  "MEC",
  "CEC",
  "HEC",
  "Arts / Humanities",
  "Vocational",
  "Other",
];

const undergraduateCourses = [
  "B.Tech",
  "B.E",
  "B.Arch",
  "B.Planning",
  "BCA",
  "B.Sc",
  "B.Com",
  "BBA",
  "BA",
  "MBBS",
  "BDS",
  "BAMS",
  "BHMS",
  "BUMS",
  "BSMS",
  "B.Sc Nursing",
  "GNM",
  "B.Pharm",
  "Pharm.D",
  "BPT",
  "BOT",
  "Allied Health Sciences",
  "B.Sc Agriculture",
  "Veterinary Science",
  "LL.B",
  "Integrated Law",
  "B.Des",
  "BFA",
  "BJMC / Journalism",
  "Bachelor of Hotel Management",
  "Bachelor of Education",
  "Diploma",
  "Other",
];

const postgraduateCourses = [
  "M.Tech",
  "M.E",
  "MCA",
  "MBA",
  "PGDM",
  "M.Sc",
  "M.Com",
  "MA",
  "M.Sc Nursing",
  "M.Pharm",
  "MPT",
  "M.Sc Agriculture",
  "M.Ed",
  "MSW",
  "M.Des",
  "M.Arch",
  "MPH",
  "LL.M",
  "Other",
];

const schoolSubjects = [
  "Mathematics",
  "Science",
  "English",
  "Social Studies",
  "Hindi",
  "Computer Science",
  "Physics",
  "Chemistry",
  "Biology",
  "Other",
];

const higherEducationSubjects = [
  "Programming",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Artificial Intelligence",
  "Machine Learning",
  "Data Structures",
  "Database Management",
  "Anatomy",
  "Physiology",
  "Biochemistry",
  "Pharmacology",
  "Pathology",
  "Microbiology",
  "Dental Anatomy",
  "Nursing Fundamentals",
  "Accounting",
  "Finance",
  "Economics",
  "Business Management",
  "Law",
  "Agriculture",
  "Other",
];

const goals = [
  "Improve Academic Performance",
  "Prepare for Competitive Examinations",
  "Get a Good Job",
  "Build Technical Skills",
  "Become a Specialist",
  "Build a Business",
  "Improve Professional Skills",
  "Complete Research / PhD",
  "Improve Productivity",
  "Personal Development",
  "Other",
];

const challenges = [
  "Time Management",
  "Lack of Consistency",
  "Difficult Subjects",
  "Lack of Confidence",
  "Distractions",
  "Lack of Practical Knowledge",
  "Communication Skills",
  "Career Confusion",
  "Technical Skill Gaps",
  "Other",
];

const learningStyles = [
  "Visual Learning",
  "Reading and Writing",
  "Practical Learning",
  "Video Tutorials",
  "Interactive Exercises",
  "Discussion and Explanation",
  "Mixed Learning",
];

// ---------------------------------------------
// FORM TYPE
// ---------------------------------------------

type FormData = {
  fullName: string;
  age: string;
  location: string;
  language: string;
  status: string;
  educationLevel: string;
  board: string;
  stream: string;
  course: string;
  studyYear: string;
  subjects: string[];
  industry: string;
  jobRole: string;
  experience: string;
  skills: string;
  goal: string[];
  targetDate: string;
  challenges: string[];
  dailyHours: string;
  routine: string;
  strengths: string;
  weaknesses: string;
  learningStyle: string;
  additionalInfo: string;
};

// ---------------------------------------------
// INITIAL FORM DATA
// ---------------------------------------------

const initialData: FormData = {
  fullName: "",
  age: "",
  location: "",
  language: "English",
  status: "",
  educationLevel: "",
  board: "",
  stream: "",
  course: "",
  studyYear: "",
  subjects: [],
  industry: "",
  jobRole: "",
  experience: "",
  skills: "",
  goal: [],
  targetDate: "",
  challenges: [],
  dailyHours: "",
  routine: "",
  strengths: "",
  weaknesses: "",
  learningStyle: "",
  additionalInfo: "",
};

// ---------------------------------------------
// BASE STYLES
// ---------------------------------------------

const inputClass =
  "w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-violet-400";

const selectClass =
  "w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-violet-400";

const labelClass =
  "mb-2 block text-sm font-medium";

// ---------------------------------------------
// ONBOARDING COMPONENT
// ---------------------------------------------

export default function OnboardingPage() {
  const router = useRouter();

  const { theme } = useTheme();

  const isDark = theme === "dark";

  const [step, setStep] = useState(1);

  const [data, setData] = useState<FormData>(initialData);

  const [error, setError] = useState("");

  const [saving, setSaving] = useState(false);

  // ---------------------------------------------
  // THEME STYLES
  // ---------------------------------------------

  const themedInputClass = `${inputClass} ${
    isDark
      ? "border-white/10 bg-white/[0.05] text-white placeholder:text-slate-500"
      : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
  }`;

  const themedSelectClass = `${selectClass} ${
    isDark
      ? "border-white/10 bg-[#171a2e] text-white"
      : "border-slate-300 bg-white text-slate-900"
  }`;

  const themedLabelClass = `${labelClass} ${
    isDark ? "text-slate-300" : "text-slate-700"
  }`;

  // ---------------------------------------------
  // LOAD CURRENT USER NAME
  // ---------------------------------------------

  useEffect(() => {
    const currentUser = localStorage.getItem(
      "chronosphere-current-user"
    );

    if (!currentUser) return;

    try {
      const parsedUser: { name?: string } =
        JSON.parse(currentUser);

      if (parsedUser.name) {
        const timer = window.setTimeout(() => {
          setData((previous) => ({
            ...previous,
            fullName:
              previous.fullName || parsedUser.name || "",
          }));
        }, 0);

        return () => window.clearTimeout(timer);
      }
    } catch {
      console.error(
        "Unable to read current user information."
      );
    }
  }, []);

  // ---------------------------------------------
  // USER CATEGORY CONDITIONS
  // ---------------------------------------------

  const isSchool = data.status === "School Student";

  const isPostgraduate =
    data.status === "Postgraduate Student";

  const isProfessional = [
    "Working Professional",
    "Job Seeker",
    "Freelancer",
    "Entrepreneur",
  ].includes(data.status);

  const isStudent = [
    "School Student",
    "Intermediate Student",
    "Undergraduate Student",
    "Postgraduate Student",
    "Medical Student",
  ].includes(data.status);

  const availableCourses = isPostgraduate
    ? postgraduateCourses
    : undergraduateCourses;

  const availableSubjects = isSchool
    ? schoolSubjects
    : higherEducationSubjects;

  // ---------------------------------------------
  // UPDATE FORM
  // ---------------------------------------------

  const update = <K extends keyof FormData>(
    field: K,
    value: FormData[K]
  ) => {
    setData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
  };

  // ---------------------------------------------
  // TOGGLE MULTIPLE SELECTIONS
  // ---------------------------------------------

  const toggle = (
    field: "subjects" | "goal" | "challenges",
    value: string
  ) => {
    setData((previous) => {
      const current = previous[field];

      return {
        ...previous,
        [field]: current.includes(value)
          ? current.filter((item) => item !== value)
          : [...current, value],
      };
    });

    setError("");
  };

    // ---------------------------------------------
  // VALIDATE CURRENT STEP
  // ---------------------------------------------

  const validateStep = () => {
    if (step === 1 && !data.fullName.trim()) {
      setError("Please enter your full name.");
      return false;
    }

    if (step === 2 && !data.status) {
      setError("Please select your current category.");
      return false;
    }

    if (step === 3 && data.goal.length === 0) {
      setError("Please select at least one goal.");
      return false;
    }

    return true;
  };

  // ---------------------------------------------
  // NEXT STEP
  // ---------------------------------------------

  const next = () => {
    if (!validateStep()) return;

    setStep((current) => Math.min(current + 1, 4));

    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ---------------------------------------------
  // PREVIOUS STEP
  // ---------------------------------------------

  const back = () => {
    setStep((current) => Math.max(current - 1, 1));

    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ---------------------------------------------
  // SAVE PROFILE
  // ---------------------------------------------

  const saveProfile = () => {
    if (saving || !validateStep()) return;

    setSaving(true);
    setError("");

    try {
      const currentUserRaw = localStorage.getItem(
        "chronosphere-current-user"
      );

      const currentUser = currentUserRaw
        ? JSON.parse(currentUserRaw)
        : {};

      const profile = {
        ...data,
        userId: currentUser.id || "local-user",
        updatedAt: new Date().toISOString(),
      };

      localStorage.setItem(
        "chronosphere-profile",
        JSON.stringify(profile)
      );

      localStorage.setItem(
        "chronosphere-onboarding-complete",
        "true"
      );

      // Navigate to the dashboard using Next.js router.
      router.push("/dashboard");
    } catch {
      setError(
        "Could not save your profile in this browser. Please try again."
      );

      setSaving(false);
    }
  };

  // ---------------------------------------------
  // STEP CONFIGURATION
  // ---------------------------------------------

  const steps = [
    {
      title: "About You",
      icon: User,
    },
    {
      title: "Your Background",
      icon: GraduationCap,
    },
    {
      title: "Goals",
      icon: Target,
    },
    {
      title: "Your Preferences",
      icon: BrainCircuit,
    },
  ];

  // ---------------------------------------------
  // STEP CONTENT
  // ---------------------------------------------

  const stepContent = useMemo(() => {
    // ===========================================
    // STEP 1 - ABOUT YOU
    // ===========================================

    if (step === 1) {
      return (
        <section>
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
            <User size={27} />
          </div>

          <h2 className="text-2xl font-bold sm:text-3xl">
            Let&apos;s get to know you
          </h2>

          <p
            className={`mt-2 text-sm leading-6 ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}
          >
            A few personal details help us shape your
            individual experience.
          </p>

          <div className="mt-7 grid gap-5">
            <div>
              <label className={themedLabelClass}>
                Full name *
              </label>

              <input
                className={themedInputClass}
                value={data.fullName}
                onChange={(e) =>
                  update("fullName", e.target.value)
                }
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className={themedLabelClass}>
                Age (optional)
              </label>

              <input
                className={themedInputClass}
                type="number"
                min="1"
                max="120"
                value={data.age}
                onChange={(e) =>
                  update("age", e.target.value)
                }
                placeholder="Your age"
              />
            </div>

            <div>
              <label className={themedLabelClass}>
                Location (optional)
              </label>

              <input
                className={themedInputClass}
                value={data.location}
                onChange={(e) =>
                  update("location", e.target.value)
                }
                placeholder="City, State, Country"
              />
            </div>

            <div>
              <label className={themedLabelClass}>
                Preferred language
              </label>

              <select
                className={themedSelectClass}
                value={data.language}
                onChange={(e) =>
                  update("language", e.target.value)
                }
              >
                {[
                  "English",
                  "Hindi",
                  "Telugu",
                  "Tamil",
                  "Kannada",
                  "Malayalam",
                  "Other",
                ].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>
      );
    }

    // ===========================================
    // STEP 2 - YOUR BACKGROUND
    // ===========================================

    if (step === 2) {
      return (
        <section>
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300">
            <GraduationCap size={27} />
          </div>

          <h2 className="text-2xl font-bold sm:text-3xl">
            Your education & career
          </h2>

          <p
            className={`mt-2 text-sm leading-6 ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}
          >
            Choose the category that best describes your
            current situation.
          </p>

          {/* CATEGORY SELECTION */}

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setData((previous) => ({
                    ...previous,
                    status: category,
                    educationLevel: "",
                    board: "",
                    stream: "",
                    course: "",
                    studyYear: "",
                    industry: "",
                    jobRole: "",
                    experience: "",
                    skills: "",
                    subjects: [],
                  }));

                  setError("");
                }}
                className={`rounded-xl border p-3 text-left text-sm transition ${
                  data.status === category
                    ? "border-violet-400 bg-violet-500/15 text-violet-500"
                    : isDark
                      ? "border-white/10 bg-white/[0.03] text-slate-300 hover:border-violet-400/50"
                      : "border-slate-200 bg-white text-slate-700 hover:border-violet-400"
                }`}
              >
                {category}

                {data.status === category && (
                  <Check
                    className="float-right text-violet-500"
                    size={18}
                  />
                )}
              </button>
            ))}
          </div>

          {/* SCHOOL STUDENT */}

          {isSchool && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={themedLabelClass}>
                  School board
                </label>

                <select
                  className={themedSelectClass}
                  value={data.board}
                  onChange={(e) =>
                    update("board", e.target.value)
                  }
                >
                  <option value="">Select board</option>

                  {boards.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={themedLabelClass}>
                  Class
                </label>

                <select
                  className={themedSelectClass}
                  value={data.educationLevel}
                  onChange={(e) =>
                    update("educationLevel", e.target.value)
                  }
                >
                  <option value="">Select class</option>

                  {Array.from(
                    { length: 10 },
                    (_, i) => `Class ${i + 1}`
                  ).map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* INTERMEDIATE STUDENT */}

          {data.status === "Intermediate Student" && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={themedLabelClass}>
                  Board
                </label>

                <select
                  className={themedSelectClass}
                  value={data.board}
                  onChange={(e) =>
                    update("board", e.target.value)
                  }
                >
                  <option value="">Select board</option>

                  {boards.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={themedLabelClass}>
                  Year
                </label>

                <select
                  className={themedSelectClass}
                  value={data.studyYear}
                  onChange={(e) =>
                    update("studyYear", e.target.value)
                  }
                >
                  <option value="">Select year</option>
                  <option>1st Year (+1)</option>
                  <option>2nd Year (+2)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className={themedLabelClass}>
                  Stream
                </label>

                <select
                  className={themedSelectClass}
                  value={data.stream}
                  onChange={(e) =>
                    update("stream", e.target.value)
                  }
                >
                  <option value="">Select stream</option>

                  {streams.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

                    {/* UNDERGRADUATE / POSTGRADUATE / MEDICAL */}

          {(data.status === "Undergraduate Student" ||
            isPostgraduate ||
            data.status === "Medical Student") && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={themedLabelClass}>
                  Course
                </label>

                <select
                  className={themedSelectClass}
                  value={data.course}
                  onChange={(e) =>
                    update("course", e.target.value)
                  }
                >
                  <option value="">Select course</option>

                  {availableCourses.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={themedLabelClass}>
                  Current year / level
                </label>

                <select
                  className={themedSelectClass}
                  value={data.studyYear}
                  onChange={(e) =>
                    update("studyYear", e.target.value)
                  }
                >
                  <option value="">Select year</option>

                  {[
                    "1st Year",
                    "2nd Year",
                    "3rd Year",
                    "4th Year",
                    "5th Year",
                    "6th Year",
                    "Internship",
                    "Completed",
                  ].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* RESEARCH SCHOLAR */}

          {data.status === "Research Scholar / PhD" && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={themedLabelClass}>
                  Research field
                </label>

                <input
                  className={themedInputClass}
                  value={data.course}
                  onChange={(e) =>
                    update("course", e.target.value)
                  }
                  placeholder="e.g. Artificial Intelligence"
                />
              </div>

              <div>
                <label className={themedLabelClass}>
                  Research stage
                </label>

                <select
                  className={themedSelectClass}
                  value={data.studyYear}
                  onChange={(e) =>
                    update("studyYear", e.target.value)
                  }
                >
                  <option value="">Select stage</option>

                  {[
                    "Coursework",
                    "Research Proposal",
                    "Research in Progress",
                    "Thesis Writing",
                    "Thesis Submitted",
                  ].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* PROFESSIONAL / JOB SEEKER */}

          {isProfessional && (
            <div className="mt-6 grid gap-4">
              <div>
                <label className={themedLabelClass}>
                  Industry / target industry
                </label>

                <input
                  className={themedInputClass}
                  value={data.industry}
                  onChange={(e) =>
                    update("industry", e.target.value)
                  }
                  placeholder="IT, healthcare, finance, education..."
                />
              </div>

              <div>
                <label className={themedLabelClass}>
                  Job role / profession
                </label>

                <input
                  className={themedInputClass}
                  value={data.jobRole}
                  onChange={(e) =>
                    update("jobRole", e.target.value)
                  }
                  placeholder="Your current or target role"
                />
              </div>

              {data.status !== "Job Seeker" && (
                <div>
                  <label className={themedLabelClass}>
                    Work experience
                  </label>

                  <select
                    className={themedSelectClass}
                    value={data.experience}
                    onChange={(e) =>
                      update("experience", e.target.value)
                    }
                  >
                    <option value="">Select experience</option>

                    {[
                      "Fresher",
                      "Less than 1 year",
                      "1–3 years",
                      "3–5 years",
                      "5–10 years",
                      "More than 10 years",
                    ].map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className={themedLabelClass}>
                  Skills
                </label>

                <textarea
                  className={themedInputClass}
                  rows={3}
                  value={data.skills}
                  onChange={(e) =>
                    update("skills", e.target.value)
                  }
                  placeholder="Enter skills separated by commas"
                />
              </div>
            </div>
          )}

          {/* OTHER CATEGORY */}

          {data.status === "Other" && (
            <div className="mt-6">
              <label className={themedLabelClass}>
                Describe your current status
              </label>

              <textarea
                className={themedInputClass}
                rows={3}
                value={data.additionalInfo}
                onChange={(e) =>
                  update("additionalInfo", e.target.value)
                }
                placeholder="Describe your current situation"
              />
            </div>
          )}
        </section>
      );
    }

    // ===========================================
    // STEP 3 - GOALS
    // ===========================================

    if (step === 3) {
      return (
        <section>
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
            <Target size={27} />
          </div>

          <h2 className="text-2xl font-bold sm:text-3xl">
            What do you want to achieve?
          </h2>

          <p
            className={`mt-2 text-sm leading-6 ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}
          >
            Select subjects and goals that matter to you.
            You can change them later.
          </p>

          {/* SUBJECTS */}

          {(isStudent ||
            data.status === "Research Scholar / PhD") && (
            <div className="mt-7">
              <label className={themedLabelClass}>
                Subjects / areas of study
              </label>

              <div className="grid gap-2 sm:grid-cols-2">
                {availableSubjects.map((subject) => (
                  <button
                    key={subject}
                    type="button"
                    onClick={() =>
                      toggle("subjects", subject)
                    }
                    className={`rounded-lg border p-3 text-left text-sm transition ${
                      data.subjects.includes(subject)
                        ? "border-violet-400 bg-violet-500/15 text-violet-500"
                        : isDark
                          ? "border-white/10 text-slate-300 hover:border-violet-400/50"
                          : "border-slate-200 text-slate-700 hover:border-violet-400"
                    }`}
                  >
                    {subject}

                    {data.subjects.includes(subject) && (
                      <Check
                        className="float-right text-violet-500"
                        size={17}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* PRIMARY GOALS */}

          <div className="mt-8">
            <label className={themedLabelClass}>
              Primary goals *
            </label>

            <div className="grid gap-2 sm:grid-cols-2">
              {goals.map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => toggle("goal", goal)}
                  className={`rounded-lg border p-3 text-left text-sm transition ${
                    data.goal.includes(goal)
                      ? "border-cyan-400 bg-cyan-500/10 text-cyan-600"
                      : isDark
                        ? "border-white/10 text-slate-300 hover:border-cyan-400/50"
                        : "border-slate-200 text-slate-700 hover:border-cyan-400"
                  }`}
                >
                  {goal}

                  {data.goal.includes(goal) && (
                    <Check
                      className="float-right text-cyan-500"
                      size={17}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* TARGET DATE */}

          <div className="mt-7">
            <label className={themedLabelClass}>
              Target completion date (optional)
            </label>

            <input
              className={themedInputClass}
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={data.targetDate}
              onChange={(e) =>
                update("targetDate", e.target.value)
              }
            />
          </div>
        </section>
      );
    }

    // ===========================================
    // STEP 4 - PERSONAL PREFERENCES
    // ===========================================

    return (
      <section>
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300">
          <BrainCircuit size={27} />
        </div>

        <h2 className="text-2xl font-bold sm:text-3xl">
          Your personal preferences
        </h2>

        <p
          className={`mt-2 text-sm leading-6 ${
            isDark ? "text-slate-400" : "text-slate-600"
          }`}
        >
          Help us make your plans realistic and suitable
          for your routine.
        </p>

        <div className="mt-7 grid gap-5">

          {/* CHALLENGES */}

          <div>
            <label className={themedLabelClass}>
              Challenges you face
            </label>

            <div className="grid gap-2 sm:grid-cols-2">
              {challenges.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() =>
                    toggle("challenges", v)
                  }
                  className={`rounded-lg border p-3 text-left text-sm transition ${
                    data.challenges.includes(v)
                      ? "border-red-400 bg-red-500/10 text-red-500"
                      : isDark
                        ? "border-white/10 text-slate-300 hover:border-red-400/50"
                        : "border-slate-200 text-slate-700 hover:border-red-400"
                  }`}
                >
                  {v}

                  {data.challenges.includes(v) && (
                    <Check
                      className="float-right text-red-500"
                      size={17}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* DAILY TIME */}

          <div>
            <label className={themedLabelClass}>
              Available time per day
            </label>

            <select
              className={themedSelectClass}
              value={data.dailyHours}
              onChange={(e) =>
                update("dailyHours", e.target.value)
              }
            >
              <option value="">Select daily time</option>

              {[
                "Less than 1 hour",
                "1–2 hours",
                "2–3 hours",
                "3–4 hours",
                "4–6 hours",
                "6–8 hours",
                "More than 8 hours",
              ].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {/* PRODUCTIVE TIME */}

          <div>
            <label className={themedLabelClass}>
              Most productive time
            </label>

            <select
              className={themedSelectClass}
              value={data.routine}
              onChange={(e) =>
                update("routine", e.target.value)
              }
            >
              <option value="">
                Select preferred time
              </option>

              {[
                "Early Morning",
                "Morning",
                "Afternoon",
                "Evening",
                "Night",
                "Flexible",
              ].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {/* STRENGTHS */}

          <div>
            <label className={themedLabelClass}>
              Your strengths (optional)
            </label>

            <textarea
              className={themedInputClass}
              rows={3}
              value={data.strengths}
              onChange={(e) =>
                update("strengths", e.target.value)
              }
              placeholder="Problem solving, creativity, communication..."
            />
          </div>

          {/* WEAKNESSES */}

          <div>
            <label className={themedLabelClass}>
              Areas to improve (optional)
            </label>

            <textarea
              className={themedInputClass}
              rows={3}
              value={data.weaknesses}
              onChange={(e) =>
                update("weaknesses", e.target.value)
              }
              placeholder="Time management, consistency, technical skills..."
            />
          </div>

          {/* LEARNING STYLE */}

          <div>
            <label className={themedLabelClass}>
              Preferred learning style
            </label>

            <select
              className={themedSelectClass}
              value={data.learningStyle}
              onChange={(e) =>
                update("learningStyle", e.target.value)
              }
            >
              <option value="">
                Select learning style
              </option>

              {learningStyles.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {/* ADDITIONAL INFORMATION */}

          <div>
            <label className={themedLabelClass}>
              Anything else? (optional)
            </label>

            <textarea
              className={themedInputClass}
              rows={3}
              value={data.additionalInfo}
              onChange={(e) =>
                update("additionalInfo", e.target.value)
              }
              placeholder="Additional expectations or information..."
            />
          </div>
        </div>
      </section>
    );
  }, [
    step,
    data,
    isDark,
    isSchool,
    isPostgraduate,
    isProfessional,
    isStudent,
    availableCourses,
    availableSubjects,
    themedInputClass,
    themedSelectClass,
    themedLabelClass,
  ]);

    return (
    <main
      className={`min-h-screen px-4 py-8 transition-colors duration-300 sm:px-6 ${
        isDark
          ? "bg-[#080b18] text-white"
          : "bg-slate-50 text-slate-900"
      }`}
    >
      <div className="mx-auto max-w-4xl">

        {/* BRAND HEADER */}

        <header className="mb-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 text-white shadow-lg shadow-violet-600/20">
              <BrainCircuit size={23} />
            </div>

            <div>
              <h1 className="text-lg font-bold sm:text-xl">
                AI Personal Time Machine
              </h1>

              <p
                className={`text-xs ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}
              >
                Your journey starts here
              </p>
            </div>
          </div>

          <div
            className={`hidden items-center gap-2 rounded-full border px-3 py-2 text-xs sm:flex ${
              isDark
                ? "border-white/10 bg-white/5 text-slate-300"
                : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            <Sparkles size={14} className="text-violet-500" />
            Personalize your experience
          </div>
        </header>

        {/* PAGE INTRODUCTION */}

        <div className="mb-8 text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-violet-500">
            Welcome aboard
          </p>

          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Let&apos;s get to know you
          </h2>

          <p
            className={`mx-auto mt-3 max-w-xl text-sm leading-6 sm:text-base ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}
          >
            Tell us a little about yourself so we can create
            a personalized experience that matches your goals.
          </p>
        </div>

        {/* PROGRESS INDICATOR */}

        <div className="mb-6">
          <div className="mb-3 flex items-center justify-between">
            <span
              className={`text-sm font-medium ${
                isDark ? "text-slate-300" : "text-slate-700"
              }`}
            >
              Step {step} of 4
            </span>

            <span className="text-sm font-semibold text-violet-500">
              {Math.round((step / 4) * 100)}% completed
            </span>
          </div>

          <div
            className={`h-2 overflow-hidden rounded-full ${
              isDark ? "bg-white/10" : "bg-slate-200"
            }`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-400 transition-all duration-500"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>

          {/* STEP LABELS */}

          <div className="mt-5 grid grid-cols-4 gap-2">
            {steps.map((item, index) => {
              const Icon = item.icon;
              const isCompleted = index < step;
              const isActive = index === step - 1;

              return (
                <div
                  key={item.title}
                  className="flex flex-col items-center gap-2 text-center"
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all ${
                      isCompleted || isActive
                        ? "border-violet-500 bg-violet-600 text-white"
                        : isDark
                          ? "border-white/10 bg-white/5 text-slate-500"
                          : "border-slate-200 bg-white text-slate-400"
                    }`}
                  >
                    {isCompleted ? (
                      <Check size={18} />
                    ) : (
                      <Icon size={18} />
                    )}
                  </div>

                  <span
                    className={`hidden text-xs font-medium sm:block ${
                      isActive
                        ? "text-violet-500"
                        : isDark
                          ? "text-slate-400"
                          : "text-slate-500"
                    }`}
                  >
                    {item.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* FORM CARD */}

        <div
          className={`overflow-hidden rounded-2xl border shadow-xl ${
            isDark
              ? "border-white/10 bg-[#111528] shadow-black/20"
              : "border-slate-200 bg-white shadow-slate-200/60"
          }`}
        >
          <div className="p-5 sm:p-8">
            {stepContent}

            {/* ERROR MESSAGE */}

            {error && (
              <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
                {error}
              </div>
            )}

            {/* NAVIGATION BUTTONS */}

            <div
              className={`mt-8 flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between ${
                isDark ? "border-white/10" : "border-slate-200"
              }`}
            >
              <button
                type="button"
                onClick={back}
                disabled={step === 1 || saving}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-30 ${
                  isDark
                    ? "border-white/10 text-slate-300 hover:bg-white/5"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <ArrowLeft size={17} />
                Back
              </button>

              {step < 4 ? (
                <button
                  type="button"
                  onClick={next}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700"
                >
                  Continue
                  <ArrowRight size={17} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={saveProfile}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:from-violet-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Saving...
                    </>
                  ) : (
                    <>
                      Complete Setup
                      <Check size={17} />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* FOOTER */}

        <footer className="mt-6 text-center">
          <p
            className={`text-xs leading-5 ${
              isDark ? "text-slate-500" : "text-slate-400"
            }`}
          >
            Your information helps personalize your experience.
            You can update your preferences later.
          </p>

          <p
            className={`mt-2 text-xs ${
              isDark ? "text-slate-600" : "text-slate-400"
            }`}
          >
            AI Personal Time Machine
          </p>
        </footer>
      </div>
    </main>
  );
}