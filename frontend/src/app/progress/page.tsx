"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { API_BASE_URL } from "@/lib/api";
import {
    Award,
    BarChart3,
    CheckCircle2,
    ChevronRight,
    Code2,
    FileText,
    Flame,
    FolderGit2,
    Mic,
    Sparkles,
    Target,
    Users,
} from "lucide-react";

type ProgressData = {
    overall_score: number | null;
    interviews: number;
    questions: number;
    practice_streak: number;
    weekly_scores: { label: string; score: number | null }[];
    skill_progress: { name: string; score: number }[];
    category_stats?: {
        category: string;
        name: string;
        completed: number;
        average_score: number | null;
    }[];
    recent_activity: {
        session_id: number;
        title: string;
        category?: string;
        track_type?: string;
        difficulty?: string;
        selected_project?: string;
        date: string | null;
        score: number | null;
        status: string;
    }[];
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

        fetch(`${API_BASE_URL}/api/progress/summary`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(async (response) => {
                const body = await response.json();
                if (!response.ok)
                    throw new Error(body.detail || "Failed to load progress");
                return body as ProgressData;
            })
            .then(setData)
            .catch((err) =>
                setError(
                    err instanceof Error ? err.message : "Failed to load progress"
                )
            )
            .finally(() => setLoading(false));
    }, []);

    const score = data?.overall_score;

    const getCategoryBadge = (track: string = "") => {
        const t = track.toLowerCase();
        if (t === "technical") {
            return {
                label: "Technical",
                bg: "bg-blue-50 text-blue-700 border-blue-200",
                icon: Code2,
            };
        } else if (t === "project_based") {
            return {
                label: "Project",
                bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
                icon: FolderGit2,
            };
        } else if (t === "hr") {
            return {
                label: "HR",
                bg: "bg-purple-50 text-purple-700 border-purple-200",
                icon: Users,
            };
        } else {
            return {
                label: "Cross-Q",
                bg: "bg-amber-50 text-amber-700 border-amber-200",
                icon: Target,
            };
        }
    };

    return (
        <AppShell>
            <main className="min-h-screen bg-[#F8FAFC] pb-16 text-[#0F172A]">
                <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8">
                    <div className="mb-8">
                        <div className="inline-flex items-center gap-2 rounded-full bg-[#0F172A]/5 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                            Performance Tracking
                        </div>
                        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#0F172A]">
                            Your Progress
                        </h1>
                        <p className="mt-2 text-sm text-[#64748B]">
                            Every metric here reflects your actual completed MockMate interviews and question evaluations.
                        </p>
                    </div>

                    {error && (
                        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {/* TOP STATS CARDS */}
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                                <div
                                    key={label}
                                    className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
                                >
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                                                {label}
                                            </p>
                                            <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">
                                                {loading ? "…" : String(value)}
                                            </p>
                                        </div>
                                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                                            <IconComponent className="h-5 w-5" />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* 4 CATEGORY PERFORMANCE CARDS */}
                    {data?.category_stats && data.category_stats.length > 0 && (
                        <div className="mt-8">
                            <h2 className="text-lg font-bold text-[#0F172A] mb-3">
                                Category Performance Breakdown
                            </h2>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                {data.category_stats.map((cat) => {
                                    const badge = getCategoryBadge(cat.category);
                                    const CategoryIcon = badge.icon;
                                    return (
                                        <div
                                            key={cat.category}
                                            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${badge.bg}`}>
                                                    <CategoryIcon className="h-5 w-5" />
                                                </div>
                                                <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-semibold text-[#475569]">
                                                    {cat.completed} completed
                                                </span>
                                            </div>
                                            <h3 className="mt-3 text-sm font-bold text-[#0F172A]">
                                                {cat.name}
                                            </h3>
                                            <div className="mt-2 flex items-baseline gap-2">
                                                <span className="text-2xl font-extrabold text-[#0F172A]">
                                                    {cat.average_score != null ? `${Math.round(cat.average_score)}%` : "—"}
                                                </span>
                                                <span className="text-xs text-[#64748B]">avg score</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* SCORE IMPROVEMENT CHART & READINESS */}
                    <div className="mt-8 grid gap-6 lg:grid-cols-3">
                        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm lg:col-span-2">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-bold text-[#0F172A]">
                                        Score Improvement
                                    </h2>
                                    <p className="mt-1 text-xs text-[#64748B]">
                                        Average completed-interview score by recent week.
                                    </p>
                                </div>
                                <BarChart3 className="h-5 w-5 text-[#64748B]" />
                            </div>
                            <div className="mt-8 grid min-h-64 grid-cols-4 items-end gap-5">
                                {(data?.weekly_scores || []).map((item) => {
                                    const value = item.score ?? 0;
                                    return (
                                        <div
                                            key={item.label}
                                            className="flex h-full flex-col items-center justify-end gap-3"
                                        >
                                            <span className="text-xs font-bold text-[#0F172A]">
                                                {item.score == null ? "—" : `${Math.round(item.score)}%`}
                                            </span>
                                            <div className="flex h-48 w-full max-w-20 items-end rounded-xl bg-slate-100">
                                                {item.score != null && (
                                                    <div
                                                        className="w-full rounded-xl bg-[#0F172A]"
                                                        style={{
                                                            height: `${Math.max(
                                                                6,
                                                                Math.min(100, value)
                                                            )}%`,
                                                        }}
                                                    />
                                                )}
                                            </div>
                                            <span className="text-xs text-[#64748B]">
                                                {item.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>

                        <section className="rounded-2xl bg-[#0F172A] p-7 text-white shadow-sm flex flex-col justify-between">
                            <div>
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
                                    <Target className="h-6 w-6 text-amber-400" />
                                </div>
                                <p className="mt-6 text-xs font-bold uppercase tracking-wider text-slate-400">
                                    Interview Readiness
                                </p>
                                <h2 className="mt-2 text-4xl font-extrabold text-white">
                                    {score == null ? "—" : `${Math.round(score)}%`}
                                </h2>
                                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                                    {score == null
                                        ? "Complete an interview to start measuring your overall readiness score."
                                        : "Your readiness reflects the scores recorded from your evaluated mock interviews."}
                                </p>
                            </div>
                            <div className="mt-6">
                                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                                    <div
                                        className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                                        style={{
                                            width: `${Math.max(
                                                0,
                                                Math.min(100, score ?? 0)
                                            )}%`,
                                        }}
                                    />
                                </div>
                                <div className="mt-4 flex justify-between text-xs text-slate-400">
                                    <span>Preparation Status</span>
                                    <span className="text-white font-bold">
                                        {score != null && score >= 80
                                            ? "Interview Ready"
                                            : score != null && score >= 60
                                            ? "Progressing Well"
                                            : "Keep Practicing"}
                                    </span>
                                </div>
                            </div>
                        </section>
                    </div>

                    {/* SKILL PROGRESS */}
                    {data?.skill_progress?.length ? (
                        <section className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                            <h2 className="text-lg font-bold text-[#0F172A]">
                                Performance Dimensions
                            </h2>
                            <div className="mt-5 grid gap-5 md:grid-cols-3">
                                {data.skill_progress.map((skill) => (
                                    <div key={skill.name}>
                                        <div className="flex justify-between text-xs font-bold">
                                            <span>{skill.name}</span>
                                            <span>{Math.round(skill.score)}%</span>
                                        </div>
                                        <div className="mt-2.5 h-2 rounded-full bg-slate-100">
                                            <div
                                                className="h-full rounded-full bg-[#0F172A]"
                                                style={{ width: `${skill.score}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    ) : null}

                    {/* RECENT ACTIVITY */}
                    <section className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold text-[#0F172A]">
                                    Recent Activity
                                </h2>
                                <p className="mt-1 text-xs text-[#64748B]">
                                    Your latest completed interview sessions and scores.
                                </p>
                            </div>
                            <Link
                                href="/interview"
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#0F172A] hover:underline"
                            >
                                View all <ChevronRight className="h-4 w-4" />
                            </Link>
                        </div>

                        <div className="mt-5 space-y-3">
                            {data?.recent_activity?.length ? (
                                data.recent_activity.map((activity) => {
                                    const badge = getCategoryBadge(activity.category || activity.track_type || "");
                                    const CategoryIcon = badge.icon;
                                    return (
                                        <Link
                                            key={activity.session_id}
                                            href={`/interview/${activity.session_id}/results`}
                                            className="flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#E2E8F0] p-4 transition hover:bg-[#F8FAFC] hover:border-[#CBD5E1]"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${badge.bg}`}>
                                                    <CategoryIcon className="h-4 w-4" />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-bold text-sm text-[#0F172A]">
                                                            {activity.title}
                                                        </p>
                                                        <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                                                            {activity.difficulty || "Medium"}
                                                        </span>
                                                    </div>
                                                    <p className="mt-0.5 text-xs text-[#64748B]">
                                                        {activity.date
                                                            ? new Date(activity.date).toLocaleDateString("en-US", {
                                                                  month: "short",
                                                                  day: "numeric",
                                                                  year: "numeric",
                                                              })
                                                            : ""}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-2 sm:mt-0 flex items-center justify-between sm:justify-end gap-4">
                                                <span className="font-extrabold text-base text-[#0F172A]">
                                                    {activity.score == null
                                                        ? "—"
                                                        : `${Math.round(activity.score)}%`}
                                                </span>
                                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                                                    View Report <ChevronRight className="h-3.5 w-3.5" />
                                                </span>
                                            </div>
                                        </Link>
                                    );
                                })
                            ) : (
                                <div className="rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center text-xs text-[#64748B]">
                                    No completed interviews yet. Practice an interview to see your activity here!
                                </div>
                            )}
                        </div>
                    </section>
                </section>
            </main>
        </AppShell>
    );
}
