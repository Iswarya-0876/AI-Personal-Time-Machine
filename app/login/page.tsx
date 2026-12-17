"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  loginWithPassword,
  setAccessToken,
  syncSessionAndProfile,
} from "@/lib/api";
import { BackendUrlConfig } from "@/components/BackendUrlConfig";
import {
  Sparkles,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handlePasswordLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const result = await loginWithPassword(email.trim(), password);
      setAccessToken(result.access_token);
      const { onboardingComplete } = await syncSessionAndProfile();
      setSuccess("Login successful! Redirecting...");
      setTimeout(
        () => router.push(onboardingComplete ? "/dashboard" : "/onboarding"),
        400
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to log in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080b18] px-4 py-10 text-white">
      <div className="w-full max-w-xl">
        <Link href="/" className="mb-8 flex justify-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600">
            <Sparkles size={25} />
          </div>

          <div>
            <h1 className="text-xl font-bold sm:text-2xl">
              AI Personal Time Machine
            </h1>
            <p className="text-xs text-slate-400">
              Your Personal AI Companion
            </p>
          </div>
        </Link>

        <div className="rounded-3xl border border-slate-800 bg-[#111629] p-8 shadow-2xl sm:p-12">
          <div className="mb-7 text-center">
            <h2 className="text-4xl font-bold">Welcome Back</h2>
            <p className="mt-2 text-sm text-slate-400">
              Sign in with your registered email and password.
            </p>
          </div>

          <form onSubmit={handlePasswordLogin} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Email Address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3.5 pl-12 pr-4 text-sm outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex justify-between">
                <label className="text-sm text-slate-300">Password</label>

                <Link
                  href="/forgot-password"
                  className="text-xs text-violet-400 hover:text-violet-300"
                >
                  Forgot Password?
                </Link>
              </div>

              <div className="relative">
                <Lock
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3.5 pl-12 pr-12 text-sm outline-none focus:border-violet-500"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3.5 font-semibold hover:bg-violet-500 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
            >
              <AlertCircle size={18} className="shrink-0" />
              {error}
            </div>
          )}

          {success && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">
              <CheckCircle2 size={18} className="shrink-0" />
              {success}
            </div>
          )}

          <div className="mt-7 text-center text-sm text-slate-400">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-violet-400 hover:text-violet-300"
            >
              Create Account
            </Link>
          </div>

          <BackendUrlConfig compact />
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Your journey towards a better future starts here.
        </p>

        <div className="mt-5 text-center">
          <Link href="/" className="text-xs text-slate-500 hover:text-white">
            ← Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
