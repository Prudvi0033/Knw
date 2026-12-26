"use client";

import { useCallback, useEffect, useState } from "react";
import { getHealth, type HealthResponse } from "@/lib/api";

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkServer = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHealth();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : "Server not reachable");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkServer();
  }, [checkServer]);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-12">
      <div className="w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-lg">
        <h1 className="text-3xl font-bold tracking-tight text-white">
          GraphRAG MVP
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Simple starter page — ready to build step by step.
        </p>

        <div className="mt-6 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Server Status
            </p>
            <p className="mt-1 text-sm text-slate-200">
              {loading
                ? "Checking..."
                : health
                  ? `${health.status}${health.message ? ` — ${health.message}` : ""}`
                  : `Offline (${error ?? "not running"})`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void checkServer()}
            disabled={loading}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Checking..." : "Refresh"}
          </button>
        </div>
      </div>
    </main>
  );
}
