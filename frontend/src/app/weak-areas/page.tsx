"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { API_BASE_URL } from "@/lib/api";
import { AlertTriangle, Target, TrendingUp } from "lucide-react";

type Area = { name: string; score: number; status: string };

export default function WeakAreasPage() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("mockmate_token");
    if (!token) {
      setError("Please sign in to view weak areas.");
      setLoading(false);
      return;
    }

    fetch(`${API_BASE_URL}/api/progress/weak-areas`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.detail || "Failed to load weak areas");
        return body;
      })
      .then((body) => setAreas(body.areas || []))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load weak areas"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
        <section className="mx-auto max-w-7xl px-6 py-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#64748B]">PERFORMANCE ANALYSIS</p>
          <h1 className="mt-2 text-4xl font-extrabold">Your Weak Areas</h1>
          <p className="mt-3 max-w-2xl text-[#64748B]">These areas are calculated from your real interview feedback.</p>

          {error && <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

          {loading ? (
            <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#64748B]">Loading your feedback...</div>
          ) : areas.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center shadow-sm">
              <Target className="mx-auto h-10 w-10 text-[#94A3B8]" />
              <h2 className="mt-4 text-xl font-bold">No weak areas yet</h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-[#64748B]">Complete an interview and submit answers to generate real performance insights.</p>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {areas.map((area) => (
                <article key={area.name} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F172A] text-white"><AlertTriangle className="h-5 w-5" /></div>
                      <div><h2 className="font-bold">{area.name}</h2><p className="mt-1 text-xs text-[#64748B]">{area.status}</p></div>
                    </div>
                    <span className="text-2xl font-extrabold">{Math.round(area.score)}%</span>
                  </div>
                  <div className="mt-5 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#334155]" style={{ width: `${area.score}%` }} /></div>
                  <p className="mt-4 flex items-center gap-2 text-sm text-[#64748B]"><TrendingUp className="h-4 w-4" /> Keep practicing this dimension in your next interview.</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </AppShell>
  );
}
