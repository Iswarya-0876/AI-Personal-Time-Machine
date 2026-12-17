"use client";

import { useState } from "react";
import { CheckCircle2, Globe, RotateCcw, Server, XCircle } from "lucide-react";
import {
  getApiBaseUrl,
  getDefaultApiBaseUrl,
  resetApiBaseUrl,
  setApiBaseUrl,
  testBackendConnection,
} from "@/lib/api";

type BackendUrlConfigProps = {
  compact?: boolean;
};

export function BackendUrlConfig({ compact = false }: BackendUrlConfigProps) {
  const [open, setOpen] = useState(!compact);
  const [urlInput, setUrlInput] = useState(() => getApiBaseUrl());
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  function handleSave() {
    try {
      const saved = setApiBaseUrl(urlInput);
      setUrlInput(saved);
      setStatus({ ok: true, text: `Saved backend URL: ${saved}` });
    } catch (err) {
      setStatus({
        ok: false,
        text: err instanceof Error ? err.message : "Invalid URL.",
      });
    }
  }

  function handleReset() {
    const fallback = resetApiBaseUrl();
    setUrlInput(fallback);
    setStatus({ ok: true, text: `Reset to default: ${fallback}` });
  }

  async function handleTest() {
    setTesting(true);
    setStatus(null);
    const result = await testBackendConnection(urlInput);
    setTesting(false);
    setStatus({ ok: result.ok, text: result.message });
  }

  if (compact && !open) {
    return (
      <div className="mt-5 text-center">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 transition hover:text-cyan-400"
        >
          <Server size={13} />
          Backend Server: {getApiBaseUrl()} (Change)
        </button>
      </div>
    );
  }

  return (
    <section
      className={
        compact
          ? "mt-5 rounded-2xl border border-slate-700/80 bg-slate-900/70 p-4 text-left text-white"
          : "mb-6 rounded-2xl border border-gray-500/20 bg-gray-500/5 p-5 md:p-7"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-500">
            <Globe size={18} />
          </div>
          <div>
            <h2 className="text-sm font-semibold md:text-base">
              Backend Server URL
            </h2>
            <p className="text-xs opacity-70">
              Android Emulator uses http://10.0.2.2:8000 · Physical phone uses
              PC LAN IP or HTTPS URL.
            </p>
          </div>
        </div>
        {compact && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-xs text-slate-400 hover:text-white"
          >
            Hide
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <input
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://your-api.example.com or http://192.168.1.10:8000"
          className={
            compact
              ? "min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-500"
              : "min-w-0 flex-1 rounded-xl border border-gray-500/30 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500"
          }
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="rounded-xl bg-cyan-500 px-3.5 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            Save URL
          </button>
          <button
            type="button"
            disabled={testing}
            onClick={() => void handleTest()}
            className="rounded-xl border border-cyan-500/40 px-3.5 py-2.5 text-xs font-medium text-cyan-400 transition hover:bg-cyan-500/10 disabled:opacity-50"
          >
            {testing ? "Testing…" : "Test Connection"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            title={`Reset to default (${getDefaultApiBaseUrl()})`}
            className="inline-flex items-center gap-1 rounded-xl border border-gray-500/30 px-3 py-2.5 text-xs opacity-80 transition hover:opacity-100"
          >
            <RotateCcw size={13} />
            Reset
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
        <button
          type="button"
          onClick={() => setUrlInput("http://10.0.2.2:8000")}
          className="rounded-lg border border-gray-500/25 px-2.5 py-1 opacity-80 hover:opacity-100"
        >
          Emulator (10.0.2.2:8000)
        </button>
        <button
          type="button"
          onClick={() => setUrlInput("http://localhost:8000")}
          className="rounded-lg border border-gray-500/25 px-2.5 py-1 opacity-80 hover:opacity-100"
        >
          Web Localhost (localhost:8000)
        </button>
      </div>

      {status && (
        <p
          role="status"
          className={`mt-3 flex items-center gap-1.5 text-xs ${
            status.ok ? "text-emerald-400" : "text-red-400"
          }`}
        >
          {status.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
          {status.text}
        </p>
      )}
    </section>
  );
}
