import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  Clock3,
  Sparkles,
  Target,
  TrendingUp,
  ShieldCheck,
  GraduationCap,
  BriefcaseBusiness,
  Activity,
  ChartNoAxesCombined,
  Compass,
  ChevronRight,
  Zap,
  Globe,
} from "lucide-react";

const features = [
  {
    icon: Target,
    title: "Personal Goal Planner",
    description:
      "Set meaningful goals, track your progress and turn your ambitions into achievable milestones.",
  },
  {
    icon: BrainCircuit,
    title: "AI Personal Mentor",
    description:
      "Get personalized guidance based on your education, career, interests and individual challenges.",
  },
  {
    icon: TrendingUp,
    title: "Future Scenario Simulator",
    description:
      "Explore different possible futures by understanding how your present decisions may influence tomorrow.",
  },
  {
    icon: Activity,
    title: "Skill Gap Analyzer",
    description:
      "Discover your strengths, identify improvement areas and build a roadmap for continuous growth.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Progress Analytics",
    description:
      "Understand your development through meaningful insights, visual analytics and progress tracking.",
  },
  {
    icon: Clock3,
    title: "Personal Future Timeline",
    description:
      "Visualize your milestones and explore possible career and personal development journeys.",
  },
];

const audiences = [
  { icon: GraduationCap, title: "School Students", detail: "Class 1–10" },
  { icon: GraduationCap, title: "Intermediate Students", detail: "+1 and +2" },
  { icon: BrainCircuit, title: "Engineering Students", detail: "B.Tech, B.E and more" },
  { icon: Activity, title: "Medical Students", detail: "MBBS, BDS, Nursing and more" },
  { icon: Globe, title: "Arts & Commerce", detail: "BA, B.Com, BBA and more" },
  { icon: BriefcaseBusiness, title: "Professionals", detail: "Employees and freelancers" },
  { icon: Compass, title: "Researchers", detail: "PhD and research scholars" },
  { icon: Zap, title: "Entrepreneurs", detail: "Founders and business owners" },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#080b18] text-white">
      {/* Background decoration */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />
        <div className="absolute -right-40 top-80 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />
      </div>

      {/* Navigation */}
      <header className="relative z-10 border-b border-white/[0.08]">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-400">
              <Clock3 size={24} className="text-white" />
            </div>

            <div>
              <h1 className="text-sm font-bold tracking-wide sm:text-base">
                AI Personal Time Machine
              </h1>
              <p className="text-[10px] tracking-[2px] text-slate-400">
                YOUR PERSONAL AI COMPANION
              </p>
            </div>
          </Link>

          <div className="hidden items-center gap-9 text-sm text-slate-300 md:flex">
            <a href="#features" className="transition hover:text-violet-400">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-violet-400">
              How It Works
            </a>
            <a href="#who-can-use" className="transition hover:text-violet-400">
              Who Can Use
            </a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden rounded-lg px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:text-white sm:block"
            >
              Log In
            </Link>

            <Link
              href="/register"
              className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold transition hover:bg-violet-500"
            >
              Get Started <ArrowRight size={16} />
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-16 px-6 py-24 lg:grid-cols-2 lg:px-10 lg:py-32">
        <div>
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-2 text-sm text-violet-300">
            <Sparkles size={16} />
            Your Personal AI-Powered Future Companion
          </div>

          <h2 className="max-w-3xl text-5xl font-bold leading-[1.15] tracking-tight sm:text-6xl lg:text-7xl">
            Your Future
            <br />
            Starts With
            <br />
            <span className="bg-gradient-to-r from-violet-400 via-purple-300 to-cyan-300 bg-clip-text text-transparent">
              Today&apos;s Choices.
            </span>
          </h2>

          <p className="mt-8 max-w-xl text-lg leading-8 text-slate-400">
            Discover your potential, understand your progress and explore
            possible future paths with AI Personal Time Machine — your
            personalized digital companion for life, learning and career growth.
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/register"
              className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-7 py-4 font-semibold shadow-lg shadow-violet-900/30 transition hover:-translate-y-1 hover:shadow-violet-900/50"
            >
              Start Your Journey <ArrowRight size={19} />
            </Link>

            <a
              href="#features"
              className="flex items-center gap-2 rounded-xl border border-white/15 px-7 py-4 font-semibold text-slate-200 transition hover:border-violet-400/50 hover:bg-white/5"
            >
              Explore Features <ChevronRight size={18} />
            </a>
          </div>

          <div className="mt-12 flex flex-wrap gap-7 text-sm text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-emerald-400" />
              Personalized Experience
            </div>
            <div className="flex items-center gap-2">
              <BrainCircuit size={17} className="text-violet-400" />
              AI-Powered Insights
            </div>
          </div>
        </div>

        {/* Future Visualization */}
        <div className="relative mx-auto flex w-full max-w-lg items-center justify-center">
          <div className="absolute h-80 w-80 rounded-full bg-violet-600/20 blur-[100px]" />

          <div className="relative w-full rounded-[32px] border border-white/10 bg-gradient-to-br from-white/[0.09] to-white/[0.02] p-7 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Your Personal Journey</p>
                <h3 className="mt-1 text-xl font-semibold">Explore Your Future</h3>
              </div>

              <div className="rounded-xl bg-violet-500/15 p-3 text-violet-300">
                <Sparkles size={23} />
              </div>
            </div>

            <div className="relative my-12 flex items-center justify-center">
              <div className="absolute h-64 w-64 rounded-full border border-violet-400/20" />
              <div className="absolute h-48 w-48 rounded-full border border-cyan-400/20" />
              <div className="absolute h-32 w-32 rounded-full border border-violet-300/30" />

              <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 shadow-[0_0_60px_rgba(139,92,246,0.4)]">
                <Clock3 size={42} />
              </div>

              <div className="absolute right-8 top-2 rounded-xl border border-white/10 bg-[#17172c] p-3 shadow-xl">
                <Target className="text-cyan-300" size={21} />
              </div>

              <div className="absolute bottom-2 left-7 rounded-xl border border-white/10 bg-[#17172c] p-3 shadow-xl">
                <TrendingUp className="text-violet-300" size={21} />
              </div>

              <div className="absolute bottom-0 right-12 rounded-xl border border-white/10 bg-[#17172c] p-3 shadow-xl">
                <BrainCircuit className="text-emerald-300" size={21} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Your Present", value: "Understand" },
                { label: "Your Journey", value: "Improve" },
                { label: "Your Future", value: "Explore" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.04] p-3 text-center"
                >
                  <p className="text-xs text-slate-500">{item.label}</p>
                  <p className="mt-2 text-sm font-semibold text-violet-300">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-6 text-center text-xs text-slate-500">
              Explore possibilities. Make informed decisions.
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="relative z-10 border-t border-white/[0.06] bg-white/[0.015] px-6 py-24 lg:px-10"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[4px] text-violet-400">
              Powerful Capabilities
            </p>

            <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Everything You Need to
              <span className="block text-violet-400">Shape Your Future</span>
            </h2>

            <p className="mt-6 leading-7 text-slate-400">
              A unified platform that helps you understand yourself, track
              your development and explore future possibilities.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-white/[0.08] bg-white/[0.035] p-7 transition duration-300 hover:-translate-y-2 hover:border-violet-400/30 hover:bg-violet-500/[0.06]"
                >
                  <div className="mb-6 flex h-13 w-13 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 transition group-hover:bg-violet-500/25">
                    <Icon size={27} />
                  </div>

                  <h3 className="text-xl font-semibold">{feature.title}</h3>

                  <p className="mt-4 text-sm leading-7 text-slate-400">
                    {feature.description}
                  </p>

                  <div className="mt-6 flex items-center gap-2 text-sm font-medium text-violet-400">
                    Explore capability <ArrowRight size={15} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Who Can Use */}
      <section id="who-can-use" className="relative z-10 px-6 py-24 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 text-center">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[4px] text-cyan-400">
              Built For Everyone
            </p>

            <h2 className="text-4xl font-bold sm:text-5xl">
              One Platform.
              <span className="block text-cyan-300">
                Every Individual Journey.
              </span>
            </h2>

            <p className="mx-auto mt-5 max-w-2xl leading-7 text-slate-400">
              Whether you are learning, building a career, conducting research
              or running a business, your experience adapts to your goals.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {audiences.map((audience) => {
              const Icon = audience.icon;

              return (
                <div
                  key={audience.title}
                  className="flex items-center gap-4 rounded-xl border border-white/[0.08] bg-white/[0.035] p-5 transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.04]"
                >
                  <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
                    <Icon size={23} />
                  </div>

                  <div>
                    <h3 className="font-semibold">{audience.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {audience.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="relative z-10 border-y border-white/[0.06] bg-white/[0.02] px-6 py-24 lg:px-10"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-16 text-center">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[4px] text-violet-400">
              Simple Process
            </p>

            <h2 className="text-4xl font-bold sm:text-5xl">
              Your Journey Begins Here
            </h2>
          </div>

          <div className="grid gap-10 md:grid-cols-4">
            {[
              {
                number: "01",
                title: "Create Your Profile",
                description:
                  "Tell us about your background, education, profession and interests.",
              },
              {
                number: "02",
                title: "Set Your Goals",
                description:
                  "Select your ambitions, priorities, challenges and personal requirements.",
              },
              {
                number: "03",
                title: "Discover Your Insights",
                description:
                  "Explore your progress, skills, strengths and possible improvement areas.",
              },
              {
                number: "04",
                title: "Explore Your Future",
                description:
                  "Simulate different scenarios and make more informed decisions.",
              },
            ].map((step) => (
              <div key={step.number} className="relative">
                <p className="text-5xl font-bold text-violet-500/30">
                  {step.number}
                </p>
                <h3 className="mt-5 text-xl font-semibold">{step.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-400">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call To Action */}
      <section className="relative z-10 px-6 py-24 lg:px-10">
        <div className="mx-auto max-w-5xl rounded-3xl border border-violet-400/20 bg-gradient-to-br from-violet-600/20 via-indigo-600/10 to-cyan-500/10 px-7 py-16 text-center sm:px-16">
          <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300">
            <Sparkles size={32} />
          </div>

          <h2 className="text-4xl font-bold sm:text-5xl">
            Your Future Is a Journey.
            <span className="mt-2 block text-violet-300">
              Start Exploring It Today.
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl leading-7 text-slate-400">
            Understand where you are, decide where you want to go and explore
            the possibilities that lie ahead.
          </p>

          <Link
            href="/signup"
            className="mx-auto mt-9 inline-flex items-center gap-3 rounded-xl bg-violet-600 px-8 py-4 font-semibold transition hover:bg-violet-500"
          >
            Create Your Free Profile <ArrowRight size={19} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.08] px-6 py-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div>
            <h3 className="font-bold">AI Personal Time Machine</h3>
            <p className="mt-1 text-xs text-slate-500">
              Your Life. Your Goals. Your Future.
            </p>
          </div>

          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} AI Personal Time Machine. All rights reserved.
          </p>

          <p className="text-xs text-slate-500">
            Explore possibilities, not guaranteed predictions.
          </p>
        </div>
      </footer>
    </main>
  );
}
