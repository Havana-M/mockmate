"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/api";
import {
    AlertCircle,
    ArrowLeft,
    Award,
    Calendar,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Code2,
    FileText,
    HelpCircle,
    Lightbulb,
    Loader2,
    Mic,
    Plus,
    Sparkles,
    Target,
    TrendingUp,
    Trophy,
    Users,
} from "lucide-react";

interface ReportData {
    session_id: number;
    role_title: string;
    track_type: string;
    category?: string;
    difficulty: string;
    selected_project?: string;
    status: string;
    overall_score: number | null;
    created_at: string;
    report?: {
        overall_score: number;
        technical_score_avg: number;
        relevance_score_avg?: number;
        communication_score_avg: number;
        star_score_avg: number;
        readiness_status?: string;
        summary: string;
        strengths: string[];
        weaknesses: string[];
        suggestions: string[];
        questions_count?: number;
    };
    questions: Array<{
        id: number;
        text: string;
        category: string;
        difficulty: string;
        model_answer: string;
        explanation: string;
        candidate_answer: string | null;
        feedback: {
            technical_score: number | null;
            relevance_score: number | null;
            communication_score: number | null;
            star_score: number | null;
            overall_score: number | null;
            strengths: string[];
            weaknesses: string[];
            improved_answer: string;
        } | null;
    }>;
}

