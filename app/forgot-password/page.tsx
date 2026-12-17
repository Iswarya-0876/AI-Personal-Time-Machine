"use client";

import Link from "next/link";
import { ArrowLeft, Lock, Mail, Sparkles } from "lucide-react";

export default function ForgotPasswordPage() {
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
            <h1 className="text-xl font-bold sm:text-2xl">
              AI Personal Time Machine
            </h1>
            <p className="text-xs text-slate-400">
              Your Personal AI Companion
            </p>
          </div>
        </Link>

        <div className="rounded-3xl border border-slate-800 bg-[#111629] p-6 shadow-2xl sm:p-9">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
              <Lock size={26} />
            </div>
            <h2 className="text-2xl font-bold">Password Recovery</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Account credentials are stored securely in PostgreSQL using
              Argon2 hashing. Automated email password-reset delivery is not
              configured on this deployment.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-300">
            <div className="flex items-start gap-3">
              <Mail size={18} className="mt-0.5 shrink-0 text-cyan-400" />
              <p className="leading-6">
                If you are signed in and want to update your password, or if
                you need a new account for testing, you can sign in with your
                existing email or create a new account.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/login"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
            >
              <ArrowLeft size={16} />
              Back to Sign In
            </Link>
            <Link
              href="/register"
              className="flex w-full items-center justify-center rounded-xl border border-slate-700 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Create a New Account
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
