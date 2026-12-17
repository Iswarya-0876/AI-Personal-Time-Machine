"use client";

import { useRouter } from "next/navigation";
import { useTheme } from "../providers";
import { BackendUrlConfig } from "@/components/BackendUrlConfig";
import {
  ArrowLeft,
  Sun,
  Moon,
  Monitor,
  Palette,
  Check,
  Settings,
} from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-6 text-[var(--foreground)] transition-colors duration-200 md:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-8 flex items-center gap-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-xl border border-gray-500/20 p-3 transition hover:bg-gray-500/10"
            aria-label="Go back"
          >
            <ArrowLeft size={20} />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <Settings size={23} className="text-cyan-500" />
              <h1 className="text-2xl font-bold md:text-3xl">
                Settings
              </h1>
            </div>

            <p className="mt-1 text-sm opacity-60">
              Customize your AI Personal Time Machine experience.
            </p>
          </div>
        </div>

        {/* Appearance */}
        <section className="mb-6 rounded-2xl border border-gray-500/20 bg-gray-500/5 p-5 md:p-7">

          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-500">
              <Palette size={23} />
            </div>

            <div>
              <h2 className="text-xl font-semibold">
                Appearance
              </h2>
              <p className="mt-1 text-sm opacity-60">
                Choose how your application looks.
              </p>
            </div>
          </div>

          <h3 className="mb-4 text-sm font-medium opacity-80">
            Select Theme
          </h3>

          <div className="grid gap-4 md:grid-cols-2">

            {/* Light Mode */}
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`relative rounded-2xl border-2 p-5 text-left transition ${
                theme === "light"
                  ? "border-cyan-500 bg-cyan-500/10"
                  : "border-gray-500/20 hover:border-cyan-500/50"
              }`}
            >
              {theme === "light" && (
                <span className="absolute right-4 top-4 rounded-full bg-cyan-500 p-1 text-white">
                  <Check size={15} />
                </span>
              )}

              <div className="mb-4 inline-flex rounded-xl bg-amber-400/15 p-3 text-amber-500">
                <Sun size={25} />
              </div>

              <h3 className="text-lg font-semibold">
                Light Mode
              </h3>

              <p className="mt-1 text-sm opacity-60">
                Clean and bright appearance.
              </p>

              <div className="mt-5 overflow-hidden rounded-xl border border-gray-300 bg-white p-3">
                <div className="mb-3 h-3 w-20 rounded bg-gray-200" />
                <div className="grid grid-cols-3 gap-2">
                  <div className="h-12 rounded-lg bg-gray-100" />
                  <div className="h-12 rounded-lg bg-gray-100" />
                  <div className="h-12 rounded-lg bg-gray-100" />
                </div>
                <div className="mt-3 h-2 w-full rounded bg-gray-100" />
              </div>

              <p className="mt-4 text-sm font-medium text-cyan-500">
                {theme === "light" ? "Currently Active" : "Select Light Mode"}
              </p>
            </button>

            {/* Dark Mode */}
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`relative rounded-2xl border-2 p-5 text-left transition ${
                theme === "dark"
                  ? "border-cyan-500 bg-cyan-500/10"
                  : "border-gray-500/20 hover:border-cyan-500/50"
              }`}
            >
              {theme === "dark" && (
                <span className="absolute right-4 top-4 rounded-full bg-cyan-500 p-1 text-white">
                  <Check size={15} />
                </span>
              )}

              <div className="mb-4 inline-flex rounded-xl bg-indigo-400/15 p-3 text-indigo-400">
                <Moon size={25} />
              </div>

              <h3 className="text-lg font-semibold">
                Dark Mode
              </h3>

              <p className="mt-1 text-sm opacity-60">
                Comfortable dark appearance.
              </p>

              <div className="mt-5 overflow-hidden rounded-xl border border-slate-700 bg-[#080d1b] p-3">
                <div className="mb-3 h-3 w-20 rounded bg-slate-700" />
                <div className="grid grid-cols-3 gap-2">
                  <div className="h-12 rounded-lg bg-slate-800" />
                  <div className="h-12 rounded-lg bg-slate-800" />
                  <div className="h-12 rounded-lg bg-slate-800" />
                </div>
                <div className="mt-3 h-2 w-full rounded bg-slate-800" />
              </div>

              <p className="mt-4 text-sm font-medium text-cyan-500">
                {theme === "dark" ? "Currently Active" : "Select Dark Mode"}
              </p>
            </button>
          </div>

          <div className="mt-6 rounded-xl border border-gray-500/20 bg-gray-500/5 p-4">
            <div className="flex items-center gap-3">
              <Monitor size={20} className="text-cyan-500" />

              <div>
                <p className="text-sm font-medium">
                  Theme Preference
                </p>
                <p className="mt-1 text-sm opacity-60">
                  Your selected theme is automatically saved and restored when you reopen the application.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Backend Configuration */}
        <BackendUrlConfig />

        {/* Application Information */}
        <section className="rounded-2xl border border-gray-500/20 bg-gray-500/5 p-5 md:p-7">
          <h2 className="text-lg font-semibold">
            Application Information
          </h2>

          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="opacity-60">Application</span>
              <span className="font-medium">
                AI Personal Time Machine
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="opacity-60">Version</span>
              <span className="font-medium">1.0.0</span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="opacity-60">Current Theme</span>
              <span className="font-medium capitalize text-cyan-500">
                {theme}
              </span>
            </div>
          </div>
        </section>

      </div>
    </main>
  );
}