export default function InterviewResultsPage() {
    const params = useParams();
    const router = useRouter();
    const sessionId = params.id as string;

    const [data, setData] = useState<ReportData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [expandedQuestions, setExpandedQuestions] = useState<Record<number, boolean>>({});

    useEffect(() => {
        fetchReport();
    }, [sessionId]);

    const getAuthHeaders = () => {
        const token = localStorage.getItem("mockmate_token") || "";
        return {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        };
    };

    const fetchReport = async () => {
        try {
            setLoading(true);
            setError(null);

            const token = localStorage.getItem("mockmate_token");
            if (!token) {
                router.push("/login");
                return;
            }

            const res = await fetch(`${API_BASE_URL}/api/interview/${sessionId}/report`, {
                headers: getAuthHeaders(),
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => null);
                throw new Error(errData?.detail || "Failed to load interview report.");
            }

            const reportData: ReportData = await res.json();
            setData(reportData);

            // Expand first 2 questions by default
            if (reportData.questions && reportData.questions.length > 0) {
                setExpandedQuestions({
                    [reportData.questions[0].id]: true,
                    [reportData.questions[1]?.id || 0]: true,
                });
            }
        } catch (err) {
            console.error("Failed to load interview report:", err);
            setError(err instanceof Error ? err.message : "Failed to load report.");
        } finally {
            setLoading(false);
        }
    };

    const toggleQuestion = (qId: number) => {
        setExpandedQuestions((prev) => ({
            ...prev,
            [qId]: !prev[qId],
        }));
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return "Recent";
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return "Recent";
        return d.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
        });
    };

    const getScoreBadgeColor = (score: number | null | undefined) => {
        const s = Number(score) || 0;
        if (s >= 80) return "text-emerald-700 bg-emerald-50 border-emerald-200";
        if (s >= 60) return "text-blue-700 bg-blue-50 border-blue-200";
        return "text-amber-700 bg-amber-50 border-amber-200";
    };

    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
                <div className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
                    <Loader2 className="h-6 w-6 animate-spin text-[#0F172A]" />
                    <span className="font-semibold text-[#0F172A]">
                        Compiling comprehensive interview report...
                    </span>
                </div>
            </main>
        );
    }

    if (error || !data) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
                <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
                    <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
                    <h2 className="mt-4 text-xl font-bold text-[#0F172A]">
                        Report Unavailable
                    </h2>
                    <p className="mt-2 text-sm text-[#64748B]">
                        {error || "Could not retrieve the report for this interview."}
                    </p>
                    <Link
                        href="/interview"
                        className="mt-6 inline-flex rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
                    >
                        Back to Mock Interviews
                    </Link>
                </div>
            </main>
        );
    }

    const report = data.report;
    const overallScore = report?.overall_score ?? (data.overall_score || 0);

    return (
        <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-20">
            {/* TOP HEADER */}
            <header className="border-b border-[#E2E8F0] bg-white">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link
                        href="/interview"
                        className="flex items-center gap-2 text-sm font-semibold text-[#475569] transition hover:text-[#0F172A]"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>All Interviews</span>
                    </Link>

                    <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                        <Award className="h-5 w-5 text-amber-500" />
                        <span>Final Interview Report</span>
                    </div>

                    <Link
                        href="/progress"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800"
                    >
                        <span>View Progress</span>
                        <TrendingUp className="h-3.5 w-3.5" />
                    </Link>
                </div>
            </header>

            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
                {/* TITLE & META CARD */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm">
                    <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-blue-100 px-3 py-0.5 text-xs font-bold text-blue-800">
                                    {data.track_type.replace("_", " ").toUpperCase()}
                                </span>
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                    {data.difficulty}
                                </span>
                                {data.selected_project && (
                                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                                        Project: {data.selected_project}
                                    </span>
                                )}
                            </div>

                            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
                                {data.role_title}
                            </h1>

                            <p className="mt-1 flex items-center gap-2 text-xs sm:text-sm text-[#64748B]">
                                <Calendar className="h-4 w-4" />
                                <span>Completed on {formatDate(data.created_at)}</span>
                                <span>•</span>
                                <span>{data.questions.length} Questions Evaluated</span>
                            </p>
                        </div>

                        {/* Overall Score Badge */}
                        <div className="flex items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5">
                            <div className="text-right">
                                <p className="text-3xl sm:text-4xl font-extrabold text-[#0F172A]">
                                    {Math.round(overallScore)}%
                                </p>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                                    Overall Score
                                </p>
                            </div>
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                                <Trophy className="h-6 w-6 text-amber-400" />
                            </div>
                        </div>
                    </div>

                    {/* Summary Statement */}
                    {report?.summary && (
                        <div className="mt-6 border-t border-[#F1F5F9] pt-6">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                                Evaluator Assessment Summary
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-[#334155]">
                                {report.summary}
                            </p>
                        </div>
                    )}
                </div>

                {/* PERFORMANCE DIMENSIONS */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm text-center">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                            Correctness
                        </p>
                        <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">
                            {report ? Math.round(report.technical_score_avg) : 0}%
                        </p>
                        <p className="mt-1 text-[11px] text-[#64748B]">
                            Accuracy & depth of technical concepts
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm text-center">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                            Relevance
                        </p>
                        <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">
                            {report ? Math.round(report.relevance_score_avg ?? report.technical_score_avg) : 0}%
                        </p>
                        <p className="mt-1 text-[11px] text-[#64748B]">
                            How directly each answer addressed the prompt
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm text-center">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                            Communication Clarity
                        </p>
                        <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">
                            {report ? Math.round(report.communication_score_avg) : 0}%
                        </p>
                        <p className="mt-1 text-[11px] text-[#64748B]">
                            Structure, conciseness, and articulation
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm text-center">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                            STAR Adherence
                        </p>
                        <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">
                            {report ? Math.round(report.star_score_avg) : 0}%
                        </p>
                        <p className="mt-1 text-[11px] text-[#64748B]">
                            Situation, Task, Action, and Result
                        </p>
                    </div>
                </div>

                {/* STRENGTHS & WEAKNESSES GRID */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {/* STRENGTHS */}
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 shadow-sm">
                        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-900">
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                            Key Strengths Identified
                        </h3>
                        <ul className="mt-4 space-y-2.5 text-sm text-emerald-950">
                            {(report?.strengths && report.strengths.length > 0
                                ? report.strengths
                                : ["Demonstrated solid technical understanding."]
                            ).map((st, i) => (
                                <li key={i} className="flex items-start gap-2.5">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                                    <span className="leading-relaxed">{st}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* AREAS FOR IMPROVEMENT */}
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-6 shadow-sm">
                        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-amber-900">
                            <AlertCircle className="h-5 w-5 text-amber-600" />
                            Areas for Improvement
                        </h3>
                        <ul className="mt-4 space-y-2.5 text-sm text-amber-950">
                            {(report?.weaknesses && report.weaknesses.length > 0
                                ? report.weaknesses
                                : ["Provide more concrete metrics and implementation examples."]
                            ).map((w, i) => (
                                <li key={i} className="flex items-start gap-2.5">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                                    <span className="leading-relaxed">{w}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* ACTIONABLE PREPARATION SUGGESTIONS */}
                {report?.suggestions && report.suggestions.length > 0 && (
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#0F172A]">
                            <Lightbulb className="h-5 w-5 text-blue-600" />
                            Actionable Suggestions for Next Interview
                        </h3>
                        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {report.suggestions.map((sug, i) => (
                                <div
                                    key={i}
                                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs font-medium text-[#334155] leading-relaxed"
                                >
                                    <span className="font-bold text-[#0F172A] block mb-1">
                                        Step {i + 1}:
                                    </span>
                                    {sug}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* FULL QUESTION-BY-QUESTION REVIEW ACCORDION */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                    <div className="mb-6 flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-bold text-[#0F172A]">
                                Detailed Question Review
                            </h2>
                            <p className="mt-1 text-xs text-[#64748B]">
                                Review each question, your answer, scores, model answer, and explanation.
                            </p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                            {data.questions.length} Questions
                        </span>
                    </div>

                    <div className="space-y-4">
                        {data.questions.map((q, idx) => {
                            const isExpanded = expandedQuestions[q.id];
                            const fb = q.feedback;

                            return (
                                <div
                                    key={q.id}
                                    className="rounded-xl border border-[#E2E8F0] overflow-hidden transition hover:border-[#CBD5E1]"
                                >
                                    {/* ACCORDION HEADER */}
                                    <button
                                        onClick={() => toggleQuestion(q.id)}
                                        className="w-full flex items-center justify-between p-4 bg-white hover:bg-[#F8FAFC] text-left transition"
                                    >
                                        <div className="flex items-start gap-3 flex-1 pr-4">
                                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-xs font-bold text-white">
                                                {idx + 1}
                                            </span>
                                            <div>
                                                <p className="font-bold text-sm text-[#0F172A] leading-snug">
                                                    {q.text}
                                                </p>
                                                <div className="mt-1 flex items-center gap-2 text-xs text-[#64748B]">
                                                    <span className="capitalize">{q.category}</span>
                                                    <span>•</span>
                                                    <span>{q.difficulty}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 shrink-0">
                                            {fb?.overall_score != null && (
                                                <span
                                                    className={`rounded-lg border px-2.5 py-1 text-xs font-extrabold ${getScoreBadgeColor(
                                                        fb.overall_score
                                                    )}`}
                                                >
                                                    {fb.overall_score}%
                                                </span>
                                            )}
                                            {isExpanded ? (
                                                <ChevronUp className="h-5 w-5 text-[#94A3B8]" />
                                            ) : (
                                                <ChevronDown className="h-5 w-5 text-[#94A3B8]" />
                                            )}
                                        </div>
                                    </button>

                                    {/* ACCORDION EXPANDED BODY */}
                                    {isExpanded && (
                                        <div className="border-t border-[#F1F5F9] bg-[#F8FAFC]/50 p-5 space-y-4">
                                            {/* Candidate Answer */}
                                            <div>
                                                <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                                                    Your Submitted Answer
                                                </h4>
                                                <div className="mt-1.5 rounded-xl border border-[#CBD5E1] bg-white p-4 text-xs leading-relaxed text-[#0F172A]">
                                                    {q.candidate_answer ? (
                                                        q.candidate_answer
                                                    ) : (
                                                        <span className="italic text-[#94A3B8]">
                                                            No answer was recorded for this question.
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Question Sub-scores */}
                                            {fb && (
                                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                                    <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-center">
                                                        <span className="text-[10px] font-bold text-[#64748B]">Correctness</span>
                                                        <p className="font-extrabold text-sm text-[#0F172A]">{fb.technical_score}%</p>
                                                    </div>
                                                    <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-center">
                                                        <span className="text-[10px] font-bold text-[#64748B]">Relevance</span>
                                                        <p className="font-extrabold text-sm text-[#0F172A]">{fb.relevance_score ?? fb.technical_score}%</p>
                                                    </div>
                                                    <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-center">
                                                        <span className="text-[10px] font-bold text-[#64748B]">Clarity</span>
                                                        <p className="font-extrabold text-sm text-[#0F172A]">{fb.communication_score}%</p>
                                                    </div>
                                                    <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-center">
                                                        <span className="text-[10px] font-bold text-[#64748B]">STAR</span>
                                                        <p className="font-extrabold text-sm text-[#0F172A]">{fb.star_score}%</p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Feedback Strengths & Weaknesses */}
                                            {fb && (fb.strengths.length > 0 || fb.weaknesses.length > 0) && (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                    {fb.strengths.length > 0 && (
                                                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                                                            <span className="text-[11px] font-bold text-emerald-900 block mb-1">Strengths:</span>
                                                            <ul className="space-y-1 text-xs text-emerald-950">
                                                                {fb.strengths.map((s, idx) => (
                                                                    <li key={idx}>• {s}</li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}
                                                    {fb.weaknesses.length > 0 && (
                                                        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                                                            <span className="text-[11px] font-bold text-amber-900 block mb-1">To Improve:</span>
                                                            <ul className="space-y-1 text-xs text-amber-950">
                                                                {fb.weaknesses.map((w, idx) => (
                                                                    <li key={idx}>• {w}</li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {/* Model Answer Box */}
                                            <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-4">
                                                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-900 flex items-center gap-1.5">
                                                    <Award className="h-3.5 w-3.5 text-purple-600" />
                                                    Model Answer (Exemplary Response)
                                                </h4>
                                                <p className="mt-1.5 text-xs leading-relaxed text-purple-950">
                                                    {q.model_answer}
                                                </p>
                                            </div>

                                            {/* Explanation Box */}
                                            {q.explanation && (
                                                <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                                                    <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                                                        <HelpCircle className="h-3.5 w-3.5 text-blue-600" />
                                                        Why Interviewers Ask This & Evaluation Concept
                                                    </h4>
                                                    <p className="mt-1.5 text-xs leading-relaxed text-blue-950">
                                                        {q.explanation}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* BOTTOM ACTIONS */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
                    <Link
                        href="/interview"
                        className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1E293B]"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Practice Another Interview</span>
                    </Link>

                    <div className="flex items-center gap-3">
                        <Link
                            href="/progress"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-5 py-3 text-sm font-bold text-[#0F172A] shadow-sm transition hover:bg-[#F8FAFC]"
                        >
                            <span>View Progress Dashboard</span>
                        </Link>
                    </div>
                </div>
            </div>
        </main>
    );
}
