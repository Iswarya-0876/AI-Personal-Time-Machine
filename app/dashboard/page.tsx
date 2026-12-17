"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Clock,
  User,
  Target,
  GraduationCap,
  BriefcaseBusiness,
  BrainCircuit,
  BookOpen,
  CalendarDays,
  LogOut,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Circle,
  LayoutDashboard,
  Bot,
  BarChart3,
  Lightbulb,
  ClipboardList,
  FileText,
  StickyNote,
  Layers,
  Mic,
  Menu,
  X,
  Settings,
  ChevronRight,
  Database,
  History,
  Telescope,
} from "lucide-react";

type Profile = {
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

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Goals", href: "/goals", icon: Target },
  { name: "Planner", href: "/planner", icon: CalendarDays },
  { name: "AI Assistant", href: "/assistant", icon: Bot },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "AI Insights", href: "/insights", icon: Lightbulb },
  { name: "Learning", href: "/learning", icon: BookOpen },
  { name: "Quiz", href: "/quiz", icon: ClipboardList },
  { name: "Documents", href: "/documents", icon: FileText },
  { name: "Notes", href: "/notes", icon: StickyNote },
  { name: "Flashcards", href: "/flashcards", icon: Layers },
  { name: "Career", href: "/career", icon: BriefcaseBusiness },
  { name: "Interview", href: "/interview", icon: Mic },
  { name: "Memory Management", href: "/memory", icon: Database },
  { name: "Historical Timeline", href: "/timeline", icon: History },
  {
    name: "Future Scenario Simulation",
    href: "/future-simulation",
    icon: Telescope,
  },
  { name: "Profile", href: "/profile", icon: User },
];

