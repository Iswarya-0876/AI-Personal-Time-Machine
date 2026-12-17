"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getAccessToken,
  saveUserProfileToBackend,
  syncSessionAndProfile,
} from "@/lib/api";
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  Check,
  Clock3,
  GraduationCap,
  Sparkles,
  Target,
  User,
} from "lucide-react";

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
  "B.Tech", "B.E", "B.Arch", "B.Planning", "BCA", "B.Sc", "B.Com",
  "BBA", "BA", "MBBS", "BDS", "BAMS", "BHMS", "BUMS", "BSMS",
  "B.Sc Nursing", "GNM", "B.Pharm", "Pharm.D", "BPT", "BOT",
  "Allied Health Sciences", "B.Sc Agriculture", "Veterinary Science",
  "LL.B", "Integrated Law", "B.Des", "BFA", "BJMC / Journalism",
  "Bachelor of Hotel Management", "Bachelor of Education", "Diploma", "Other",
];

const postgraduateCourses = [
  "M.Tech", "M.E", "MCA", "MBA", "PGDM", "M.Sc", "M.Com", "MA",
  "M.Sc Nursing", "M.Pharm", "MPT", "M.Sc Agriculture", "M.Ed",
  "MSW", "M.Des", "M.Arch", "MPH", "LL.M", "Other",
];

const schoolSubjects = [
  "Mathematics", "Science", "English", "Social Studies", "Hindi",
  "Computer Science", "Physics", "Chemistry", "Biology", "Other",
];

const higherEducationSubjects = [
  "Programming", "Mathematics", "Physics", "Chemistry",
  "Artificial Intelligence", "Machine Learning", "Data Structures",
  "Database Management", "Anatomy", "Physiology", "Biochemistry",
  "Pharmacology", "Pathology", "Microbiology", "Dental Anatomy",
  "Nursing Fundamentals", "Accounting", "Finance", "Economics",
  "Business Management", "Law", "Agriculture", "Other",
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
  "Time Management", "Lack of Consistency", "Difficult Subjects",
  "Lack of Confidence", "Distractions", "Lack of Practical Knowledge",
  "Communication Skills", "Career Confusion", "Technical Skill Gaps", "Other",
];

const learningStyles = [
  "Visual Learning", "Reading and Writing", "Practical Learning",
  "Video Tutorials", "Interactive Exercises", "Discussion and Explanation",
  "Mixed Learning",
];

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

const inputClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-violet-400";
const selectClass =
  "w-full rounded-xl border border-white/10 bg-[#171a2e] px-4 py-3 text-sm text-white outline-none focus:border-violet-400";
