"use client";

import Link from "next/link";
import { API_BASE_URL } from "@/lib/api";
import { useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    Calendar,
    ChevronRight,
    Loader2,
    Mic,
    Plus,
    Search,
    Trophy,
} from "lucide-react";

type InterviewSession = {
    session_id: number;
    role_title: string;
    track_type: string;
    difficulty: string;
    status: string;
    overall_score: number | null;
    created_at: string;
};

type SessionsResponse = {
    sessions: InterviewSession[];
};

export default function InterviewHistoryPage() {
    const [sessions, setSessions] = useState<InterviewSession[]>([]);
    const [search, setSearch] = useState("");
    const [typeFilter, setTypeFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchSessions = async () => {
            try {
                setLoading(true);
                setError("");

                const token =
                    localStorage.getItem("mockmate_token");

                if (!token) {
                    setError(
                        "Please log in to view your interview history."
                    );
                    return;
                }

                const response = await fetch(
                    `${API_BASE_URL}/api/interview/sessions`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json",
                        },
                    }
                );

                if (!response.ok) {
                    if (response.status === 401) {
                        localStorage.removeItem("mockmate_token");
                        localStorage.removeItem("mockmate_user");
                        window.location.href = "/login";
                        return;
                    }

                    const errorData = await response
                        .json()
                        .catch(() => null);

                    const detail = errorData?.detail;
                    const errorMsg = typeof detail === "string"
                        ? detail
                        : Array.isArray(detail)
                        ? detail.map((d: any) => d.msg || JSON.stringify(d)).join(", ")
                        : `Failed to fetch interview history. (${response.status})`;

                    throw new Error(errorMsg);
                }

                const data: SessionsResponse =
                    await response.json();

                setSessions(data.sessions || []);
            } catch (err) {
                console.error(
                    "Failed to fetch interview history:",
                    err
                );

                setError(
                    err instanceof Error
                        ? err.message
                        : "Failed to fetch interview history."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchSessions();
    }, []);

    const filteredSessions = useMemo(() => {
        return sessions.filter((session) => {
            const searchValue = search.toLowerCase().trim();

            const matchesSearch =
                session.role_title
                    .toLowerCase()
                    .includes(searchValue) ||
                session.track_type
                    .toLowerCase()
                    .includes(searchValue) ||
                session.difficulty
                    .toLowerCase()
                    .includes(searchValue);

            const matchesType =
                typeFilter === "all" ||
                session.track_type.toLowerCase() ===
                typeFilter.toLowerCase();

            return matchesSearch && matchesType;
        });
    }, [sessions, search, typeFilter]);

    const completedSessions = sessions.filter(
        (session) =>
            session.status?.toLowerCase() === "completed"
    );

    const scores = completedSessions
        .map((session) => Number(session.overall_score))
        .filter(
            (score) =>
                !Number.isNaN(score) && score > 0
        );

    const averageScore =
        scores.length > 0
            ? Math.round(
                scores.reduce(
                    (sum, score) => sum + score,
                    0
                ) / scores.length
            )
            : 0;

    const bestScore =
        scores.length > 0 ? Math.max(...scores) : 0;

    const formatDate = (date: string) => {
        if (!date) return "Unknown date";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Unknown date";
        }

        return parsedDate.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const formatStatus = (status: string) => {
        if (!status) return "Unknown";

        return status
            .replace(/_/g, " ")
            .replace(/\b\w/g, (char) =>
                char.toUpperCase()
            );
    };

    const getScore = (score: number | null) => {
        if (
            score === null ||
            score === undefined ||
            Number.isNaN(Number(score))
        ) {
            return "—";
        }

        return `${Math.round(Number(score))}%`;
    };

    return (
        <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
            {/* HEADER */}
            <header className="border-b border-[#24324A] bg-[#0F172A]">
                <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
                    <Link
                        href="/dashboard"
                        className="flex items-center gap-2 text-sm font-semibold text-white transition hover:text-[#B4C0D1]"
                    >
                        <ArrowLeft className="h-5 w-5" />
                        Back to Dashboard
                    </Link>

                    <div className="flex items-center gap-2 text-white">
                        <Mic className="h-5 w-5" />

                        <span className="font-semibold">
                            Mock Interviews
                        </span>
                    </div>
                </div>
            </header>

            {/* CONTENT */}
            <section className="mx-auto max-w-6xl px-6 py-10">
                {/* TITLE */}
                <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-wider text-[#64748B]">
                            INTERVIEW PRACTICE
                        </p>

                        <h1 className="mt-2 text-3xl font-extrabold md:text-4xl">
                            Mock Interviews
                        </h1>

                        <p className="mt-2 text-[#64748B]">
                            View your previous interview
                            sessions and track your
                            performance.
                        </p>
                    </div>

                    <Link
                        href="/dashboard"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3 font-semibold text-white transition hover:bg-[#1E293B]"
                    >
                        <Plus className="h-5 w-5" />
                        Start New Interview
                    </Link>
                </div>

                {/* ERROR */}
                {error && (
                    <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">
                        <p className="font-semibold">
                            Unable to load interviews
                        </p>

                        <p className="mt-1 text-sm">
                            {error}
                        </p>
                    </div>
                )}

                {/* STATS */}
                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {/* TOTAL */}
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-[#64748B]">
                                    Total Interviews
                                </p>

                                <p className="mt-1 text-3xl font-extrabold">
                                    {loading
                                        ? "—"
                                        : sessions.length}
                                </p>
                            </div>

                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F172A]">
                                <Mic className="h-5 w-5 text-white" />
                            </div>
                        </div>
                    </div>

                    {/* AVERAGE */}
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-[#64748B]">
                                    Average Score
                                </p>

                                <p className="mt-1 text-3xl font-extrabold">
                                    {loading
                                        ? "—"
                                        : averageScore > 0
                                            ? `${averageScore}%`
                                            : "—"}
                                </p>
                            </div>

                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F172A]">
                                <Trophy className="h-5 w-5 text-white" />
                            </div>
                        </div>
                    </div>

                    {/* BEST */}
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-[#64748B]">
                                    Best Score
                                </p>

                                <p className="mt-1 text-3xl font-extrabold">
                                    {loading
                                        ? "—"
                                        : bestScore > 0
                                            ? `${bestScore}%`
                                            : "—"}
                                </p>
                            </div>

                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F172A]">
                                <Trophy className="h-5 w-5 text-white" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* SEARCH */}
                <div className="mb-6 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                    <div className="flex flex-col gap-3 md:flex-row">
                        <div className="relative flex-1">
                            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />

                            <input
                                type="text"
                                value={search}
                                onChange={(event) =>
                                    setSearch(
                                        event.target.value
                                    )
                                }
                                placeholder="Search interviews..."
                                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-3 pl-11 pr-4 outline-none transition focus:border-[#64748B]"
                            />
                        </div>

                        <select
                            value={typeFilter}
                            onChange={(event) =>
                                setTypeFilter(
                                    event.target.value
                                )
                            }
                            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm outline-none"
                        >
                            <option value="all">
                                All Types
                            </option>

                            <option value="technical">
                                Technical
                            </option>

                            <option value="hr">
                                HR
                            </option>
                        </select>
                    </div>
                </div>

                {/* LOADING */}
                {loading && (
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center shadow-sm">
                        <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#64748B]" />

                        <p className="mt-4 text-sm text-[#64748B]">
                            Loading your interview history...
                        </p>
                    </div>
                )}

                {/* EMPTY */}
                {!loading &&
                    !error &&
                    filteredSessions.length === 0 && (
                        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center shadow-sm">
                            <Mic className="mx-auto h-10 w-10 text-[#94A3B8]" />

                            <h2 className="mt-4 text-xl font-bold">
                                No interviews found
                            </h2>

                            <p className="mt-2 text-sm text-[#64748B]">
                                {sessions.length === 0
                                    ? "Start your first mock interview to see it here."
                                    : "Try changing your search or filter."}
                            </p>

                            {sessions.length === 0 && (
                                <Link
                                    href="/dashboard"
                                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
                                >
                                    <Plus className="h-4 w-4" />
                                    Start Interview
                                </Link>
                            )}
                        </div>
                    )}

                {/* INTERVIEW LIST */}
                {!loading &&
                    filteredSessions.length > 0 && (
                        <div className="space-y-4">
                            {filteredSessions.map(
                                (session) => (
                                    <div
                                        key={
                                            session.session_id
                                        }
                                        className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition hover:shadow-md"
                                    >
                                        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                                            {/* INTERVIEW INFO */}
                                            <div className="flex items-start gap-4">
                                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0F172A]">
                                                    <Mic className="h-5 w-5 text-white" />
                                                </div>

                                                <div>
                                                    <div className="flex flex-wrap items-center gap-3">
                                                        <h2 className="text-lg font-bold">
                                                            {
                                                                session.role_title
                                                            }
                                                        </h2>

                                                        <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-xs font-semibold text-[#334155]">
                                                            {
                                                                session.track_type
                                                            }
                                                        </span>
                                                    </div>

                                                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-[#64748B]">
                                                        <span className="flex items-center gap-1.5">
                                                            <Calendar className="h-4 w-4" />
                                                            {formatDate(
                                                                session.created_at
                                                            )}
                                                        </span>

                                                        <span>
                                                            {
                                                                session.difficulty
                                                            }
                                                        </span>
                                                    </div>

                                                    <div className="mt-3">
                                                        <span
                                                            className={`inline-flex items-center gap-1.5 text-sm font-medium ${session.status?.toLowerCase() ===
                                                                    "completed"
                                                                    ? "text-emerald-600"
                                                                    : "text-amber-600"
                                                                }`}
                                                        >
                                                            <span className="h-2 w-2 rounded-full bg-current" />

                                                            {formatStatus(
                                                                session.status
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* SCORE */}
                                            <div className="flex items-center justify-between gap-8 lg:justify-end">
                                                <div className="text-center">
                                                    <p className="text-2xl font-extrabold">
                                                        {getScore(
                                                            session.overall_score
                                                        )}
                                                    </p>

                                                    <p className="mt-1 text-xs text-[#64748B]">
                                                        Score
                                                    </p>
                                                </div>

                                                <Link
                                                    href={`/interview/${session.session_id}`}
                                                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] px-4 py-2.5 text-sm font-semibold transition hover:bg-[#F8FAFC]"
                                                >
                                                    View Details

                                                    <ChevronRight className="h-4 w-4" />
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                )
                            )}
                        </div>
                    )}

                {/* BOTTOM CTA */}
                <div className="mt-8 rounded-2xl bg-[#0F172A] p-6 text-white">
                    <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                        <div>
                            <h2 className="text-lg font-bold">
                                Ready for another interview?
                            </h2>

                            <p className="mt-1 text-sm text-[#B4C0D1]">
                                Practice again and improve your
                                interview performance.
                            </p>
                        </div>

                        <Link
                            href="/dashboard"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-[#0F172A] transition hover:bg-[#E2E8F0]"
                        >
                            <Plus className="h-4 w-4" />
                            Start Interview
                        </Link>
                    </div>
                </div>
            </section>
        </main>
    );
}