export default function DashboardPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem("chronosphere-profile");
      const completed = localStorage.getItem(
        "chronosphere-onboarding-complete"
      );

      if (!savedProfile || completed !== "true") {
        router.replace("/onboarding");
        return;
      }

      // Hydrate profile from LocalStorage on initial page load.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProfile(JSON.parse(savedProfile));
    } catch {
      router.replace("/onboarding");
    } finally {
      setLoading(false);
    }
  }, [router]);

  const logout = () => {
    localStorage.removeItem("chronosphere-current-user");
    router.push("/login");
  };

  if (loading || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--background)] text-[var(--foreground)]">
        <div className="text-center">
          <Sparkles
            className="mx-auto mb-4 animate-pulse text-violet-400"
            size={32}
          />
          <p className="text-sm text-[var(--muted)]">
            Preparing your personal dashboard...
          </p>
        </div>
      </main>
    );
  }

  const isStudent = [
    "School Student",
    "Intermediate Student",
    "Undergraduate Student",
    "Postgraduate Student",
    "Medical Student",
    "Research Scholar / PhD",
  ].includes(profile.status);

  const information = [
    {
      label: "Current Status",
      value: profile.status,
      icon: User,
    },
    {
      label: isStudent ? "Education / Course" : "Profession",
      value:
        profile.course ||
        profile.jobRole ||
        profile.stream ||
        "Not provided",
      icon: GraduationCap,
    },
    {
      label: "Current Level",
      value:
        profile.studyYear ||
        profile.educationLevel ||
        profile.experience ||
        "Not provided",
      icon: BriefcaseBusiness,
    },
    {
      label: "Daily Available Time",
      value: profile.dailyHours || "Not provided",
      icon: Clock,
    },
  ];

    const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="border-b border-[var(--border)] px-5 py-6">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-500">
            <Clock size={24} />
          </div>

          <div>
            <h1 className="text-sm font-bold leading-5 text-[var(--foreground)]">
              AI Personal
              <br />
              Time Machine
            </h1>
            <p className="mt-1 text-[10px] text-[var(--muted)]">
              Your intelligent workspace
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">
          Main Menu
        </p>

        <nav className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`group flex items-center justify-between rounded-xl border px-3 py-3 text-sm transition-all ${
                  active
                    ? "border-violet-400/20 bg-violet-500/15 font-semibold text-violet-600 dark:text-violet-300"
                    : "border-transparent text-[var(--muted)] hover:bg-[var(--card-secondary)] hover:text-[var(--foreground)]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    size={18}
                    className={
                      active
                        ? "text-violet-500"
                        : "text-[var(--muted)] group-hover:text-violet-500"
                    }
                  />
                  {item.name}
                </span>

                {active && (
                  <ChevronRight
                    size={15}
                    className="text-violet-500"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile and Logout */}
      <div className="border-t border-[var(--border)] p-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-[var(--card-secondary)] p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-sm font-bold text-violet-500">
            {profile.fullName?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--foreground)]">
              {profile.fullName}
            </p>
            <p className="text-xs text-[var(--muted)]">
              Personal Workspace
            </p>
          </div>
        </div>

        <button
          onClick={() => router.push("/profile")}
          className="mb-2 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[var(--muted)] transition hover:bg-[var(--card-secondary)] hover:text-[var(--foreground)]"
        >
          <Settings size={17} />
          Settings
        </button>

        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-500 transition hover:bg-red-500/10"
        >
          <LogOut size={17} />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-[var(--border)] bg-[var(--card)] lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border)] bg-[var(--background)]/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 text-violet-500">
            <Clock size={20} />
          </div>

          <div>
            <p className="text-sm font-bold">
              AI Personal Time Machine
            </p>
            <p className="text-[10px] text-[var(--muted)]">
              Your AI Workspace
            </p>
          </div>
        </Link>

        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="rounded-lg border border-[var(--border)] p-2 text-[var(--foreground)]"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      {/* Mobile Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
          />

          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-[var(--border)] bg-[var(--card)]">
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-end px-4 pt-4">
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--card-secondary)]"
                  aria-label="Close menu"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="min-h-0 flex-1">
                {renderSidebarContent()}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Dashboard Area */}
      <div className="min-h-screen lg:ml-64">
      
              {/* Desktop Top Header */}
        <header className="sticky top-0 z-20 hidden items-center justify-between border-b border-[var(--border)] bg-[var(--background)]/95 px-8 py-4 backdrop-blur lg:flex">
          <div>
            <h2 className="font-semibold text-[var(--foreground)]">
              Dashboard
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Your personal productivity overview
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-[var(--muted)]">
              Welcome, {profile.fullName}
            </span>

            <button
              onClick={() => router.push("/profile")}
              className="rounded-lg border border-[var(--border)] p-2 text-[var(--foreground)] transition hover:bg-[var(--card-secondary)]"
              title="Profile settings"
            >
              <Settings size={19} />
            </button>

            <button
              onClick={logout}
              className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--muted)] transition hover:bg-[var(--card-secondary)]"
            >
              <LogOut size={17} />
              Logout
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
          {/* Welcome */}
          <section className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-violet-950/80 via-[#17152f] to-[#102333] p-7 text-white sm:p-10">
            <div className="relative z-10 max-w-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-400/10 px-4 py-2 text-xs text-violet-200">
                <Sparkles size={15} />
                Your personalized AI workspace
              </div>

              <h2 className="text-3xl font-bold sm:text-4xl">
                Welcome back, {profile.fullName}!
              </h2>

              <p className="mt-4 text-sm leading-7 text-slate-300">
                Your AI Personal Time Machine journey starts here. Explore
                your goals, understand your current position and plan your
                next steps.
              </p>

              <button
                onClick={() => router.push("/profile")}
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold transition hover:bg-violet-500"
              >
                View My Profile
                <ArrowRight size={17} />
              </button>
            </div>

            <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border border-violet-300/10" />
            <div className="pointer-events-none absolute -right-5 -top-9 h-52 w-52 rounded-full border border-cyan-300/10" />
          </section>

          {/* Profile Overview */}
          <section className="mt-10">
            <div className="mb-5">
              <h2 className="text-xl font-bold text-[var(--foreground)]">
                Your Personal Overview
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Information collected during your onboarding.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {information.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5"
                  >
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                      <Icon size={20} />
                    </div>

                    <p className="text-xs text-[var(--muted)]">
                      {item.label}
                    </p>

                    <p className="mt-2 break-words font-semibold text-[var(--foreground)]">
                      {item.value}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Personal Digital Twin */}
          <section className="mt-10">
            <div className="mb-5">
              <h2 className="text-xl font-bold">
                Your Personal Digital Twin
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                A personalized snapshot of your learning, goals and development.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-500/15 to-cyan-500/10 p-6 lg:col-span-2">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/20 text-2xl font-bold text-violet-500">
                    {profile.fullName?.charAt(0)?.toUpperCase() || "U"}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">
                      {profile.fullName}
                    </h3>
                    <p className="text-sm text-[var(--muted)]">
                      Personal Digital Twin
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-[var(--card)] p-4">
                    <p className="text-xs text-[var(--muted)]">Primary Goal</p>
                    <p className="mt-2 text-sm font-semibold">
                      {profile.goal?.[0] || "Add your first goal"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[var(--card)] p-4">
                    <p className="text-xs text-[var(--muted)]">Learning Style</p>
                    <p className="mt-2 text-sm font-semibold">
                      {profile.learningStyle || "Not specified"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[var(--card)] p-4">
                    <p className="text-xs text-[var(--muted)]">Key Strengths</p>
                    <p className="mt-2 text-sm font-semibold">
                      {profile.strengths || "Not specified"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[var(--card)] p-4">
                    <p className="text-xs text-[var(--muted)]">Development Areas</p>
                    <p className="mt-2 text-sm font-semibold">
                      {profile.weaknesses || "Not specified"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
                <div className="mb-4 flex items-center gap-2">
                  <Sparkles className="text-violet-500" size={21} />
                  <h3 className="font-bold">Twin Insights</h3>
                </div>

                <div className="space-y-4 text-sm">
                  <div>
                    <p className="text-[var(--muted)]">Goals Defined</p>
                    <p className="mt-1 text-2xl font-bold">
                      {profile.goal?.length || 0}
                    </p>
                  </div>

                  <div>
                    <p className="text-[var(--muted)]">Subjects & Interests</p>
                    <p className="mt-1 text-2xl font-bold">
                      {profile.subjects?.length || 0}
                    </p>
                  </div>

                  <div>
                    <p className="text-[var(--muted)]">Daily Available Time</p>
                    <p className="mt-1 font-semibold">
                      {profile.dailyHours || "Not specified"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

                    {/* Goals */}
          <section className="mt-10">
            <div className="mb-5 flex items-center gap-2">
              <Target className="text-violet-500" size={22} />
              <h2 className="text-xl font-bold text-[var(--foreground)]">
                Your Goals
              </h2>
            </div>

            {profile.goal.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {profile.goal.map((goal) => (
                  <div
                    key={goal}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-5"
                  >
                    <CheckCircle2
                      size={19}
                      className="mt-0.5 shrink-0 text-cyan-500"
                    />
                    <p className="text-sm text-[var(--foreground)]">
                      {goal}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState message="No goals added yet." />
            )}
          </section>

          {/* Subjects */}
          {profile.subjects.length > 0 && (
            <section className="mt-10">
              <div className="mb-5 flex items-center gap-2">
                <BookOpen className="text-cyan-500" size={22} />
                <h2 className="text-xl font-bold text-[var(--foreground)]">
                  Your Subjects & Interests
                </h2>
              </div>

              <div className="flex flex-wrap gap-3">
                {profile.subjects.map((subject) => (
                  <span
                    key={subject}
                    className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-4 py-2 text-sm text-cyan-600 dark:text-cyan-300"
                  >
                    {subject}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Challenges and Learning */}
          <section className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--foreground)]">
                <BrainCircuit className="text-violet-500" size={21} />
                Areas to Improve
              </h2>

              {profile.challenges.length > 0 ? (
                <div className="mt-5 space-y-3">
                  {profile.challenges.map((challenge) => (
                    <div
                      key={challenge}
                      className="flex items-center gap-3 text-sm text-[var(--foreground)]"
                    >
                      <Circle size={9} className="text-violet-500" />
                      {challenge}
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="No challenges selected." />
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--foreground)]">
                <CalendarDays className="text-cyan-500" size={21} />
                Your Learning Preferences
              </h2>

              <div className="mt-5 space-y-4 text-sm">
                <div>
                  <p className="text-[var(--muted)]">Learning Style</p>
                  <p className="mt-1 text-[var(--foreground)]">
                    {profile.learningStyle || "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-[var(--muted)]">Most Productive Time</p>
                  <p className="mt-1 text-[var(--foreground)]">
                    {profile.routine || "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-[var(--muted)]">Target Date</p>
                  <p className="mt-1 text-[var(--foreground)]">
                    {profile.targetDate || "Not specified"}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Progress */}
          <section className="mt-10 rounded-2xl border border-dashed border-violet-500/30 bg-violet-500/[0.05] p-7">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                <Target size={24} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-[var(--foreground)]">
                  Your Progress Journey
                </h2>

                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  Your progress will appear here as you add tasks,
                  complete activities and track your goals. No progress
                  has been assumed or generated.
                </p>

                <button
                  onClick={() => router.push("/goals")}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg border border-violet-500/30 px-4 py-2 text-sm text-violet-600 transition hover:bg-violet-500/10 dark:text-violet-300"
                >
                  Manage Goals
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer className="mt-12 border-t border-[var(--border)] pt-6 text-center text-xs text-[var(--muted)]">
            AI Personal Time Machine · Your journey, your timeline.
          </footer>
        </div>
      </div>
    </main>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <p className="mt-4 rounded-xl border border-dashed border-[var(--border)] p-4 text-sm text-[var(--muted)]">
      {message}
    </p>
  );
}

