"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest, loginWithPassword, setAccessToken, syncSessionAndProfile } from "@/lib/api";
import { BackendUrlConfig } from "@/components/BackendUrlConfig";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      await apiRequest("/auth/register", { method: "POST", body: JSON.stringify({ full_name: name, email, password }) });
      const result = await loginWithPassword(email, password);
      setAccessToken(result.access_token);
      await syncSessionAndProfile();
      router.push("/onboarding");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create account."); }
    finally { setLoading(false); }
  }

  return <main className="flex min-h-screen items-center justify-center bg-[#080b18] px-4 text-white"><form onSubmit={submit} className="w-full max-w-md space-y-5 rounded-3xl border border-slate-800 bg-[#111629] p-8"><Link href="/" className="text-sm text-violet-300">← AI Personal Time Machine</Link><div><h1 className="mt-5 text-3xl font-bold">Create your account</h1><p className="mt-2 text-sm text-slate-400">Your profile is stored securely in your account.</p></div>{error && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}<label className="block text-sm">Full name<input required value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 p-3" /></label><label className="block text-sm">Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 p-3" /></label><label className="block text-sm">Password (at least 10 characters)<input required minLength={10} type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 p-3" /></label><button disabled={loading} className="w-full rounded-xl bg-violet-600 py-3 font-semibold disabled:opacity-50">{loading ? "Creating account…" : "Create account"}</button><p className="text-center text-sm text-slate-400">Already registered? <Link className="text-violet-300" href="/login">Log in</Link></p><BackendUrlConfig compact /></form></main>;
}