const labelClass = "mb-2 block text-sm font-medium text-slate-300";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [data, setData] = useState<FormData>(initialData);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Load the current user's name without updating state synchronously
  // inside the effect.
  useEffect(() => {
    let cancelled = false;

    async function hydrateUser() {
      if (!getAccessToken()) {
        router.replace("/login");
        return;
      }

      try {
        const { user, profile } = await syncSessionAndProfile();
        if (cancelled) return;
        setData((previous) => ({
          ...previous,
          ...(profile ? (profile as Partial<FormData>) : {}),
          fullName:
            (profile?.fullName as string) ||
            user.full_name ||
            previous.fullName,
        }));
      } catch {
        if (!cancelled) {
          router.replace("/login");
        }
      }
    }

    void hydrateUser();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const isSchool = data.status === "School Student";
  const isPostgraduate = data.status === "Postgraduate Student";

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

  const next = () => {
    if (!validateStep()) return;

    setStep((current) => Math.min(current + 1, 4));
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const back = () => {
    setStep((current) => Math.max(current - 1, 1));
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const saveProfile = async () => {
    if (!validateStep()) return;

    setSaving(true);

    try {
      const currentUserRaw = localStorage.getItem(
        "chronosphere-current-user"
      );
      const currentUser = currentUserRaw
        ? JSON.parse(currentUserRaw)
        : {};

      const profile = {
        ...data,
        name: data.fullName,
        goals: data.goal,
        dailyStudyTime: data.dailyHours,
        userId: currentUser.id || "local-user",
        updatedAt: new Date().toISOString(),
      };

      await saveUserProfileToBackend(profile, true);
      router.push("/dashboard");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save your profile. Please try again."
      );

      setSaving(false);
    }
  };

  const steps = [
    { title: "About You", icon: User },
    { title: "Your Background", icon: GraduationCap },
    { title: "Goals", icon: Target },
    { title: "Your Preferences", icon: BrainCircuit },
  ];

  const stepContent = useMemo(() => {
    if (step === 1) {
      return (
        <section>
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
            <User size={27} />
          </div>

          <h2 className="text-2xl font-bold sm:text-3xl">
            Let&apos;s get to know you
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            A few personal details help us shape your individual experience.
          </p>

          <div className="mt-7 grid gap-5">
            <div>
              <label className={labelClass}>Full name *</label>
              <input
                className={inputClass}
                value={data.fullName}
                onChange={(e) => update("fullName", e.target.value)}
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className={labelClass}>Age (optional)</label>
              <input
                className={inputClass}
                type="number"
                min="1"
                max="120"
                value={data.age}
                onChange={(e) => update("age", e.target.value)}
                placeholder="Your age"
              />
            </div>

            <div>
              <label className={labelClass}>Location (optional)</label>
              <input
                className={inputClass}
                value={data.location}
                onChange={(e) => update("location", e.target.value)}
                placeholder="City, State, Country"
              />
            </div>

            <div>
              <label className={labelClass}>Preferred language</label>
              <select
                className={selectClass}
                value={data.language}
                onChange={(e) => update("language", e.target.value)}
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
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>
          </div>
        </section>
      );
    }

    if (step === 2) {
      return (
        <section>
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300">
            <GraduationCap size={27} />
          </div>

          <h2 className="text-2xl font-bold sm:text-3xl">
            Your education & career
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Choose the category that best describes your current situation.
          </p>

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
                    ? "border-violet-400 bg-violet-500/15 text-white"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-violet-400/50"
                }`}
              >
                {category}

                {data.status === category && (
                  <Check
                    className="float-right text-violet-300"
                    size={18}
                  />
                )}
              </button>
            ))}
          </div>

          {isSchool && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>School board</label>
                <select
                  className={selectClass}
                  value={data.board}
                  onChange={(e) => update("board", e.target.value)}
                >
                  <option value="">Select board</option>
                  {boards.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Class</label>
                <select
                  className={selectClass}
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
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {data.status === "Intermediate Student" && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Board</label>
                <select
                  className={selectClass}
                  value={data.board}
                  onChange={(e) => update("board", e.target.value)}
                >
                  <option value="">Select board</option>
                  {boards.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Year</label>
                <select
                  className={selectClass}
                  value={data.studyYear}
                  onChange={(e) => update("studyYear", e.target.value)}
                >
                  <option value="">Select year</option>
                  <option>1st Year (+1)</option>
                  <option>2nd Year (+2)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Stream</label>
                <select
                  className={selectClass}
                  value={data.stream}
                  onChange={(e) => update("stream", e.target.value)}
                >
                  <option value="">Select stream</option>
                  {streams.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {(data.status === "Undergraduate Student" ||
            isPostgraduate ||
            data.status === "Medical Student") && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Course</label>
                <select
                  className={selectClass}
                  value={data.course}
                  onChange={(e) => update("course", e.target.value)}
                >
                  <option value="">Select course</option>
                  {availableCourses.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Current year / level
                </label>
                <select
                  className={selectClass}
                  value={data.studyYear}
                  onChange={(e) => update("studyYear", e.target.value)}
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
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {data.status === "Research Scholar / PhD" && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Research field</label>
                <input
                  className={inputClass}
                  value={data.course}
                  onChange={(e) => update("course", e.target.value)}
                  placeholder="e.g. Artificial Intelligence"
                />
              </div>

              <div>
                <label className={labelClass}>Research stage</label>
                <select
                  className={selectClass}
                  value={data.studyYear}
                  onChange={(e) => update("studyYear", e.target.value)}
                >
                  <option value="">Select stage</option>
                  {[
                    "Coursework",
                    "Research Proposal",
                    "Research in Progress",
                    "Thesis Writing",
                    "Thesis Submitted",
                  ].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {isProfessional && (
            <div className="mt-6 grid gap-4">
              <div>
                <label className={labelClass}>
                  Industry / target industry
                </label>
                <input
                  className={inputClass}
                  value={data.industry}
                  onChange={(e) => update("industry", e.target.value)}
                  placeholder="IT, healthcare, finance, education..."
                />
              </div>

              <div>
                <label className={labelClass}>
                  Job role / profession
                </label>
                <input
                  className={inputClass}
                  value={data.jobRole}
                  onChange={(e) => update("jobRole", e.target.value)}
                  placeholder="Your current or target role"
                />
              </div>

              {data.status !== "Job Seeker" && (
                <div>
                  <label className={labelClass}>Work experience</label>
                  <select
                    className={selectClass}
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
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className={labelClass}>Skills</label>
                <textarea
                  className={inputClass}
                  rows={3}
                  value={data.skills}
                  onChange={(e) => update("skills", e.target.value)}
                  placeholder="Enter skills separated by commas"
                />
              </div>
            </div>
          )}

          {data.status === "Other" && (
            <div className="mt-6">
              <label className={labelClass}>
                Describe your current status
              </label>
              <textarea
                className={inputClass}
                rows={3}
                value={data.additionalInfo}
                onChange={(e) =>
                  update("additionalInfo", e.target.value)
                }
              />
            </div>
          )}
        </section>
      );
    }

       if (step === 3) {
      return (
        <section>
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
            <Target size={27} />
          </div>

          <h2 className="text-2xl font-bold sm:text-3xl">
            What do you want to achieve?
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Select subjects and goals that matter to you. You can change them later.
          </p>

          {(isStudent || data.status === "Research Scholar / PhD") && (
            <div className="mt-7">
              <label className={labelClass}>
                Subjects / areas of study
              </label>

              <div className="grid gap-2 sm:grid-cols-2">
                {availableSubjects.map((subject) => (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => toggle("subjects", subject)}
                    className={`rounded-lg border p-3 text-left text-sm ${
                      data.subjects.includes(subject)
                        ? "border-violet-400 bg-violet-500/15 text-white"
                        : "border-white/10 text-slate-300"
                    }`}
                  >
                    {subject}

                    {data.subjects.includes(subject) && (
                      <Check className="float-right" size={17} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8">
            <label className={labelClass}>Primary goals *</label>

            <div className="grid gap-2 sm:grid-cols-2">
              {goals.map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => toggle("goal", goal)}
                  className={`rounded-lg border p-3 text-left text-sm ${
                    data.goal.includes(goal)
                      ? "border-cyan-400 bg-cyan-500/10 text-white"
                      : "border-white/10 text-slate-300"
                  }`}
                >
                  {goal}

                  {data.goal.includes(goal) && (
                    <Check
                      className="float-right text-cyan-300"
                      size={17}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-7">
            <label className={labelClass}>
              Target completion date (optional)
            </label>

            <input
              className={inputClass}
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={data.targetDate}
              onChange={(e) => update("targetDate", e.target.value)}
            />
          </div>
        </section>
      );
    }

    return (
      <section>
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300">
          <BrainCircuit size={27} />
        </div>

        <h2 className="text-2xl font-bold sm:text-3xl">
          Your personal preferences
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          Help us make your plans realistic and suitable for your routine.
        </p>

        <div className="mt-7 grid gap-5">
          <div>
            <label className={labelClass}>Challenges you face</label>

            <div className="grid gap-2 sm:grid-cols-2">
              {challenges.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => toggle("challenges", v)}
                  className={`rounded-lg border p-3 text-left text-sm ${
                    data.challenges.includes(v)
                      ? "border-red-400 bg-red-500/10 text-white"
                      : "border-white/10 text-slate-300"
                  }`}
                >
                  {v}

                  {data.challenges.includes(v) && (
                    <Check className="float-right" size={17} />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelClass}>
              Available time per day
            </label>

            <select
              className={selectClass}
              value={data.dailyHours}
              onChange={(e) => update("dailyHours", e.target.value)}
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
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>
              Most productive time
            </label>

            <select
              className={selectClass}
              value={data.routine}
              onChange={(e) => update("routine", e.target.value)}
            >
              <option value="">Select preferred time</option>
              {[
                "Early Morning",
                "Morning",
                "Afternoon",
                "Evening",
                "Night",
                "Flexible",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>
              Your strengths (optional)
            </label>

            <textarea
              className={inputClass}
              rows={3}
              value={data.strengths}
              onChange={(e) => update("strengths", e.target.value)}
              placeholder="Problem solving, creativity, communication..."
            />
          </div>

          <div>
            <label className={labelClass}>
              Areas to improve (optional)
            </label>

            <textarea
              className={inputClass}
              rows={3}
              value={data.weaknesses}
              onChange={(e) => update("weaknesses", e.target.value)}
              placeholder="Time management, consistency, technical skills..."
            />
          </div>

          <div>
            <label className={labelClass}>
              Preferred learning style
            </label>

            <select
              className={selectClass}
              value={data.learningStyle}
              onChange={(e) =>
                update("learningStyle", e.target.value)
              }
            >
              <option value="">Select learning style</option>
              {learningStyles.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>
              Anything else? (optional)
            </label>

            <textarea
              className={inputClass}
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
    isSchool,
    isPostgraduate,
    isProfessional,
    isStudent,
    availableCourses,
    availableSubjects,
  ]);

  return (
    <main className="min-h-screen bg-[#080b18] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
              <Clock3 size={22} />
            </div>

            <div>
              <p className="font-bold tracking-wide">
                ChronoSphere AI
              </p>
              <p className="text-xs text-slate-500">
                Personal Time Machine
              </p>
            </div>
          </div>

          <span className="text-xs text-slate-400">
            Step {step} of 4
          </span>
        </header>

        <div className="mb-6 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        <div className="mb-6 grid grid-cols-4 gap-2">
          {steps.map((item, index) => {
            const Icon = item.icon;
            const active = step === index + 1;
            const done = step > index + 1;

            return (
              <div
                key={item.title}
                className={`flex flex-col items-center gap-2 text-center text-[11px] sm:text-xs ${
                  active || done
                    ? "text-violet-200"
                    : "text-slate-600"
                }`}
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                    active
                      ? "border-violet-400 bg-violet-500/20"
                      : done
                        ? "border-cyan-400/40 bg-cyan-500/10"
                        : "border-white/10"
                  }`}
                >
                  {done ? <Check size={17} /> : <Icon size={17} />}
                </div>

                {item.title}
              </div>
            );
          })}
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#111528] p-5 shadow-2xl shadow-black/20 sm:p-9">
          {stepContent}

          {error && (
            <p
              role="alert"
              className="mt-6 rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <div className="mt-9 flex items-center justify-between border-t border-white/10 pt-6">
            <button
              type="button"
              onClick={back}
              disabled={step === 1 || saving}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ArrowLeft size={17} />
              Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={next}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
              >
                Continue
                <ArrowRight size={17} />
              </button>
            ) : (
              <button
                type="button"
                onClick={saveProfile}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                <Sparkles size={17} />
                {saving ? "Saving..." : "Create My Dashboard"}
              </button>
            )}
          </div>
        </div>

        <p className="mt-5 text-center text-xs leading-5 text-slate-500">
          Your profile is saved in this browser for this prototype. You can update it later.
        </p>
      </div>
    </main>
  );
} 
