"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { API_BASE_URL } from "@/lib/api";
import {
    AlertCircle,
    ArrowRight,
    Award,
    Calendar,
    CheckCircle2,
    ChevronRight,
    Code2,
    FileText,
    FolderGit2,
    HelpCircle,
    Layers,
    Loader2,
    Mic,
    Plus,
    Search,
    Sparkles,
    Target,
    Trophy,
    UserCheck,
    Users,
} from "lucide-react";

interface ResumeSummary {
    has_resume: boolean;
    resume_id?: number;
    file_name?: string;
    created_at?: string;
    projects?: Array<{ name: string; description: string; tech_stack: string }>;
    skills?: {
        languages?: string[];
        frameworks?: string[];
        databases?: string[];
        tools?: string[];
    };
    summary?: string;
    detected_roles?: string[];
}

interface InterviewSession {
    session_id: number;
    role_title: string;
    track_type: string;
    category?: string;
    difficulty: string;
    selected_project?: string;
    status: string;
    overall_score: number | null;
    created_at: string;
    questions_count?: number;
}

type CategoryType = "technical" | "project_based" | "hr" | "resume_cross_question";

export default function MockInterviewsPage() {
    const router = useRouter();

    // Data states
    const [resumeData, setResumeData] = useState<ResumeSummary | null>(null);
    const [sessions, setSessions] = useState<InterviewSession[]>([]);
    const [loadingResume, setLoadingResume] = useState(true);
    const [loadingSessions, setLoadingSessions] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Active Category Selection
    const [activeCategory, setActiveCategory] = useState<CategoryType>("technical");

    // Form inputs per category
    const [roleTitle, setRoleTitle] = useState("Software Developer");
    const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");
    const [questionLimit, setQuestionLimit] = useState(10);
    const [selectedProject, setSelectedProject] = useState<string>("");
    const [customProject, setCustomProject] = useState<string>("");

    // History filter and search
    const [search, setSearch] = useState("");
    const [historyFilter, setHistoryFilter] = useState("all");

    useEffect(() => {
        const token = localStorage.getItem("mockmate_token");
        if (!token) {
            router.push("/login");
            return;
        }

        fetchResumeSummary();
        fetchSessions();
    }, [router]);

    const getAuthHeaders = () => {
        const token = localStorage.getItem("mockmate_token") || "";
        return {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        };
    };

    const fetchResumeSummary = async () => {
        try {
            setLoadingResume(true);
            const res = await fetch(`${API_BASE_URL}/api/interview/resume-summary`, {
                headers: getAuthHeaders(),
            });
            if (res.status === 401) {
                localStorage.removeItem("mockmate_token");
                router.push("/login");
                return;
            }
            const data: ResumeSummary = await res.json();
            setResumeData(data);

            if (data.projects && data.projects.length > 0) {
                setSelectedProject(data.projects[0].name);
            }
            if (data.detected_roles && data.detected_roles.length > 0) {
                setRoleTitle(data.detected_roles[0]);
            }
        } catch (err) {
            console.error("Failed to load resume summary:", err);
        } finally {
            setLoadingResume(false);
        }
    };

    const fetchSessions = async () => {
        try {
            setLoadingSessions(true);
            const res = await fetch(`${API_BASE_URL}/api/interview/sessions`, {
                headers: getAuthHeaders(),
            });
            if (res.ok) {
                const data = await res.json();
                setSessions(data.sessions || []);
            }
        } catch (err) {
            console.error("Failed to fetch sessions:", err);
        } finally {
            setLoadingSessions(false);
        }
    };

    const handleStartInterview = async (cat: CategoryType) => {
        setError(null);

        if (!resumeData || !resumeData.has_resume) {
            setError("Please upload your resume in My Resume before starting an interview.");
            return;
        }

        let projName = "";
        if (cat === "project_based") {
            projName = customProject.trim() || selectedProject.trim();
            if (!projName) {
                setError("Please select or enter a project from your resume.");
                return;
            }
        }

        try {
            setGenerating(true);

            const payload = {
                category: cat,
                difficulty: cat === "hr" || cat === "resume_cross_question" ? "Medium" : difficulty,
                role_title: roleTitle.trim() || "Software Engineer",
                selected_project: projName || null,
                resume_id: resumeData.resume_id || null,
                question_limit: questionLimit,
            };

            const response = await fetch(`${API_BASE_URL}/api/interview/generate`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Failed to generate interview questions.");
            }

            // Open the session with its first adaptive question
            router.push(`/interview/${data.session_id}`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to start interview.");
            setGenerating(false);
        }
    };

    // Filtered sessions for history
    const filteredSessions = useMemo(() => {
        return sessions.filter((s) => {
            const query = search.toLowerCase().trim();
            const matchesQuery =
                s.role_title.toLowerCase().includes(query) ||
                s.track_type.toLowerCase().includes(query) ||
                (s.selected_project && s.selected_project.toLowerCase().includes(query));

            const matchesType =
                historyFilter === "all" || s.track_type.toLowerCase() === historyFilter.toLowerCase();

            return matchesQuery && matchesType;
        });
    }, [sessions, search, historyFilter]);

    // Statistics
    const completedSessions = sessions.filter(
        (s) => s.status?.toLowerCase() === "completed"
    );
    const validScores = completedSessions
        .map((s) => Number(s.overall_score))
        .filter((n) => !Number.isNaN(n) && n > 0);

    const averageScore =
        validScores.length > 0
            ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length)
            : 0;
    const bestScore = validScores.length > 0 ? Math.max(...validScores) : 0;

    const formatDate = (dateStr: string) => {
        if (!dateStr) return "Recent";
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return "Recent";
        return d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    };

    const getCategoryBadge = (track: string) => {
        const t = (track || "").toLowerCase();
        if (t === "technical") {
            return {
                label: "Technical",
                bg: "bg-blue-50 text-blue-700 border-blue-200",
                icon: Code2,
            };
        } else if (t === "project_based") {
            return {
                label: "Project-Based",
                bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
                icon: FolderGit2,
            };
        } else if (t === "hr") {
            return {
                label: "HR Interview",
                bg: "bg-purple-50 text-purple-700 border-purple-200",
                icon: Users,
            };
        } else {
            return {
                label: "Cross-Questioning",
                bg: "bg-amber-50 text-amber-700 border-amber-200",
                icon: Target,
            };
        }
    };

    return (
        <AppShell>
            <main className="min-h-screen bg-[#F8FAFC] pb-16 text-[#0F172A]">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8">
                    {/* PAGE TITLE */}
                    <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                        <div>
                            <div className="inline-flex items-center gap-2 rounded-full bg-[#0F172A]/5 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                                Adaptive AI Mock Interviews
                            </div>
                            <h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl text-[#0F172A]">
                                Mock Interviews
                            </h1>
                            <p className="mt-2 text-sm md:text-base text-[#64748B]">
                                Practice personalized interviews that adjust to your answers across 4 specialized categories.
                            </p>
                        </div>
                    </div>

                    {/* RESUME STATUS NOTIFICATION */}
                    {loadingResume ? (
                        <div className="mb-8 flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                            <span className="text-sm font-medium text-[#64748B]">
                                Checking uploaded resume...
                            </span>
                        </div>
                    ) : !resumeData?.has_resume ? (
                        <div className="mb-8 rounded-2xl border border-amber-300 bg-amber-50/80 p-6 shadow-sm">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-start gap-4">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
                                        <AlertCircle className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-amber-950">
                                            Resume Required to Personalize Interviews
                                        </h3>
                                        <p className="mt-1 text-sm text-amber-800">
                                            MockMate generates real interview questions based on the technical skills, projects, and achievements in your resume. Please upload your resume in <strong>My Resume</strong> to start.
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href="/resume"
                                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
                                >
                                    <FileText className="h-4 w-4" />
                                    Upload in My Resume
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="mb-8 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                                <div className="flex items-start gap-4">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                                        <CheckCircle2 className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                                                Active Resume Loaded
                                            </span>
                                            <span className="text-sm font-bold text-[#0F172A]">
                                                {resumeData.file_name}
                                            </span>
                                        </div>
                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                            {resumeData.skills?.languages?.slice(0, 4).map((lang) => (
                                                <span
                                                    key={lang}
                                                    className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-xs font-semibold text-[#334155]"
                                                >
                                                    {lang}
                                                </span>
                                            ))}
                                            {resumeData.skills?.frameworks?.slice(0, 3).map((fw) => (
                                                <span
                                                    key={fw}
                                                    className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-xs font-semibold text-[#334155]"
                                                >
                                                    {fw}
                                                </span>
                                            ))}
                                            {resumeData.projects && resumeData.projects.length > 0 && (
                                                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                                                    {resumeData.projects.length} Project{resumeData.projects.length > 1 ? "s" : ""} Detected
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <Link
                                    href="/resume"
                                    className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800"
                                >
                                    Manage Resume <ChevronRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        </div>
                    )}

                    {/* ERROR BANNER */}
                    {error && (
                        <div className="mb-6 flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            <div className="flex items-center gap-2">
                                <AlertCircle className="h-5 w-5 shrink-0" />
                                <span>{error}</span>
                            </div>
                            <button
                                onClick={() => setError(null)}
                                className="text-xs font-bold uppercase tracking-wider text-red-800 hover:underline"
                            >
                                Dismiss
                            </button>
                        </div>
                    )}

                    {/* 4 INTERVIEW CATEGORIES GRID */}
                    <div className="mb-10">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-[#0F172A]">
                                Select Interview Category
                            </h2>
                            <span className="text-xs font-medium text-[#64748B]">
                                5 to 15 adaptive questions per session
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
                            {/* CATEGORY 1: TECHNICAL INTERVIEW */}
                            <div
                                onClick={() => setActiveCategory("technical")}
                                className={`cursor-pointer rounded-2xl border p-6 transition-all shadow-sm ${
                                    activeCategory === "technical"
                                        ? "border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20"
                                        : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:shadow-md"
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                                        <Code2 className="h-6 w-6" />
                                    </div>
                                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                                        Tech Stack
                                    </span>
                                </div>
                                <h3 className="mt-4 text-lg font-bold text-[#0F172A]">
                                    Technical Interview
                                </h3>
                                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                                    Questions based on the programming languages, frameworks, databases, and tools on your resume.
                                </p>
                                <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-blue-600">
                                    Easy, Medium, Hard <ChevronRight className="h-3.5 w-3.5" />
                                </div>
                            </div>

                            {/* CATEGORY 2: PROJECT-BASED INTERVIEW */}
                            <div
                                onClick={() => setActiveCategory("project_based")}
                                className={`cursor-pointer rounded-2xl border p-6 transition-all shadow-sm ${
                                    activeCategory === "project_based"
                                        ? "border-emerald-600 bg-emerald-50/40 ring-2 ring-emerald-600/20"
                                        : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:shadow-md"
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                                        <FolderGit2 className="h-6 w-6" />
                                    </div>
                                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                                        Architecture
                                    </span>
                                </div>
                                <h3 className="mt-4 text-lg font-bold text-[#0F172A]">
                                    Project-Based Interview
                                </h3>
                                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                                    Select a project from your resume and answer questions about its architecture, implementation, challenges, and improvements.
                                </p>
                                <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                                    Project Deep-Dive <ChevronRight className="h-3.5 w-3.5" />
                                </div>
                            </div>

                            {/* CATEGORY 3: HR INTERVIEW */}
                            <div
                                onClick={() => setActiveCategory("hr")}
                                className={`cursor-pointer rounded-2xl border p-6 transition-all shadow-sm ${
                                    activeCategory === "hr"
                                        ? "border-purple-600 bg-purple-50/40 ring-2 ring-purple-600/20"
                                        : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:shadow-md"
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-600 text-white shadow-sm">
                                        <Users className="h-6 w-6" />
                                    </div>
                                    <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-800">
                                        Behavioral
                                    </span>
                                </div>
                                <h3 className="mt-4 text-lg font-bold text-[#0F172A]">
                                    HR Interview
                                </h3>
                                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                                    Questions on self-introduction, strengths, weaknesses, teamwork, career goals, and job motivation based on your resume.
                                </p>
                                <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-purple-600">
                                    Culture & Fit <ChevronRight className="h-3.5 w-3.5" />
                                </div>
                            </div>

                            {/* CATEGORY 4: RESUME CROSS-QUESTIONING */}
                            <div
                                onClick={() => setActiveCategory("resume_cross_question")}
                                className={`cursor-pointer rounded-2xl border p-6 transition-all shadow-sm ${
                                    activeCategory === "resume_cross_question"
                                        ? "border-amber-600 bg-amber-50/40 ring-2 ring-amber-600/20"
                                        : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:shadow-md"
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-600 text-white shadow-sm">
                                        <Target className="h-6 w-6" />
                                    </div>
                                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                                        Verification
                                    </span>
                                </div>
                                <h3 className="mt-4 text-lg font-bold text-[#0F172A]">
                                    Resume Cross-Questioning
                                </h3>
                                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                                    Deeper follow-up questions probing the skills, projects, achievements, and claims written on your resume.
                                </p>
                                <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-amber-600">
                                    Deep Scrutiny <ChevronRight className="h-3.5 w-3.5" />
                                </div>
                            </div>
                        </div>

                        {/* INTERVIEW CONFIGURATION & LAUNCH PANEL */}
                        <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                                <div className="flex-1 space-y-4">
                                    {/* Active Category Header */}
                                    <div className="flex flex-wrap items-center gap-3">
                                        <span className="rounded-lg bg-[#0F172A] px-3 py-1 text-xs font-bold text-white">
                                            {activeCategory === "technical" && "Technical Interview"}
                                            {activeCategory === "project_based" && "Project-Based Interview"}
                                            {activeCategory === "hr" && "HR Interview"}
                                            {activeCategory === "resume_cross_question" && "Resume Cross-Questioning"}
                                        </span>
                                        <span className="text-sm font-semibold text-[#64748B]">
                                            One question at a time, adapted with OpenAI
                                        </span>
                                    </div>

                                    {/* Inputs for Technical and others */}
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        {/* Target Role input */}
                                        <div>
                                            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B]">
                                                Target Position / Role
                                            </label>
                                            <input
                                                type="text"
                                                value={roleTitle}
                                                onChange={(e) => setRoleTitle(e.target.value)}
                                                placeholder="e.g. Full Stack Developer, Data Engineer"
                                                className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#0F172A] outline-none transition focus:border-[#0F172A] focus:bg-white"
                                            />
                                        </div>

                                        {/* Difficulty Selector (For Technical and Project-Based) */}
                                        {(activeCategory === "technical" || activeCategory === "project_based") ? (
                                            <div>
                                                <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B]">
                                                    Difficulty Tier
                                                </label>
                                                <div className="mt-1.5 flex gap-2">
                                                    {(["Easy", "Medium", "Hard"] as const).map((lvl) => (
                                                        <button
                                                            key={lvl}
                                                            type="button"
                                                            onClick={() => setDifficulty(lvl)}
                                                            className={`flex-1 rounded-xl py-2.5 text-xs font-bold transition ${
                                                                difficulty === lvl
                                                                    ? "bg-[#0F172A] text-white shadow-sm"
                                                                    : "border border-[#CBD5E1] bg-[#F8FAFC] text-[#334155] hover:bg-slate-100"
                                                            }`}
                                                        >
                                                            {lvl}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : (
                                            <div>
                                                <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B]">
                                                    Focus Area
                                                </label>
                                                <div className="mt-1.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#475569]">
                                                    {activeCategory === "hr"
                                                        ? "Behavioral, Teamwork & Motivation"
                                                        : "Authenticity & Claim Verification"}
                                                </div>
                                            </div>
                                        )}

                                        <div>
                                            <label htmlFor="question-limit" className="block text-xs font-bold uppercase tracking-wider text-[#64748B]">
                                                Maximum Questions
                                            </label>
                                            <select
                                                id="question-limit"
                                                value={questionLimit}
                                                onChange={(e) => setQuestionLimit(Number(e.target.value))}
                                                className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#0F172A] outline-none focus:border-[#0F172A] focus:bg-white"
                                            >
                                                {Array.from({ length: 11 }, (_, index) => index + 5).map((count) => (
                                                    <option key={count} value={count}>{count} questions</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    {/* Specific for Project-Based: Select Project from Resume */}
                                    {activeCategory === "project_based" && (
                                        <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                                            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900">
                                                Select Project from Resume
                                            </label>
                                            {resumeData?.projects && resumeData.projects.length > 0 ? (
                                                <div className="mt-2 space-y-2">
                                                    <div className="flex flex-wrap gap-2">
                                                        {resumeData.projects.map((proj) => (
                                                            <button
                                                                key={proj.name}
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedProject(proj.name);
                                                                    setCustomProject("");
                                                                }}
                                                                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                                                                    selectedProject === proj.name && !customProject
                                                                        ? "bg-emerald-700 text-white shadow-sm"
                                                                        : "border border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100/50"
                                                                }`}
                                                            >
                                                                {proj.name}
                                                            </button>
                                                        ))}
                                                    </div>
                                                    <div className="mt-2 flex items-center gap-2">
                                                        <span className="text-xs text-emerald-800 font-medium">Or enter custom project:</span>
                                                        <input
                                                            type="text"
                                                            value={customProject}
                                                            onChange={(e) => setCustomProject(e.target.value)}
                                                            placeholder="Type custom project name..."
                                                            className="flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs text-[#0F172A] outline-none"
                                                        />
                                                    </div>
                                                </div>
                                            ) : (
                                                <input
                                                    type="text"
                                                    value={selectedProject}
                                                    onChange={(e) => setSelectedProject(e.target.value)}
                                                    placeholder="Enter the project name from your resume..."
                                                    className="mt-2 w-full rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm text-[#0F172A] outline-none"
                                                />
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* START BUTTON */}
                                <div className="flex flex-col items-center lg:items-end justify-center shrink-0">
                                    <button
                                        onClick={() => handleStartInterview(activeCategory)}
                                        disabled={generating || !resumeData?.has_resume}
                                        className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-[#0F172A] px-7 py-4 text-base font-bold text-white shadow-sm transition hover:bg-[#1E293B] disabled:opacity-50"
                                    >
                                        {generating ? (
                                            <>
                                                <Loader2 className="h-5 w-5 animate-spin" />
                                                <span>Preparing First Question...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Mic className="h-5 w-5" />
                                                <span>Start Adaptive Session</span>
                                                <ArrowRight className="h-4 w-4" />
                                            </>
                                        )}
                                    </button>
                                    <p className="mt-2 text-xs text-[#64748B]">
                                        One question at a time with instant AI feedback
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* OVERALL PERFORMANCE STATS */}
                    <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                                        Completed Interviews
                                    </p>
                                    <p className="mt-1 text-3xl font-extrabold text-[#0F172A]">
                                        {loadingSessions ? "—" : completedSessions.length}
                                    </p>
                                </div>
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                                    <Mic className="h-5 w-5" />
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                                        Average Score
                                    </p>
                                    <p className="mt-1 text-3xl font-extrabold text-[#0F172A]">
                                        {loadingSessions ? "—" : averageScore > 0 ? `${averageScore}%` : "—"}
                                    </p>
                                </div>
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
                                    <Trophy className="h-5 w-5" />
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                                        Best Score
                                    </p>
                                    <p className="mt-1 text-3xl font-extrabold text-[#0F172A]">
                                        {loadingSessions ? "—" : bestScore > 0 ? `${bestScore}%` : "—"}
                                    </p>
                                </div>
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
                                    <Award className="h-5 w-5" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* INTERVIEW HISTORY SECTION */}
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-[#0F172A]">
                                    Interview History
                                </h2>
                                <p className="mt-1 text-xs text-[#64748B]">
                                    Review previous interview sessions, feedback, and final score reports.
                                </p>
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row">
                                <div className="relative">
                                    <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Search history..."
                                        className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-4 text-xs font-medium outline-none focus:border-[#0F172A]"
                                    />
                                </div>

                                <select
                                    value={historyFilter}
                                    onChange={(e) => setHistoryFilter(e.target.value)}
                                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#334155] outline-none"
                                >
                                    <option value="all">All Categories</option>
                                    <option value="technical">Technical</option>
                                    <option value="project_based">Project-Based</option>
                                    <option value="hr">HR Interview</option>
                                    <option value="resume_cross_question">Cross-Questioning</option>
                                </select>
                            </div>
                        </div>

                        {loadingSessions ? (
                            <div className="py-12 text-center text-sm text-[#64748B]">
                                <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#64748B]" />
                                <p className="mt-3">Loading interview history...</p>
                            </div>
                        ) : filteredSessions.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-[#CBD5E1] p-10 text-center">
                                <Mic className="mx-auto h-10 w-10 text-[#94A3B8]" />
                                <h3 className="mt-3 text-base font-bold text-[#0F172A]">
                                    No interview sessions found
                                </h3>
                                <p className="mt-1 text-xs text-[#64748B]">
                                    {sessions.length === 0
                                        ? "Choose a category above and start your first adaptive mock interview."
                                        : "No interviews matched your current filter criteria."}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {filteredSessions.map((session) => {
                                    const badge = getCategoryBadge(session.track_type);
                                    const CategoryIcon = badge.icon;
                                    const isCompleted = session.status?.toLowerCase() === "completed";

                                    return (
                                        <div
                                            key={session.session_id}
                                            className="flex flex-col gap-4 rounded-xl border border-[#E2E8F0] p-4 transition hover:border-[#CBD5E1] hover:bg-[#F8FAFC]/50 sm:flex-row sm:items-center sm:justify-between"
                                        >
                                            <div className="flex items-start gap-3.5">
                                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                                                    <CategoryIcon className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h4 className="font-bold text-[#0F172A]">
                                                            {session.role_title}
                                                        </h4>
                                                        <span
                                                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.bg}`}
                                                        >
                                                            {badge.label}
                                                        </span>
                                                        <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-xs font-semibold text-[#475569]">
                                                            {session.difficulty}
                                                        </span>
                                                    </div>
                                                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                                                        <span className="flex items-center gap-1">
                                                            <Calendar className="h-3.5 w-3.5" />
                                                            {formatDate(session.created_at)}
                                                        </span>
                                                        <span
                                                            className={`inline-flex items-center gap-1 font-semibold ${
                                                                isCompleted
                                                                    ? "text-emerald-600"
                                                                    : "text-amber-600"
                                                            }`}
                                                        >
                                                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                                            {isCompleted ? "Completed" : "In Progress"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between gap-6 sm:justify-end">
                                                <div className="text-right">
                                                    <p className="text-xl font-extrabold text-[#0F172A]">
                                                        {session.overall_score != null && session.overall_score > 0
                                                            ? `${Math.round(session.overall_score)}%`
                                                            : "—"}
                                                    </p>
                                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                                                        Score
                                                    </p>
                                                </div>

                                                <Link
                                                    href={
                                                        isCompleted
                                                            ? `/interview/${session.session_id}/results`
                                                            : `/interview/${session.session_id}`
                                                    }
                                                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] shadow-sm transition hover:bg-[#F8FAFC]"
                                                >
                                                    {isCompleted ? "View Report" : "Resume"}
                                                    <ChevronRight className="h-3.5 w-3.5" />
                                                </Link>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </AppShell>
    );
}