"use client";

import { useEffect, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import AppShell from "@/components/AppShell";
import { API_BASE_URL } from "@/lib/api";
import {
    Play,
    Copy,
    Check,
    Code2,
    Terminal,
    Loader2,
    Sparkles,
    Bookmark,
    CheckCircle2,
    AlertCircle,
    Sliders,
    Layers,
    Send,
    HelpCircle,
    Save,
    FileCode2,
    BarChart2,
    Cpu,
    Zap,
    List,
    Search,
    ChevronRight,
    ArrowLeft,
    RefreshCw,
    X,
    CheckCircle,
    XCircle,
    Clock,
    BookOpen,
    Filter,
    ChevronDown,
    ChevronUp,
    Shuffle,
} from "lucide-react";

// Monaco editor loaded client-side only to avoid SSR issues
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
    ssr: false,
    loading: () => (
        <div className="flex h-[420px] items-center justify-center bg-[#1e1e1e] text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-2 text-xs">Loading Editor...</span>
        </div>
    ),
});

type Difficulty = "Easy" | "Medium" | "Hard";
type Language = "python" | "cpp" | "java" | "javascript";

const ALL_TOPICS = [
    "Arrays",
    "Strings",
    "Linked Lists",
    "Stacks",
    "Queues",
    "Hashing",
    "Sorting",
    "Searching",
    "Recursion",
    "Trees",
    "Graphs",
    "Greedy Algorithms",
    "Dynamic Programming",
    "Backtracking",
] as const;

const LANGUAGE_MONACO_MAP: Record<Language, string> = {
    python: "python",
    cpp: "cpp",
    java: "java",
    javascript: "javascript",
};

const languageLabels: Record<Language, string> = {
    python: "Python 3",
    cpp: "C++",
    java: "Java",
    javascript: "JavaScript",
};

const NAVY = "#0F172A";
const NAVY_SOFT = "#1E3A5F";

interface TestCase {
    input: string;
    expected: string;
}

interface TestResult {
    input: string;
    expected: string;
    actual: string;
    passed: boolean;
    runtime_ms?: number;
}

interface DSAQuestionListItem {
    id: number;
    title: string;
    difficulty: Difficulty;
    topic: string;
    description: string;
    sample_input?: string;
    sample_output?: string;
    constraints?: string;
    test_cases_count?: number;
    is_solved?: boolean;
}

interface DSAQuestionFull extends DSAQuestionListItem {
    input_format?: string;
    output_format?: string;
    explanation?: string;
    starter_code?: Record<string, string>;
    solution_code?: string;
    test_cases?: TestCase[];
}

