"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Clock,
  CheckCircle2,
} from "lucide-react";

export default function SignupPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const profile = {
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
      };

      localStorage.setItem(
        "chronosphere-profile",
        JSON.stringify(profile)
      );

      localStorage.setItem(
        "chronosphere-user",
        JSON.stringify(profile)
      );

      localStorage.setItem("chronosphere-authenticated", "true");

      localStorage.removeItem("chronosphere-onboarding-complete");

      router.push("/onboarding");
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#080714] text-white flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 rounded-3xl overflow-hidden border border-white/10 bg-[#100e20] shadow-2xl">

        {/* Left Section */}

        <section className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-violet-950 via-[#17102e] to-[#080714]">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-violet-600 flex items-center justify-center">
                <Clock size={25} />
              </div>

              <span className="text-xl font-bold tracking-wide">
                AI Personal Time Machine
              </span>
            </Link>

            <div className="mt-24">
              <p className="text-violet-300 text-sm font-semibold uppercase tracking-[0.25em]">
                Your journey starts here
              </p>

              <h1 className="text-5xl font-bold leading-tight mt-5">
                Your past.
                <br />
                Your present.
                <br />
                <span className="text-violet-400">Your future.</span>
              </h1>

              <p className="text-gray-400 mt-6 leading-7 max-w-md">
                Build your personal digital space, organize your memories,
                track your progress, and explore your future possibilities
                with AI.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {[
              "Understand your personal journey",
              "Organize memories and important moments",
              "Plan and visualize your future goals",
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <CheckCircle2 className="text-violet-400" size={20} />
                <span className="text-gray-300 text-sm">{item}</span>
              </div>
            ))}
          </div>
        </section>

                {/* Right Section - Signup Form */}

        <section className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-md">

            {/* Mobile Logo */}

            <div className="flex items-center gap-3 mb-10 lg:hidden">
              <div className="w-10 h-10 rounded-xl bg-violet-600 flex items-center justify-center">
                <Clock size={23} />
              </div>

              <span className="font-bold text-lg">
                AI Personal Time Machine
              </span>
            </div>

            {/* Heading */}

            <div className="mb-8">
              <p className="text-violet-400 text-sm font-semibold uppercase tracking-widest">
                Get Started
              </p>

              <h2 className="text-3xl sm:text-4xl font-bold mt-3">
                Create your account
              </h2>

              <p className="text-gray-400 mt-3 text-sm">
                Join us and start building your personal journey.
              </p>
            </div>

            {/* Signup Form */}

            <form onSubmit={handleSignup} className="space-y-5">

              {/* Full Name */}

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Full Name
                </label>

                <div className="relative">
                  <User
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    className="w-full rounded-xl border border-white/10 bg-white/5 py-3.5 pl-12 pr-4 text-white placeholder:text-gray-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>
              </div>

              {/* Email */}

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    autoComplete="email"
                    className="w-full rounded-xl border border-white/10 bg-white/5 py-3.5 pl-12 pr-4 text-white placeholder:text-gray-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>
              </div>

              {/* Password */}

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Password
                </label>

                <div className="relative">
                  <Lock
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-white/10 bg-white/5 py-3.5 pl-12 pr-12 text-white placeholder:text-gray-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                <p className="text-xs text-gray-500 mt-2">
                  Use at least 8 characters.
                </p>
              </div>

              {/* Confirm Password */}

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Confirm Password
                </label>

                <div className="relative">
                  <Lock
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-white/10 bg-white/5 py-3.5 pl-12 pr-12 text-white placeholder:text-gray-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* Error Message */}

              {error && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                  {error}
                </div>
              )}

                            {/* Create Account Button */}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 rounded-xl bg-violet-600 py-4 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Creating Account..." : "Create Account"}

                {!loading && <ArrowRight size={19} />}
              </button>

            </form>

            {/* Login Link */}

            <div className="mt-8 text-center">
              <p className="text-sm text-gray-400">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-violet-400 hover:text-violet-300 transition"
                >
                  Sign In
                </Link>
              </p>
            </div>

            {/* Footer */}

            <p className="text-center text-xs text-gray-600 mt-10">
              © 2026 AI Personal Time Machine. All rights reserved.
            </p>

          </div>
        </section>
      </div>
    </main>
  );
}