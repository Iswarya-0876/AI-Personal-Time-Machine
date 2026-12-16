"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  Mail,
  Lock,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

type UserAccount = {
  id: string;
  name: string;
  email?: string;
  mobile?: string;
  password?: string;
  authMethod?: string;
};

type LoginMethod = "password" | "mobile";

export default function LoginPage() {
  const router = useRouter();

  const [method, setMethod] = useState<LoginMethod>("mobile");
  const [step, setStep] = useState<"login" | "verify">("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function getUsers(): UserAccount[] {
    const data = localStorage.getItem("chronosphere-users");
    return data ? JSON.parse(data) : [];
  }

  function handlePasswordLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const users = getUsers();

      const user = users.find(
        (account) =>
          account.email?.toLowerCase() === email.trim().toLowerCase() &&
          account.password === password
      );

      if (!user) {
        setError("Invalid email or password.");
        setLoading(false);
        return;
      }

      loginUser(user);
    } catch {
      setError("Unable to log in. Please try again.");
      setLoading(false);
    }
  }

  function handleMobileLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!/^\d{10}$/.test(mobile)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    try {
      const users = getUsers();

      const user = users.find(
        (account) => account.mobile === mobile.trim()
      );

      if (!user) {
        setError("No account found with this mobile number.");
        return;
      }

      setStep("verify");
      setSuccess("Demo OTP generated. Use 123456 to continue.");
    } catch {
      setError("Unable to verify your account.");
    }
  }

  function verifyMobileOTP(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (otp !== "123456") {
      setError("Incorrect OTP. Please enter 123456.");
      return;
    }

    try {
      const users = getUsers();

      const user = users.find(
        (account) => account.mobile === mobile.trim()
      );

      if (!user) {
        setError("Account not found. Please try again.");
        setStep("login");
        return;
      }

      loginUser(user);
    } catch {
      setError("Unable to complete login.");
    }
  }

  function loginUser(user: UserAccount) {
    const currentUser = {
      id: user.id,
      name: user.name,
      email: user.email || "",
      mobile: user.mobile || "",
    };

    localStorage.setItem(
      "chronosphere-current-user",
      JSON.stringify(currentUser)
    );

    setSuccess("Login successful! Redirecting...");
    setLoading(false);

    const onboardingComplete = localStorage.getItem(
      "chronosphere-onboarding-complete"
    );

    setTimeout(() => {
      if (onboardingComplete === "true") {
        router.push("/dashboard");
      } else {
        router.push("/onboarding");
      }
    }, 800);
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
              Sign in to continue your journey.
            </p>
          </div>

          {step === "login" && (
            <>
              <div className="mb-7 grid grid-cols-2 gap-2 rounded-xl bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMethod("mobile");
                    setError("");
                    setSuccess("");
                  }}
                  className={`rounded-lg py-3 text-sm font-semibold ${
                    method === "mobile"
                      ? "bg-violet-600 text-white"
                      : "text-slate-400"
                  }`}
                >
                  <Phone size={16} className="mr-2 inline" />
                  Mobile OTP
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMethod("password");
                    setError("");
                    setSuccess("");
                  }}
                  className={`rounded-lg py-3 text-sm font-semibold ${
                    method === "password"
                      ? "bg-violet-600 text-white"
                      : "text-slate-400"
                  }`}
                >
                  <Lock size={16} className="mr-2 inline" />
                  Password
                </button>
              </div>

              {method === "mobile" ? (
                <form onSubmit={handleMobileLogin} className="space-y-5">
                  <div>
                    <label className="mb-2 block text-sm text-slate-300">
                      Registered Mobile Number
                    </label>

                    <div className="relative">
                      <Phone
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                      />

                      <input
                        type="tel"
                        value={mobile}
                        onChange={(e) =>
                          setMobile(
                            e.target.value.replace(/\D/g, "").slice(0, 10)
                          )
                        }
                        placeholder="Enter your 10-digit mobile number"
                        maxLength={10}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3.5 pl-12 pr-4 text-sm outline-none focus:border-violet-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3.5 font-semibold hover:bg-violet-500"
                  >
                    Continue with OTP
                    <ArrowRight size={18} />
                  </button>
                </form>
              ) : (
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
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3.5 pl-12 pr-4 text-sm outline-none focus:border-violet-500"
                      />
                    </div>
                  </div>

                                    <div>
                    <div className="mb-2 flex justify-between">
                      <label className="text-sm text-slate-300">
                        Password
                      </label>

                      <Link
                        href="/forgot-password"
                        className="text-xs text-violet-400"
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
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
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
              )}
            </>
          )}

          {step === "verify" && (
            <form onSubmit={verifyMobileOTP} className="space-y-5">
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
                  <ShieldCheck size={28} />
                </div>

                <h3 className="text-xl font-bold">Verify Your Mobile</h3>

                <p className="mt-2 text-sm text-slate-400">
                  Mobile number: {mobile}
                </p>
              </div>

              <div className="rounded-xl border border-violet-500/20 bg-violet-500/10 p-4 text-sm text-violet-300">
                Demo OTP: <strong>123456</strong>
                <p className="mt-1 text-xs text-slate-400">
                  No real SMS will be sent.
                </p>
              </div>

              <input
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                maxLength={6}
                inputMode="numeric"
                placeholder="Enter 6-digit OTP"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-4 text-center text-xl tracking-[10px] outline-none focus:border-violet-500"
              />

              <button
                type="submit"
                className="w-full rounded-xl bg-violet-600 py-3.5 font-semibold hover:bg-violet-500"
              >
                Verify & Sign In
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep("login");
                  setOtp("");
                  setError("");
                  setSuccess("");
                }}
                className="w-full text-sm text-slate-400 hover:text-white"
              >
                Change Mobile Number
              </button>
            </form>
          )}

          {error && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {success && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">
              <CheckCircle2 size={18} />
              {success}
            </div>
          )}

          <div className="mt-7 text-center text-sm text-slate-400">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-violet-400 hover:text-violet-300"
            >
              Create Account
            </Link>
          </div>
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