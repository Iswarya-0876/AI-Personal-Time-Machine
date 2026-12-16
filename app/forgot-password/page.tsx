"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

type UserAccount = {
  id: string;
  name: string;
  email: string;
  password?: string;
  mobile?: string;
};

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim() || !newPassword || !confirmPassword) {
      setError("Please complete all fields.");
      return;
    }

    if (newPassword.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      const usersRaw = localStorage.getItem("chronosphere-users");

      if (!usersRaw) {
        setError("No registered accounts were found.");
        return;
      }

      const users: UserAccount[] = JSON.parse(usersRaw);

      const userIndex = users.findIndex(
        (user) =>
          user.email?.toLowerCase() === email.trim().toLowerCase()
      );

      if (userIndex === -1) {
        setError("No account found with this email address.");
        return;
      }

      // Update the existing account password.
      users[userIndex] = {
        ...users[userIndex],
        password: newPassword,
      };

      localStorage.setItem(
        "chronosphere-users",
        JSON.stringify(users)
      );

      // Update the current session if this account is logged in.
      const currentUserRaw = localStorage.getItem(
        "chronosphere-current-user"
      );

      if (currentUserRaw) {
        const currentUser: UserAccount = JSON.parse(currentUserRaw);

        if (
          currentUser.email?.toLowerCase() ===
          email.trim().toLowerCase()
        ) {
          currentUser.password = newPassword;

          localStorage.setItem(
            "chronosphere-current-user",
            JSON.stringify(currentUser)
          );
        }
      }

      setSuccess("Password reset successfully! Redirecting to login...");

      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch {
      setError("Unable to reset password. Please try again.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080b18] px-4 py-10 text-white">

      <div className="w-full max-w-md">

        <Link
          href="/"
          className="mb-8 flex items-center justify-center gap-3"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600">
            <Sparkles size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">
              ChronoSphere AI
            </h1>
            <p className="text-xs text-slate-400">
              Your Personal Time Machine
            </p>
          </div>
        </Link>

        <div className="rounded-3xl border border-slate-800 bg-[#111629] p-6 shadow-2xl sm:p-9">

          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
              <Lock size={26} />
            </div>

            <h2 className="text-2xl font-bold">
              Forgot Password?
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Enter your registered email and create a new password.
            </p>
          </div>

          <form onSubmit={handleReset} className="space-y-5">

            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Registered Email
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3.5 pl-12 pr-4 text-sm outline-none focus:border-violet-500"
                />
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                New Password
              </label>

              <div className="relative">
                <Lock
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3.5 pl-12 pr-12 text-sm outline-none focus:border-violet-500"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Confirm New Password
              </label>

              <div className="relative">
                <Lock
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3.5 pl-12 pr-12 text-sm outline-none focus:border-violet-500"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            {/* Success */}
            {success && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">
                <CheckCircle2 size={18} />
                {success}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-violet-600 py-3.5 text-sm font-semibold transition hover:bg-violet-500"
            >
              Reset Password
            </button>
          </form>

          <div className="mt-7 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300"
            >
              <ArrowLeft size={16} />
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}