"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { API_BASE_URL } from "@/lib/api";
import { Award, BarChart3, CheckCircle2, ChevronRight, Flame, Target } from "lucide-react";

type ProgressData = {
  overall_score: number | null;
  interviews: number;
  questions: number;
  practice_streak: number;
  weekly_scores: { label: string; score: number | null }[];
  skill_progress: { name: string; score: number }[];
  recent_activity: { session_id: number; title: string; date: string | null; score: number | null; status: string }[];
};

export default function ProgressPage() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("mockmate_token");
    if (!token) {
      setError("Please sign in to view your progress.");
      setLoading(false);
      return;
    }

    fetch(`${API_BASE_URL}/api/progress/summary`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.detail || "Failed to load progress");
        return body as ProgressData;
      })
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load progress"))
      .finally(() => setLoading(false));
  }, []);

  const score = data?.overall_score;

  return (
    <AppShell>
      <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
        <section className="mx-auto max-w-7xl px-6 py-10">
          <div className="mb-8">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#64748B]">PERFORMANCE</p>
            <h1 className="mt-2 text-4xl font-extrabold">Your Progress</h1>
            <p className="mt-3 max-w-2xl text-[#64748B]">Every number here comes from your completed MockMate activity.</p>
          </div>

          {error && <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {(
              [
                ["Overall Score", score == null ? "—" : `${Math.round(score)}%`, Award],
                ["Interviews", data?.interviews ?? 0, CheckCircle2],
                ["Questions", data?.questions ?? 0, BarChart3],
                ["Practice Streak", data?.practice_streak ? `${data.practice_streak} days` : "0 days", Flame],
              ] as const
            ).map(([label, value, Icon]) => {
              const IconComponent = Icon;
              return (
                <div key={label} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#64748B]">{label}</p>
                      <p className="mt-2 text-3xl font-extrabold">{loading ? "…" : String(value)}</p>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F172A] text-white"><IconComponent className="h-5 w-5" /></div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm lg:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">Score Improvement</h2>
                  <p className="mt-1 text-sm text-[#64748B]">Average completed-interview score by recent week.</p>
                </div>
                <BarChart3 className="h-5 w-5 text-[#64748B]" />
              </div>
              <div className="mt-8 grid min-h-64 grid-cols-4 items-end gap-5">
                {(data?.weekly_scores || []).map((item) => {
                  const value = item.score ?? 0;
                  return (
                    <div key={item.label} className="flex h-full flex-col items-center justify-end gap-3">
                      <span className="text-sm font-bold">{item.score == null ? "—" : `${Math.round(item.score)}%`}</span>
                      <div className="flex h-48 w-full max-w-20 items-end rounded-xl bg-slate-100">
                        {item.score != null && <div className="w-full rounded-xl bg-[#334155]" style={{ height: `${Math.max(4, Math.min(100, value))}%` }} />}
                      </div>
                      <span className="text-xs text-[#64748B]">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl bg-[#0F172A] p-7 text-white shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10"><Target className="h-6 w-6" /></div>
              <p className="mt-7 text-sm font-semibold uppercase tracking-wider text-slate-400">Interview Readiness</p>
              <h2 className="mt-2 text-4xl font-extrabold">{score == null ? "—" : `${Math.round(score)}%`}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                {score == null ? "Complete an interview to start measuring your readiness." : "Your readiness reflects the scores recorded from your completed interviews."}
              </p>
              <div className="mt-7 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-white" style={{ width: `${Math.max(0, Math.min(100, score ?? 0))}%` }} /></div>
            </section>
          </div>

          {data?.skill_progress?.length ? (
            <section className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">Skill Progress</h2>
              <div className="mt-5 grid gap-5 md:grid-cols-3">
                {data.skill_progress.map((skill) => (
                  <div key={skill.name}>
                    <div className="flex justify-between text-sm font-semibold"><span>{skill.name}</span><span>{Math.round(skill.score)}%</span></div>
                    <div className="mt-3 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#334155]" style={{ width: `${skill.score}%` }} /></div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div><h2 className="text-xl font-bold">Recent Activity</h2><p className="mt-1 text-sm text-[#64748B]">Your latest completed interview sessions.</p></div>
              <Link href="/interview" className="inline-flex items-center gap-1 text-sm font-semibold text-[#334155]">View all <ChevronRight className="h-4 w-4" /></Link>
            </div>
            <div className="mt-5 space-y-3">
              {data?.recent_activity?.length ? data.recent_activity.map((activity) => (
                <div key={activity.session_id} className="flex items-center justify-between rounded-xl border border-[#E2E8F0] p-4">
                  <div><p className="font-semibold">{activity.title}</p><p className="mt-1 text-xs text-[#64748B]">{activity.date ? new Date(activity.date).toLocaleString() : ""}</p></div>
                  <span className="font-bold">{activity.score == null ? "—" : `${Math.round(activity.score)}%`}</span>
                </div>
              )) : <div className="rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center text-sm text-[#64748B]">No completed interviews yet.</div>}
            </div>
          </section>
        </section>
      </main>
    </AppShell>
  );
}
