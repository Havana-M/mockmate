"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { API_BASE_URL } from "@/lib/api";
import {
    Compass,
    Code2,
    BookOpen,
    CircleHelp,
    CodeXml,
    Mic,
    ChevronRight,
    Sparkles,
    Layers,
    Sliders,
    Bookmark,
    CheckCircle2,
    Loader2,
} from "lucide-react";

interface ExploreTopic {
    name: string;
    category: string;
    description: string;
    dsa_questions_count: number;
    question_bank_count: number;
    total_questions: number;
}

interface ExploreSummary {
    topics: ExploreTopic[];
    total_dsa_questions: number;
    total_question_bank_items: number;
    user_snippets_count: number;
    user_preferences: {
        difficulty: string;
        topics: string[];
    };
    recommended_tracks: Array<{
        title: string;
        description: string;
        action: string;
        href: string;
        icon: string;
    }>;
}

export default function ExplorePage() {
    const [summary, setSummary] = useState<ExploreSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadExploreData();
    }, []);

    const loadExploreData = async () => {
        setLoading(true);
        setError(null);
        const token = typeof window !== "undefined" ? localStorage.getItem("mockmate_token") : null;
        try {
            const res = await fetch(`${API_BASE_URL}/api/explore/summary`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Failed to load explore data.");
            setSummary(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load explore section.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AppShell>
            <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">

                {/* ================= HERO HEADER ================= */}
                <section className="bg-[#0F172A] px-6 py-12 text-white">
                    <div className="mx-auto max-w-7xl">
                        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                            <div>
                                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/80 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
                                    <Compass className="h-4 w-4 text-amber-400" />
                                    Dynamic Learning & Practice Catalog
                                </div>
                                <h1 className="text-4xl font-extrabold tracking-tight text-white md:text-5xl">
                                    Explore Preparation Hub
                                </h1>
                                <p className="mt-3 max-w-2xl text-base text-slate-300">
                                    Browse AI-generated DSA problem categories, role-specific question banks, candidate code snippets, and personalized assessment tracks—all dynamically generated on-demand via OpenAI.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <Link
                                    href="/coding-round"
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 font-bold text-[#0F172A] transition hover:bg-slate-200"
                                >
                                    <Code2 className="h-5 w-5" />
                                    Launch Coding Round
                                </Link>
                                <Link
                                    href="/question-bank"
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-6 py-3.5 font-semibold text-slate-200 transition hover:bg-slate-700"
                                >
                                    <CircleHelp className="h-5 w-5" />
                                    Question Bank
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="mx-auto max-w-7xl px-6 py-10">

                    {error && (
                        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {loading ? (
                        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-slate-500">
                            <Loader2 className="mb-3 h-8 w-8 animate-spin text-[#0F172A]" />
                            <p className="font-semibold">Loading Explore Hub catalog...</p>
                        </div>
                    ) : (
                        <>

                            {/* ================= STATS OVERVIEW ================= */}
                            <section className="mb-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">AI DSA QUESTIONS</p>
                                            <h3 className="mt-2 text-3xl font-extrabold">{summary?.total_dsa_questions ?? 0}</h3>
                                            <p className="mt-1 text-xs text-[#64748B]">Generated via OpenAI</p>
                                        </div>
                                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                                            <Code2 className="h-6 w-6" />
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Question Bank Items</p>
                                            <h3 className="mt-2 text-3xl font-extrabold">{summary?.total_question_bank_items ?? 0}</h3>
                                            <p className="mt-1 text-xs text-[#64748B]">Generated interview items</p>
                                        </div>
                                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                                            <CircleHelp className="h-6 w-6" />
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Saved Code Snippets</p>
                                            <h3 className="mt-2 text-3xl font-extrabold">{summary?.user_snippets_count ?? 0}</h3>
                                            <p className="mt-1 text-xs text-[#64748B]">In your library</p>
                                        </div>
                                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                                            <CodeXml className="h-6 w-6" />
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Target Difficulty</p>
                                            <h3 className="mt-2 text-3xl font-extrabold">{summary?.user_preferences?.difficulty || "Medium"}</h3>
                                            <p className="mt-1 text-xs text-[#64748B]">Saved preference</p>
                                        </div>
                                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                                            <Sliders className="h-6 w-6" />
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* ================= RECOMMENDED TRACKS ================= */}
                            <section className="mb-10">
                                <div className="mb-6">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#64748B]">PRACTICE MODULES</p>
                                    <h2 className="mt-1 text-2xl font-bold">Featured Assessment Tracks</h2>
                                </div>

                                <div className="grid gap-5 md:grid-cols-3">
                                    {summary?.recommended_tracks.map((track) => (
                                        <div key={track.title} className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition hover:shadow-md">
                                            <div>
                                                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                                                    <Code2 className="h-6 w-6" />
                                                </div>
                                                <h3 className="text-xl font-bold">{track.title}</h3>
                                                <p className="mt-2 text-sm leading-6 text-[#64748B]">{track.description}</p>
                                            </div>

                                            <div className="mt-6 border-t border-[#E2E8F0] pt-4">
                                                <Link
                                                    href={track.href}
                                                    className="inline-flex items-center gap-2 font-bold text-[#0F172A] hover:underline text-sm"
                                                >
                                                    {track.action} <ChevronRight className="h-4 w-4" />
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* ================= DSA TOPICS CATALOG ================= */}
                            <section className="mb-10">
                                <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                                    <div>
                                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#64748B]">TOPIC EXPLORER</p>
                                        <h2 className="mt-1 text-2xl font-bold">Data Structures & Algorithms Topics</h2>
                                        <p className="mt-1 text-sm text-[#64748B]">Select a topic to start targeted OpenAI DSA generation in the Coding Round.</p>
                                    </div>
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                                    {summary?.topics.map((t) => (
                                        <div key={t.name} className="group rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F5F9] font-bold text-[#0F172A]">
                                                    <Layers className="h-5 w-5" />
                                                </div>
                                                <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#475569]">
                                                    {t.total_questions > 0 ? `${t.total_questions} Saved` : "AI Generator Ready"}
                                                </span>
                                            </div>

                                            <h3 className="text-lg font-bold">{t.name}</h3>
                                            <p className="mt-2 text-xs leading-5 text-[#64748B] min-h-[40px]">{t.description}</p>

                                            <div className="mt-5 border-t border-[#E2E8F0] pt-4 flex items-center justify-between">
                                                <Link
                                                    href="/coding-round"
                                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0F172A] hover:underline"
                                                >
                                                    Practice DSA <ChevronRight className="h-3.5 w-3.5" />
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* ================= QUICK CTA BANNER ================= */}
                            <section className="rounded-2xl bg-[#0F172A] p-8 text-white md:p-10">
                                <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
                                            READY TO CODE?
                                        </p>
                                        <h2 className="mt-2 text-2xl font-bold md:text-3xl">
                                            Start your personalized DSA Assessment now.
                                        </h2>
                                        <p className="mt-2 max-w-xl text-sm leading-6 text-[#CBD5E1]">
                                            Set your preferred difficulty level and target topics, then let AI generate custom standard DSA problems for you to solve and save.
                                        </p>
                                    </div>

                                    <Link
                                        href="/coding-round"
                                        className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3.5 font-bold text-[#0F172A] transition hover:bg-[#E2E8F0]"
                                    >
                                        Go to Coding Round
                                        <ChevronRight className="h-5 w-5" />
                                    </Link>
                                </div>
                            </section>

                        </>
                    )}

                </div>
            </main>
        </AppShell>
    );
}