export default function CodingRoundPage() {
    // ---------------------------------------------------------
    // VIEW STATE
    // ---------------------------------------------------------
    const [viewMode, setViewMode] = useState<"workspace" | "list">("workspace");
    const [showGenerateModal, setShowGenerateModal] = useState(false);

    // ---------------------------------------------------------
    // FILTER & SEARCH STATE
    // ---------------------------------------------------------
    const [selectedDifficultyFilter, setSelectedDifficultyFilter] = useState<string>("All");
    const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>("All");
    const [searchQuery, setSearchQuery] = useState("");

    // ---------------------------------------------------------
    // PROBLEMS LIST STATE
    // ---------------------------------------------------------
    const [problemList, setProblemList] = useState<DSAQuestionListItem[]>([]);
    const [loadingList, setLoadingList] = useState(false);
    const [stats, setStats] = useState({
        total: 0,
        easy: 0,
        medium: 0,
        hard: 0,
        solved: 0,
    });

    // ---------------------------------------------------------
    // CURRENT QUESTION & EDITOR STATE
    // ---------------------------------------------------------
    const [currentQuestion, setCurrentQuestion] = useState<DSAQuestionFull | null>(null);
    const [loadingQuestion, setLoadingQuestion] = useState(false);
    const [generatingQ, setGeneratingQ] = useState(false);
    const [modalTopic, setModalTopic] = useState<string>("Arrays");
    const [modalDifficulty, setModalDifficulty] = useState<Difficulty>("Medium");

    const [language, setLanguage] = useState<Language>("python");
    const [code, setCode] = useState<string>("# Select or generate a question to start coding...");

    // ---------------------------------------------------------
    // CONSOLE & TESTCASE STATE
    // ---------------------------------------------------------
    const [consoleTab, setConsoleTab] = useState<"testcases" | "testresult" | "submission">("testcases");
    const [consoleOpen, setConsoleOpen] = useState(true);
    const [selectedTestCaseIndex, setSelectedTestCaseIndex] = useState(0);
    const [customStdin, setCustomStdin] = useState("");
    const [activeLeftTab, setActiveLeftTab] = useState<"description" | "hints" | "submissions">("description");

    // ---------------------------------------------------------
    // EXECUTION & SUBMISSION STATE
    // ---------------------------------------------------------
    const [isRunning, setIsRunning] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [runResult, setRunResult] = useState<{
        status: "success" | "error" | "info" | "";
        output: string;
        actual?: string;
        expected?: string;
        passed?: boolean | null;
        runtime_ms?: number;
    } | null>(null);

    const [submissionResult, setSubmissionResult] = useState<{
        status: "passed" | "failed" | "";
        output: string;
        ai_feedback: string;
        test_results: TestResult[];
        passed_count: number;
        total_count: number;
        runtime_ms?: number;
    } | null>(null);

    const [copied, setCopied] = useState(false);
    const [saveSnippetSuccess, setSaveSnippetSuccess] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // ---------------------------------------------------------
    // INITIAL LOAD
    // ---------------------------------------------------------
    useEffect(() => {
        loadProblemListAndInitialQuestion();
    }, []);

    const authHeaders = () => {
        const token = typeof window !== "undefined" ? localStorage.getItem("mockmate_token") : null;
        return {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };
    };

    const loadProblemListAndInitialQuestion = async () => {
        try {
            setLoadingList(true);
            const res = await fetch(`${API_BASE_URL}/api/code/dsa-questions`, {
                headers: authHeaders(),
            });
            if (res.ok) {
                const data = await res.json();
                setProblemList(data.questions || []);
                if (data.stats) setStats(data.stats);

                if (data.questions && data.questions.length > 0) {
                    await loadSpecificQuestion(data.questions[0].id);
                } else {
                    await handleGenerateQuestion("Medium", "Arrays");
                }
            } else {
                await handleGenerateQuestion("Medium", "Arrays");
            }
        } catch (err) {
            console.error("Failed to load initial problems:", err);
            await handleGenerateQuestion("Medium", "Arrays");
        } finally {
            setLoadingList(false);
        }
    };

    const loadSpecificQuestion = async (questionId: number) => {
        setLoadingQuestion(true);
        setError(null);
        setRunResult(null);
        setSubmissionResult(null);
        try {
            const res = await fetch(`${API_BASE_URL}/api/code/dsa-questions/${questionId}`, {
                headers: authHeaders(),
            });
            if (!res.ok) throw new Error("Could not load question details");
            const data: DSAQuestionFull = await res.json();
            setCurrentQuestion(data);
            setSelectedTestCaseIndex(0);
            setCustomStdin(data.sample_input || "");

            // Apply starter code for active language
            if (data.starter_code && data.starter_code[language]) {
                setCode(data.starter_code[language]);
            } else if (data.starter_code && data.starter_code.python) {
                setCode(data.starter_code.python);
            } else {
                setCode(`# Solve: ${data.title}\nimport sys\n\ndef solve():\n    pass\n\nif __name__ == '__main__':\n    solve()\n`);
            }
            setViewMode("workspace");
            setConsoleTab("testcases");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error loading question");
        } finally {
            setLoadingQuestion(false);
        }
    };

    // ---------------------------------------------------------
    // DYNAMIC QUESTION GENERATION (OpenAI)
    // ---------------------------------------------------------
    const handleGenerateQuestion = async (
        diff: Difficulty = modalDifficulty,
        top: string = modalTopic
    ) => {
        setGeneratingQ(true);
        setError(null);
        setRunResult(null);
        setSubmissionResult(null);
        try {
            const res = await fetch(`${API_BASE_URL}/api/code/generate-dsa`, {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify({
                    difficulty: diff,
                    topic: top,
                    language: language,
                    force_new: true,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Failed to generate dynamic question.");

            setCurrentQuestion(data);
            setSelectedTestCaseIndex(0);
            setCustomStdin(data.sample_input || "");

            // Apply starter code
            if (data.starter_code && data.starter_code[language]) {
                setCode(data.starter_code[language]);
            } else if (data.starter_code && data.starter_code.python) {
                setCode(data.starter_code.python);
            } else {
                setCode(`# Solve: ${data.title}\nimport sys\n\ndef solve():\n    pass\n\nif __name__ == '__main__':\n    solve()\n`);
            }

            // Refresh problem list to include newly generated problem
            fetchProblemList();
            setShowGenerateModal(false);
            setViewMode("workspace");
            setConsoleTab("testcases");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error generating question with OpenAI");
        } finally {
            setGeneratingQ(false);
        }
    };

    const fetchProblemList = async () => {
        try {
            const params = new URLSearchParams();
            if (selectedDifficultyFilter !== "All") params.set("difficulty", selectedDifficultyFilter);
            if (selectedTopicFilter !== "All") params.set("topic", selectedTopicFilter);
            if (searchQuery.trim()) params.set("search", searchQuery.trim());

            const res = await fetch(`${API_BASE_URL}/api/code/dsa-questions?${params.toString()}`, {
                headers: authHeaders(),
            });
            if (res.ok) {
                const data = await res.json();
                setProblemList(data.questions || []);
                if (data.stats) setStats(data.stats);
            }
        } catch (err) {
            console.error("Failed to fetch problems:", err);
        }
    };

    useEffect(() => {
        if (viewMode === "list") {
            fetchProblemList();
        }
    }, [selectedDifficultyFilter, selectedTopicFilter, searchQuery, viewMode]);

    const handleLanguageChange = (newLang: Language) => {
        setLanguage(newLang);
        if (currentQuestion?.starter_code && currentQuestion.starter_code[newLang]) {
            setCode(currentQuestion.starter_code[newLang]);
        }
    };

    const handleResetCode = () => {
        if (!currentQuestion) return;
        if (currentQuestion.starter_code && currentQuestion.starter_code[language]) {
            setCode(currentQuestion.starter_code[language]);
        } else {
            setCode(`# Solve: ${currentQuestion.title}\nimport sys\n\ndef solve():\n    pass\n\nif __name__ == '__main__':\n    solve()\n`);
        }
    };

    // ---------------------------------------------------------
    // RUN CODE (LeetCode style per-testcase execution)
    // ---------------------------------------------------------
    const handleRunCode = async () => {
        setIsRunning(true);
        setError(null);
        setConsoleOpen(true);
        setConsoleTab("testresult");

        const activeTestCase = currentQuestion?.test_cases?.[selectedTestCaseIndex];
        const stdinToRun = customStdin || activeTestCase?.input || currentQuestion?.sample_input || "";
        const expectedToCompare = activeTestCase?.expected || currentQuestion?.sample_output || "";

        try {
            const res = await fetch(`${API_BASE_URL}/api/code/run`, {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify({
                    code,
                    language,
                    stdin: stdinToRun,
                    expected_output: expectedToCompare,
                    question_id: currentQuestion?.id,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Execution failed.");

            setRunResult({
                status: data.status,
                output: data.output || "(No stdout produced)",
                actual: data.actual,
                expected: data.expected,
                passed: data.passed,
                runtime_ms: data.runtime_ms,
            });
        } catch (err) {
            setRunResult({
                status: "error",
                output: err instanceof TypeError
                    ? `Could not reach the MockMate API at ${API_BASE_URL}. Check NEXT_PUBLIC_API_URL, backend availability, and CORS configuration.`
                    : err instanceof Error ? err.message : "Execution failed",
                passed: false,
            });
        } finally {
            setIsRunning(false);
        }
    };

    // ---------------------------------------------------------
    // SUBMIT SOLUTION (Full Test Suite Evaluation & AI Review)
    // ---------------------------------------------------------
    const handleSubmitSolution = async () => {
        if (!currentQuestion) return;
        setIsSubmitting(true);
        setError(null);
        setConsoleOpen(true);
        setConsoleTab("submission");

        try {
            const res = await fetch(`${API_BASE_URL}/api/code/submit-dsa`, {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify({
                    question_id: currentQuestion.id,
                    code,
                    language,
                    title: currentQuestion.title,
                    topic: currentQuestion.topic,
                    difficulty: currentQuestion.difficulty,
                    save_to_snippets: true,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Submission failed.");

            setSubmissionResult({
                status: data.status,
                output: data.output || "Evaluation finished.",
                ai_feedback: data.ai_feedback || "Solution submitted successfully.",
                test_results: data.test_results || [],
                passed_count: data.passed_count || 0,
                total_count: data.total_count || 0,
                runtime_ms: data.runtime_ms,
            });

            if (data.status === "passed") {
                setSaveSnippetSuccess(true);
                setTimeout(() => setSaveSnippetSuccess(false), 4000);
            }
        } catch (err) {
            setError(
                err instanceof TypeError
                    ? `Could not reach the MockMate API at ${API_BASE_URL}. Check NEXT_PUBLIC_API_URL, backend availability, and CORS configuration.`
                    : err instanceof Error ? err.message : "Submission error"
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSaveToSnippetsOnly = async () => {
        const token = localStorage.getItem("mockmate_token");
        if (!token) {
            setError("Please sign in to save snippets.");
            return;
        }

        try {
            const res = await fetch(`${API_BASE_URL}/api/snippets`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    title: `${currentQuestion?.title || "DSA Solution"} (${languageLabels[language]})`,
                    language: languageLabels[language],
                    tags: ["DSA", currentQuestion?.topic || "Arrays", currentQuestion?.difficulty || "Medium"],
                    code,
                }),
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.detail || "Failed to save snippet.");
            }
            setSaveSnippetSuccess(true);
            setTimeout(() => setSaveSnippetSuccess(false), 3000);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Save failed");
        }
    };

    const copyCode = async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    const handlePickRandomProblem = () => {
        if (problemList.length === 0) return;
        const randomIndex = Math.floor(Math.random() * problemList.length);
        loadSpecificQuestion(problemList[randomIndex].id);
    };

    // Difficulty Styling Tokens
    const difficultyStyles: Record<Difficulty, { badge: string; dot: string; text: string; bg: string }> = {
        Easy: {
            badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
            dot: "bg-emerald-500",
            text: "text-emerald-700",
            bg: "bg-emerald-500",
        },
        Medium: {
            badge: "bg-amber-50 text-amber-700 border-amber-200",
            dot: "bg-amber-500",
            text: "text-amber-700",
            bg: "bg-amber-500",
        },
        Hard: {
            badge: "bg-rose-50 text-rose-700 border-rose-200",
            dot: "bg-rose-500",
            text: "text-rose-700",
            bg: "bg-rose-500",
        },
    };

    // Filtered Problems for List View
    const filteredProblems = useMemo(() => {
        return problemList.filter((p) => {
            const matchDiff = selectedDifficultyFilter === "All" || p.difficulty === selectedDifficultyFilter;
            const matchTopic = selectedTopicFilter === "All" || p.topic.toLowerCase() === selectedTopicFilter.toLowerCase();
            const matchSearch =
                !searchQuery.trim() ||
                p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                p.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
                p.description.toLowerCase().includes(searchQuery.toLowerCase());
            return matchDiff && matchTopic && matchSearch;
        });
    }, [problemList, selectedDifficultyFilter, selectedTopicFilter, searchQuery]);

    return (
        <AppShell>
            <div className="min-h-screen bg-[#F1F5F9] text-slate-900">

                {/* ── Top App Bar ────────────────────────────────────────── */}
                <div className="border-b border-slate-200 bg-white px-6 py-3.5 shadow-sm">
                    <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4">
                        {/* Left: View toggle & title */}
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setViewMode(viewMode === "workspace" ? "list" : "workspace")}
                                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-100"
                            >
                                {viewMode === "workspace" ? (
                                    <>
                                        <List className="h-4 w-4 text-slate-500" />
                                        <span>Problem List</span>
                                    </>
                                ) : (
                                    <>
                                        <ArrowLeft className="h-4 w-4 text-slate-500" />
                                        <span>Back to Code Editor</span>
                                    </>
                                )}
                            </button>

                            <div className="h-5 w-px bg-slate-200" />

                            {viewMode === "workspace" && currentQuestion ? (
                                <div className="flex items-center gap-2.5">
                                    <span className="font-mono text-xs font-semibold text-slate-400">
                                        #{currentQuestion.id}
                                    </span>
                                    <h1 className="text-base font-bold text-slate-900">
                                        {currentQuestion.title}
                                    </h1>
                                    <span
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                                            difficultyStyles[currentQuestion.difficulty]?.badge
                                        }`}
                                    >
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                difficultyStyles[currentQuestion.difficulty]?.dot
                                            }`}
                                        />
                                        {currentQuestion.difficulty}
                                    </span>
                                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                                        {currentQuestion.topic}
                                    </span>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <Code2 className="h-5 w-5 text-slate-700" />
                                    <h1 className="text-base font-bold text-slate-900">
                                        Coding Assessment & DSA Practice
                                    </h1>
                                </div>
                            )}
                        </div>

                        {/* Right: Quick actions */}
                        <div className="flex items-center gap-2.5">
                            <button
                                onClick={handlePickRandomProblem}
                                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
                                title="Pick a random problem from the catalog"
                            >
                                <Shuffle className="h-3.5 w-3.5 text-slate-500" />
                                <span>Random</span>
                            </button>

                            <button
                                onClick={() => setShowGenerateModal(true)}
                                className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                style={{ backgroundColor: NAVY }}
                            >
                                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                                <span>Generate AI Problem</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* ── Global Alerts ─────────────────────────────────────── */}
                <div className="mx-auto max-w-[1600px] px-6">
                    {error && (
                        <div className="mt-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700">
                            <div className="flex items-center gap-2">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                <span>{error}</span>
                            </div>
                            <button onClick={() => setError(null)} className="text-red-500 hover:text-red-800">
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    )}
                    {saveSnippetSuccess && (
                        <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800">
                            <div className="flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                                <span>
                                    Solution accepted and saved to your <strong>Code Snippets</strong> library!
                                </span>
                            </div>
                            <button onClick={() => setSaveSnippetSuccess(false)} className="text-emerald-600 hover:text-emerald-900">
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    )}
                </div>

                {/* ========================================================
                    VIEW 1: LEETCODE WORKSPACE
                ======================================================== */}
                {viewMode === "workspace" && (
                    <main className="mx-auto max-w-[1600px] p-6">
                        {loadingQuestion ? (
                            <div className="flex h-[600px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white shadow-sm">
                                <Loader2 className="h-8 w-8 animate-spin text-slate-600" />
                                <p className="text-sm font-bold text-slate-700">Loading Problem...</p>
                            </div>
                        ) : currentQuestion ? (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">

                                {/* ─── LEFT: Problem Description & Editorial (5 cols) ─── */}
                                <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-5">
                                    {/* Tabs Header */}
                                    <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2">
                                        <button
                                            onClick={() => setActiveLeftTab("description")}
                                            className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-bold transition ${
                                                activeLeftTab === "description"
                                                    ? "border-slate-900 text-slate-900"
                                                    : "border-transparent text-slate-400 hover:text-slate-700"
                                            }`}
                                        >
                                            <BookOpen className="h-3.5 w-3.5" />
                                            <span>Description</span>
                                        </button>

                                        <button
                                            onClick={() => setActiveLeftTab("hints")}
                                            className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-bold transition ${
                                                activeLeftTab === "hints"
                                                    ? "border-slate-900 text-slate-900"
                                                    : "border-transparent text-slate-400 hover:text-slate-700"
                                            }`}
                                        >
                                            <Zap className="h-3.5 w-3.5" />
                                            <span>Hints & Approach</span>
                                        </button>

                                        <button
                                            onClick={() => setActiveLeftTab("submissions")}
                                            className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-bold transition ${
                                                activeLeftTab === "submissions"
                                                    ? "border-slate-900 text-slate-900"
                                                    : "border-transparent text-slate-400 hover:text-slate-700"
                                            }`}
                                        >
                                            <Clock className="h-3.5 w-3.5" />
                                            <span>AI Review</span>
                                            {submissionResult && (
                                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                            )}
                                        </button>
                                    </div>

                                    {/* Tab Body */}
                                    <div className="flex-1 overflow-y-auto p-6 text-sm text-slate-700" style={{ maxHeight: "calc(100vh - 200px)" }}>
                                        {/* Description Tab */}
                                        {activeLeftTab === "description" && (
                                            <div className="space-y-6">
                                                <div>
                                                    <div className="mb-2 flex items-center gap-2">
                                                        <span
                                                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                                                                difficultyStyles[currentQuestion.difficulty]?.badge
                                                            }`}
                                                        >
                                                            <span
                                                                className={`h-1.5 w-1.5 rounded-full ${
                                                                    difficultyStyles[currentQuestion.difficulty]?.dot
                                                                }`}
                                                            />
                                                            {currentQuestion.difficulty}
                                                        </span>
                                                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                                                            {currentQuestion.topic}
                                                        </span>
                                                    </div>
                                                    <h2 className="text-xl font-bold tracking-tight text-slate-900">
                                                        {currentQuestion.title}
                                                    </h2>
                                                </div>

                                                {/* Problem Statement */}
                                                <div className="whitespace-pre-wrap leading-relaxed text-slate-800">
                                                    {currentQuestion.description}
                                                </div>

                                                {/* Input / Output Format */}
                                                {(currentQuestion.input_format || currentQuestion.output_format) && (
                                                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-3">
                                                        {currentQuestion.input_format && (
                                                            <div>
                                                                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                                                    Input Format
                                                                </h4>
                                                                <p className="mt-1 font-mono text-xs text-slate-700">
                                                                    {currentQuestion.input_format}
                                                                </p>
                                                            </div>
                                                        )}
                                                        {currentQuestion.output_format && (
                                                            <div>
                                                                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                                                    Output Format
                                                                </h4>
                                                                <p className="mt-1 font-mono text-xs text-slate-700">
                                                                    {currentQuestion.output_format}
                                                                </p>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Formatted Examples */}
                                                {currentQuestion.sample_input && (
                                                    <div className="space-y-3">
                                                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                                            Example 1:
                                                        </h3>
                                                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                                                            <div className="border-b border-slate-200/60 p-3">
                                                                <span className="font-semibold text-slate-600">Input: </span>
                                                                <pre className="mt-1 inline-block font-mono text-xs font-medium text-slate-900">
                                                                    {currentQuestion.sample_input}
                                                                </pre>
                                                            </div>
                                                            <div className="border-b border-slate-200/60 p-3">
                                                                <span className="font-semibold text-slate-600">Output: </span>
                                                                <pre className="mt-1 inline-block font-mono text-xs font-bold text-emerald-700">
                                                                    {currentQuestion.sample_output}
                                                                </pre>
                                                            </div>
                                                            {currentQuestion.explanation && (
                                                                <div className="p-3 bg-white text-xs leading-relaxed text-slate-600">
                                                                    <span className="font-semibold text-slate-700">Explanation: </span>
                                                                    {currentQuestion.explanation}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Constraints */}
                                                {currentQuestion.constraints && (
                                                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                                                        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                                                            Constraints
                                                        </h3>
                                                        <ul className="list-inside list-disc space-y-1 font-mono text-xs text-slate-700">
                                                            {currentQuestion.constraints.split("\n").map((c, i) => (
                                                                <li key={i}>{c.replace(/^-\s*/, "")}</li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Hints Tab */}
                                        {activeLeftTab === "hints" && (
                                            <div className="space-y-4">
                                                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                                                    <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-900">
                                                        <Sparkles className="h-4 w-4 text-blue-600" />
                                                        Algorithmic Hints
                                                    </h4>
                                                    <p className="mt-2 text-xs leading-relaxed text-blue-800">
                                                        For topic <strong>{currentQuestion.topic}</strong> ({currentQuestion.difficulty} level):
                                                    </p>
                                                    <ul className="mt-2 list-inside list-disc space-y-1.5 text-xs text-blue-900">
                                                        <li>Analyze whether a single-pass or two-pointer approach satisfies the runtime limits.</li>
                                                        <li>Consider hash-based lookup tables or frequency counts to drop complexity from $O(N^2)$ to $O(N)$.</li>
                                                        <li>Check edge cases: empty input, single element, negative numbers, or duplicate values.</li>
                                                    </ul>
                                                </div>

                                                <div className="rounded-xl border border-slate-200 bg-white p-4">
                                                    <h4 className="text-xs font-bold text-slate-800">Standard Complexity Goal</h4>
                                                    <p className="mt-1 text-xs text-slate-600">
                                                        Expected Time Complexity: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-900">O(N)</code> or <code className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-900">O(N log N)</code>
                                                    </p>
                                                    <p className="mt-1 text-xs text-slate-600">
                                                        Expected Space Complexity: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-900">O(1)</code> or <code className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-900">O(N)</code>
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        {/* Submissions / AI Review Tab */}
                                        {activeLeftTab === "submissions" && (
                                            <div className="space-y-4">
                                                {submissionResult ? (
                                                    <div>
                                                        <div
                                                            className={`flex items-center gap-3 rounded-xl border p-4 ${
                                                                submissionResult.status === "passed"
                                                                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                                                                    : "border-rose-200 bg-rose-50 text-rose-900"
                                                            }`}
                                                        >
                                                            {submissionResult.status === "passed" ? (
                                                                <CheckCircle className="h-6 w-6 text-emerald-600 shrink-0" />
                                                            ) : (
                                                                <XCircle className="h-6 w-6 text-rose-600 shrink-0" />
                                                            )}
                                                            <div>
                                                                <p className="font-bold">
                                                                    {submissionResult.status === "passed"
                                                                        ? "Accepted (All Tests Passed)"
                                                                        : "Submission Failed"}
                                                                </p>
                                                                <p className="text-xs opacity-80">
                                                                    {submissionResult.passed_count}/{submissionResult.total_count} test cases passed
                                                                    {submissionResult.runtime_ms ? ` in ${submissionResult.runtime_ms} ms` : ""}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="mt-4">
                                                            <div className="mb-2 flex items-center gap-2">
                                                                <Sparkles className="h-4 w-4 text-amber-500" />
                                                                <h3 className="font-bold text-slate-900">AI Code Review & Big-O Analysis</h3>
                                                            </div>
                                                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                                                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800">
                                                                    {submissionResult.ai_feedback}
                                                                </pre>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="py-12 text-center text-slate-400">
                                                        <Zap className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                                                        <p className="text-xs font-semibold">No submissions recorded yet for this session.</p>
                                                        <p className="mt-1 text-[11px] text-slate-400">
                                                            Click &ldquo;Submit Solution&rdquo; to evaluate against all test cases and receive senior AI feedback.
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </section>

                                {/* ─── RIGHT: Monaco Editor & Console (7 cols) ───────── */}
                                <section className="flex flex-col space-y-4 lg:col-span-7">

                                    {/* Editor Card */}
                                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                                        {/* Editor Toolbar */}
                                        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                                            <div className="flex items-center gap-2.5">
                                                <FileCode2 className="h-4 w-4 text-slate-500" />
                                                <select
                                                    value={language}
                                                    onChange={(e) => handleLanguageChange(e.target.value as Language)}
                                                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 outline-none focus:border-slate-400"
                                                >
                                                    <option value="python">Python 3</option>
                                                    <option value="javascript">JavaScript</option>
                                                    <option value="cpp">C++</option>
                                                    <option value="java">Java</option>
                                                </select>
                                                <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                                    Standard I/O
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    onClick={handleResetCode}
                                                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                                                    title="Reset to original starter code"
                                                >
                                                    <RefreshCw className="h-3 w-3" />
                                                    <span>Reset</span>
                                                </button>

                                                <button
                                                    onClick={copyCode}
                                                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                                                >
                                                    {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                                                    <span>{copied ? "Copied" : "Copy"}</span>
                                                </button>

                                                <button
                                                    onClick={handleSaveToSnippetsOnly}
                                                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                                    title="Save directly to Code Snippets library"
                                                >
                                                    <Bookmark className="h-3 w-3 text-amber-500" />
                                                    <span>Save Snippet</span>
                                                </button>
                                            </div>
                                        </div>

                                        {/* Monaco Editor Container */}
                                        <div className="h-[420px]">
                                            <MonacoEditor
                                                height="100%"
                                                language={LANGUAGE_MONACO_MAP[language]}
                                                theme="vs-dark"
                                                value={code}
                                                onChange={(value) => setCode(value ?? "")}
                                                options={{
                                                    fontSize: 13,
                                                    fontFamily: "'Fira Code', 'Cascadia Code', 'Courier New', monospace",
                                                    minimap: { enabled: false },
                                                    scrollBeyondLastLine: false,
                                                    automaticLayout: true,
                                                    tabSize: 4,
                                                    padding: { top: 12, bottom: 12 },
                                                    lineNumbersMinChars: 3,
                                                    wordWrap: "on",
                                                }}
                                            />
                                        </div>
                                    </div>

                                    {/* LeetCode Testcases & Console Drawer */}
                                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                                        {/* Console Header */}
                                        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2">
                                            <div className="flex items-center gap-3">
                                                <button
                                                    onClick={() => setConsoleOpen(!consoleOpen)}
                                                    className="flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-slate-900"
                                                >
                                                    <Terminal className="h-3.5 w-3.5 text-slate-500" />
                                                    <span>Console</span>
                                                    {consoleOpen ? (
                                                        <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                                                    ) : (
                                                        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                                                    )}
                                                </button>

                                                {consoleOpen && (
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => setConsoleTab("testcases")}
                                                            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                                                                consoleTab === "testcases"
                                                                    ? "bg-slate-200 text-slate-900"
                                                                    : "text-slate-500 hover:text-slate-800"
                                                            }`}
                                                        >
                                                            Testcase
                                                        </button>
                                                        <button
                                                            onClick={() => setConsoleTab("testresult")}
                                                            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                                                                consoleTab === "testresult"
                                                                    ? "bg-slate-200 text-slate-900"
                                                                    : "text-slate-500 hover:text-slate-800"
                                                            }`}
                                                        >
                                                            Test Result
                                                        </button>
                                                        <button
                                                            onClick={() => setConsoleTab("submission")}
                                                            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                                                                consoleTab === "submission"
                                                                    ? "bg-slate-200 text-slate-900"
                                                                    : "text-slate-500 hover:text-slate-800"
                                                            }`}
                                                        >
                                                            Submission
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Status indicators */}
                                            {(isRunning || isSubmitting) && (
                                                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                    <span>{isRunning ? "Running..." : "Evaluating solution..."}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Console Body */}
                                        {consoleOpen && (
                                            <div className="p-4">
                                                {/* TAB 1: Test Cases */}
                                                {consoleTab === "testcases" && (
                                                    <div className="space-y-3">
                                                        {/* Case selector chips */}
                                                        <div className="flex items-center gap-2">
                                                            {(currentQuestion.test_cases || []).map((_, idx) => (
                                                                <button
                                                                    key={idx}
                                                                    onClick={() => {
                                                                        setSelectedTestCaseIndex(idx);
                                                                        setCustomStdin(currentQuestion.test_cases?.[idx]?.input || "");
                                                                    }}
                                                                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                                                                        selectedTestCaseIndex === idx
                                                                            ? "bg-slate-900 text-white shadow-sm"
                                                                            : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                                                    }`}
                                                                >
                                                                    Case {idx + 1}
                                                                </button>
                                                            ))}
                                                        </div>

                                                        <div>
                                                            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                                                Input (stdin)
                                                            </label>
                                                            <textarea
                                                                value={customStdin}
                                                                onChange={(e) => setCustomStdin(e.target.value)}
                                                                rows={3}
                                                                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
                                                                placeholder="Enter stdin input..."
                                                            />
                                                        </div>

                                                        {currentQuestion.test_cases?.[selectedTestCaseIndex] && (
                                                            <div>
                                                                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                                                    Expected Output
                                                                </label>
                                                                <pre className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs text-slate-700">
                                                                    {currentQuestion.test_cases[selectedTestCaseIndex].expected}
                                                                </pre>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {/* TAB 2: Run Code Test Result */}
                                                {consoleTab === "testresult" && (
                                                    <div>
                                                        {runResult ? (
                                                            <div className="space-y-3 font-mono text-xs">
                                                                <div className="flex items-center justify-between">
                                                                    <div className="flex items-center gap-2">
                                                                        {runResult.passed === true && (
                                                                            <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                                                                                <CheckCircle className="h-3.5 w-3.5" /> Accepted
                                                                            </span>
                                                                        )}
                                                                        {runResult.passed === false && (
                                                                            <span className="flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                                                                                <XCircle className="h-3.5 w-3.5" /> Wrong Answer
                                                                            </span>
                                                                        )}
                                                                        {runResult.passed === null && (
                                                                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                                                                                Executed
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    {runResult.runtime_ms !== undefined && (
                                                                        <span className="text-slate-500">
                                                                            Runtime: {runResult.runtime_ms} ms
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {runResult.expected && (
                                                                    <div className="grid grid-cols-2 gap-3">
                                                                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                                                                            <span className="font-semibold text-slate-500">Your Output:</span>
                                                                            <pre className="mt-1 whitespace-pre-wrap text-slate-900">
                                                                                {runResult.actual || "(empty)"}
                                                                            </pre>
                                                                        </div>
                                                                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                                                                            <span className="font-semibold text-slate-500">Expected:</span>
                                                                            <pre className="mt-1 whitespace-pre-wrap text-emerald-700">
                                                                                {runResult.expected}
                                                                            </pre>
                                                                        </div>
                                                                    </div>
                                                                )}

                                                                <div className="rounded-xl bg-[#1e1e1e] p-3 text-slate-200">
                                                                    <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-400">
                                                                        Console Stdout:
                                                                    </div>
                                                                    <pre className="whitespace-pre-wrap">{runResult.output}</pre>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <p className="py-4 text-center text-xs text-slate-400">
                                                                Click &ldquo;Run Code&rdquo; to test your implementation against test cases.
                                                            </p>
                                                        )}
                                                    </div>
                                                )}

                                                {/* TAB 3: Submission Result */}
                                                {consoleTab === "submission" && (
                                                    <div>
                                                        {submissionResult ? (
                                                            <div className="space-y-4">
                                                                <div
                                                                    className={`flex items-center justify-between rounded-xl border p-4 ${
                                                                        submissionResult.status === "passed"
                                                                            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                                                                            : "border-rose-200 bg-rose-50 text-rose-900"
                                                                    }`}
                                                                >
                                                                    <div className="flex items-center gap-3">
                                                                        {submissionResult.status === "passed" ? (
                                                                            <CheckCircle className="h-6 w-6 text-emerald-600" />
                                                                        ) : (
                                                                            <XCircle className="h-6 w-6 text-rose-600" />
                                                                        )}
                                                                        <div>
                                                                            <h3 className="font-bold text-sm">
                                                                                {submissionResult.status === "passed"
                                                                                    ? "Accepted 🎉"
                                                                                    : "Wrong Answer"}
                                                                            </h3>
                                                                            <p className="text-xs opacity-80">
                                                                                {submissionResult.passed_count}/{submissionResult.total_count} test cases passed
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                    {submissionResult.runtime_ms && (
                                                                        <span className="font-mono text-xs font-semibold">
                                                                            {submissionResult.runtime_ms} ms
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {/* Individual Testcase Results */}
                                                                {submissionResult.test_results && submissionResult.test_results.length > 0 && (
                                                                    <div className="space-y-2">
                                                                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                                                            Test Cases Evaluation
                                                                        </span>
                                                                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                                            {submissionResult.test_results.map((tr, i) => (
                                                                                <div
                                                                                    key={i}
                                                                                    className={`rounded-xl border p-2.5 text-xs ${
                                                                                        tr.passed
                                                                                            ? "border-emerald-200 bg-emerald-50/50"
                                                                                            : "border-rose-200 bg-rose-50/50"
                                                                                    }`}
                                                                                >
                                                                                    <div className="flex items-center justify-between font-semibold">
                                                                                        <span>Test Case {i + 1}</span>
                                                                                        <span
                                                                                            className={
                                                                                                tr.passed
                                                                                                    ? "text-emerald-700"
                                                                                                    : "text-rose-700"
                                                                                            }
                                                                                        >
                                                                                            {tr.passed ? "✓ Passed" : "✗ Failed"}
                                                                                        </span>
                                                                                    </div>
                                                                                    <div className="mt-1 font-mono text-[11px] text-slate-600">
                                                                                        <div>Exp: {tr.expected}</div>
                                                                                        <div>Got: {tr.actual || "(empty)"}</div>
                                                                                    </div>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <p className="py-4 text-center text-xs text-slate-400">
                                                                Click &ldquo;Submit Solution&rdquo; to evaluate against all test cases.
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Console Action Bar */}
                                        <div className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-slate-400">
                                                    Language: <strong className="text-slate-700">{languageLabels[language]}</strong>
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <button
                                                    onClick={handleRunCode}
                                                    disabled={isRunning || isSubmitting}
                                                    className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:shadow disabled:opacity-50"
                                                >
                                                    {isRunning ? (
                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                    ) : (
                                                        <Play className="h-3.5 w-3.5 text-emerald-600" />
                                                    )}
                                                    <span>Run Code</span>
                                                </button>

                                                <button
                                                    onClick={handleSubmitSolution}
                                                    disabled={isSubmitting || isRunning || !currentQuestion}
                                                    className="flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                                                    style={{ backgroundColor: NAVY }}
                                                >
                                                    {isSubmitting ? (
                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                    ) : (
                                                        <Send className="h-3.5 w-3.5 text-white" />
                                                    )}
                                                    <span>Submit Solution</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </section>
                            </div>
                        ) : (
                            <div className="flex h-96 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                                <Code2 className="h-10 w-10 text-slate-400" />
                                <h3 className="text-lg font-bold text-slate-800">No Problem Selected</h3>
                                <p className="text-xs text-slate-500">
                                    Browse the problem catalog or generate a new AI challenge.
                                </p>
                                <button
                                    onClick={() => setViewMode("list")}
                                    className="mt-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                                    style={{ backgroundColor: NAVY }}
                                >
                                    Browse Problem List
                                </button>
                            </div>
                        )}
                    </main>
                )}

                {/* ========================================================
                    VIEW 2: FULL LEETCODE PROBLEM CATALOG / LIST
                ======================================================== */}
                {viewMode === "list" && (
                    <main className="mx-auto max-w-[1600px] p-6 space-y-6">

                        {/* Top Catalog Stats */}
                        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Problems</p>
                                <p className="mt-1 text-2xl font-bold text-slate-900">{stats.total}</p>
                            </div>
                            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-sm">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Easy</p>
                                <p className="mt-1 text-2xl font-bold text-emerald-800">{stats.easy}</p>
                            </div>
                            <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4 shadow-sm">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Medium</p>
                                <p className="mt-1 text-2xl font-bold text-amber-800">{stats.medium}</p>
                            </div>
                            <div className="rounded-2xl border border-rose-100 bg-rose-50/50 p-4 shadow-sm">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">Hard</p>
                                <p className="mt-1 text-2xl font-bold text-rose-800">{stats.hard}</p>
                            </div>
                            <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 shadow-sm">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Solved</p>
                                <p className="mt-1 text-2xl font-bold text-blue-800">{stats.solved}</p>
                            </div>
                        </div>

                        {/* Filter Bar */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                            {/* Search and Difficulty Filter */}
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="relative min-w-[280px] flex-1">
                                    <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Search by problem title, topic, or keyword..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-800 outline-none focus:border-slate-400 focus:bg-white focus:ring-1 focus:ring-slate-300"
                                    />
                                    {searchQuery && (
                                        <button
                                            onClick={() => setSearchQuery("")}
                                            className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>

                                {/* Difficulty pills */}
                                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                                    {(["All", "Easy", "Medium", "Hard"] as const).map((diff) => (
                                        <button
                                            key={diff}
                                            onClick={() => setSelectedDifficultyFilter(diff)}
                                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                                selectedDifficultyFilter === diff
                                                    ? diff === "Easy"
                                                        ? "bg-emerald-600 text-white shadow-sm"
                                                        : diff === "Medium"
                                                        ? "bg-amber-500 text-white shadow-sm"
                                                        : diff === "Hard"
                                                        ? "bg-rose-600 text-white shadow-sm"
                                                        : "bg-slate-900 text-white shadow-sm"
                                                    : "text-slate-500 hover:text-slate-800"
                                            }`}
                                        >
                                            {diff}
                                        </button>
                                    ))}
                                </div>

                                <button
                                    onClick={() => setShowGenerateModal(true)}
                                    className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:shadow-md"
                                    style={{ backgroundColor: NAVY }}
                                >
                                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                                    <span>Generate Dynamic AI Problem</span>
                                </button>
                            </div>

                            {/* 14 Topics Horizontal Filter */}
                            <div>
                                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    <Filter className="h-3 w-3" />
                                    <span>Topics ({ALL_TOPICS.length})</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                        onClick={() => setSelectedTopicFilter("All")}
                                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                                            selectedTopicFilter === "All"
                                                ? "bg-slate-900 text-white shadow-sm"
                                                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                        }`}
                                    >
                                        All Topics
                                    </button>
                                    {ALL_TOPICS.map((topic) => {
                                        const isSelected = selectedTopicFilter.toLowerCase() === topic.toLowerCase();
                                        return (
                                            <button
                                                key={topic}
                                                onClick={() => setSelectedTopicFilter(topic)}
                                                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                                                    isSelected
                                                        ? "bg-slate-900 text-white shadow-sm"
                                                        : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                                                }`}
                                            >
                                                {topic}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Problems Table */}
                        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-6 py-3.5 w-16 text-center">Status</th>
                                            <th className="px-6 py-3.5">Title</th>
                                            <th className="px-6 py-3.5">Topic</th>
                                            <th className="px-6 py-3.5">Difficulty</th>
                                            <th className="px-6 py-3.5 text-center">Test Cases</th>
                                            <th className="px-6 py-3.5 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredProblems.length > 0 ? (
                                            filteredProblems.map((p, idx) => (
                                                <tr
                                                    key={p.id}
                                                    onClick={() => loadSpecificQuestion(p.id)}
                                                    className="cursor-pointer transition hover:bg-slate-50/80"
                                                >
                                                    <td className="px-6 py-4 text-center">
                                                        {p.is_solved ? (
                                                            <CheckCircle className="mx-auto h-4 w-4 text-emerald-600" />
                                                        ) : (
                                                            <span className="text-slate-300">○</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="font-bold text-slate-900 hover:text-blue-600">
                                                            {idx + 1}. {p.title}
                                                        </div>
                                                        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                                                            {p.description}
                                                        </p>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600">
                                                            {p.topic}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span
                                                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-bold ${
                                                                difficultyStyles[p.difficulty]?.badge
                                                            }`}
                                                        >
                                                            <span
                                                                className={`h-1.5 w-1.5 rounded-full ${
                                                                    difficultyStyles[p.difficulty]?.dot
                                                                }`}
                                                            />
                                                            {p.difficulty}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-center font-mono text-slate-500">
                                                        {p.test_cases_count ?? 3} cases
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                loadSpecificQuestion(p.id);
                                                            }}
                                                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:shadow"
                                                        >
                                                            <span>Solve</span>
                                                            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={6} className="py-12 text-center text-slate-400">
                                                    <p className="font-semibold">No problems found matching your filters.</p>
                                                    <button
                                                        onClick={() => {
                                                            setSelectedDifficultyFilter("All");
                                                            setSelectedTopicFilter("All");
                                                            setSearchQuery("");
                                                        }}
                                                        className="mt-2 text-xs font-bold text-blue-600 hover:underline"
                                                    >
                                                        Clear filters
                                                    </button>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </main>
                )}

                {/* ========================================================
                    MODAL: DYNAMIC AI QUESTION GENERATOR (OpenAI)
                ======================================================== */}
                {showGenerateModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
                            {/* Modal Header */}
                            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                                <div className="flex items-center gap-3">
                                    <div
                                        className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
                                        style={{ backgroundColor: NAVY }}
                                    >
                                        <Sparkles className="h-5 w-5 text-amber-300" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold text-slate-900">
                                            Generate AI Coding Question
                                        </h3>
                                        <p className="text-xs text-slate-500">
                                            Powered dynamically by OpenAI GPT-4o-mini
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowGenerateModal(false)}
                                    disabled={generatingQ}
                                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="mt-5 space-y-4">
                                {/* Difficulty Picker */}
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                                        Select Difficulty (Strictly Followed)
                                    </label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {(["Easy", "Medium", "Hard"] as Difficulty[]).map((level) => (
                                            <button
                                                key={level}
                                                type="button"
                                                onClick={() => setModalDifficulty(level)}
                                                className={`rounded-xl border p-3 text-left transition ${
                                                    modalDifficulty === level
                                                        ? level === "Easy"
                                                            ? "border-emerald-500 bg-emerald-50/50 shadow-sm ring-1 ring-emerald-500"
                                                            : level === "Medium"
                                                            ? "border-amber-500 bg-amber-50/50 shadow-sm ring-1 ring-amber-500"
                                                            : "border-rose-500 bg-rose-50/50 shadow-sm ring-1 ring-rose-500"
                                                        : "border-slate-200 bg-white hover:border-slate-300"
                                                }`}
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-slate-900">{level}</span>
                                                    <span
                                                        className={`h-2 w-2 rounded-full ${
                                                            difficultyStyles[level]?.dot
                                                        }`}
                                                    />
                                                </div>
                                                <p className="mt-1 text-[10px] text-slate-500">
                                                    {level === "Easy"
                                                        ? "Genuinely easy, single concept"
                                                        : level === "Medium"
                                                        ? "Standard interview challenge"
                                                        : "Advanced algorithmic problem"}
                                                </p>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Topic Picker */}
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                                        Select Topic ({ALL_TOPICS.length} Available)
                                    </label>
                                    <select
                                        value={modalTopic}
                                        onChange={(e) => setModalTopic(e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-bold text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
                                    >
                                        {ALL_TOPICS.map((topic) => (
                                            <option key={topic} value={topic}>
                                                {topic}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 text-xs text-blue-900">
                                    <p className="font-semibold">Dynamic LeetCode Generation:</p>
                                    <p className="mt-1 text-[11px] text-blue-800">
                                        Generates unique problem description, deterministic sample inputs, runnable starter code, and verified hidden test cases that evaluate immediately with the code execution system.
                                    </p>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                                <button
                                    onClick={() => setShowGenerateModal(false)}
                                    disabled={generatingQ}
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => handleGenerateQuestion(modalDifficulty, modalTopic)}
                                    disabled={generatingQ}
                                    className="flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                                    style={{ backgroundColor: NAVY }}
                                >
                                    {generatingQ ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                                    )}
                                    <span>{generatingQ ? "Generating with OpenAI..." : "Generate Problem"}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppShell>
    );
}