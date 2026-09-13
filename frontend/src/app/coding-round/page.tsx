"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { API_BASE_URL } from "@/lib/api";
import {
    Play,
    RotateCcw,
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
    ChevronDown,
    Save,
} from "lucide-react";

type Difficulty = "Easy" | "Medium" | "Hard";

type Language = "python" | "cpp" | "java" | "javascript";

const AVAILABLE_TOPICS = [
    "Arrays",
    "Strings",
    "Linked Lists",
    "Trees",
    "Graphs",
    "Dynamic Programming",
    "Sorting",
    "Searching",
];

const languageLabels: Record<Language, string> = {
    python: "Python",
    cpp: "C++",
    java: "Java",
    javascript: "JavaScript",
};

interface TestCase {
    input: string;
    expected: string;
}

interface DSAQuestion {
    id: number;
    title: string;
    difficulty: Difficulty;
    topic: string;
    description: string;
    input_format?: string;
    output_format?: string;
    sample_input?: string;
    sample_output?: string;
    explanation?: string;
    constraints?: string;
    starter_code?: Record<string, string>;
    solution_code?: string;
    test_cases?: TestCase[];
}

export default function CodingRoundPage() {
    // ---------------------------------------------------------
    // PREFERENCES STATE
    // ---------------------------------------------------------
    const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
    const [selectedTopics, setSelectedTopics] = useState<string[]>(["Arrays", "Strings"]);
    const [savingPref, setSavingPref] = useState(false);
    const [prefSuccess, setPrefSuccess] = useState(false);

    // ---------------------------------------------------------
    // QUESTION & EDITOR STATE
    // ---------------------------------------------------------
    const [currentQuestion, setCurrentQuestion] = useState<DSAQuestion | null>(null);
    const [generatingQ, setGeneratingQ] = useState(false);
    const [language, setLanguage] = useState<Language>("python");
    const [code, setCode] = useState<string>("# Select or generate a question to start coding...");
    const [stdinInput, setStdinInput] = useState<string>("");

    // ---------------------------------------------------------
    // EXECUTION & SUBMISSION STATE
    // ---------------------------------------------------------
    const [isRunning, setIsRunning] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [output, setOutput] = useState("");
    const [status, setStatus] = useState<"success" | "error" | "">("");
    const [aiFeedback, setAiFeedback] = useState("");
    const [copied, setCopied] = useState(false);
    const [saveSnippetSuccess, setSaveSnippetSuccess] = useState(false);
    const [activeTab, setActiveTab] = useState<"problem" | "testcases" | "feedback">("problem");

    const [error, setError] = useState<string | null>(null);

    // ---------------------------------------------------------
    // INITIAL LOAD
    // ---------------------------------------------------------
    useEffect(() => {
        loadPreferencesAndFirstQuestion();
    }, []);

    const loadPreferencesAndFirstQuestion = async () => {
        const token = localStorage.getItem("mockmate_token");
        try {
            // 1. Fetch saved preferences
            const prefRes = await fetch(`${API_BASE_URL}/api/code/preferences`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (prefRes.ok) {
                const prefData = await prefRes.json();
                if (prefData.difficulty) setDifficulty(prefData.difficulty);
                if (prefData.topics && prefData.topics.length > 0) {
                    setSelectedTopics(prefData.topics);
                }
            }
        } catch (err) {
            console.error("Could not load user preferences:", err);
        }

        // 2. Generate initial question
        await generateQuestion(false);
    };

    // ---------------------------------------------------------
    // PREFERENCE HANDLERS
    // ---------------------------------------------------------
    const toggleTopic = (topic: string) => {
        setSelectedTopics((prev) =>
            prev.includes(topic)
                ? prev.filter((t) => t !== topic)
                : [...prev, topic]
        );
    };

    const handleSavePreferences = async () => {
        setSavingPref(true);
        setPrefSuccess(false);
        setError(null);

        const token = localStorage.getItem("mockmate_token");
        try {
            const res = await fetch(`${API_BASE_URL}/api/code/preferences`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    difficulty,
                    topics: selectedTopics,
                }),
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.detail || "Failed to save preferences.");
            }
            setPrefSuccess(true);
            setTimeout(() => setPrefSuccess(false), 2500);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error saving preferences");
        } finally {
            setSavingPref(false);
        }
    };

    // ---------------------------------------------------------
    // QUESTION GENERATOR
    // ---------------------------------------------------------
    const generateQuestion = async (forceNew: boolean = true) => {
        setGeneratingQ(true);
        setError(null);
        setOutput("");
        setStatus("");
        setAiFeedback("");

        const chosenTopic = selectedTopics.length > 0 ? selectedTopics[0] : "Arrays";
        const token = localStorage.getItem("mockmate_token");

        try {
            const res = await fetch(`${API_BASE_URL}/api/code/generate-dsa`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    difficulty,
                    topic: chosenTopic,
                    force_new: forceNew,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Failed to generate DSA question.");

            setCurrentQuestion(data);
            setStdinInput(data.sample_input || "");

            // Update starter code
            if (data.starter_code && data.starter_code[language]) {
                setCode(data.starter_code[language]);
            } else if (data.starter_code && data.starter_code.python) {
                setCode(data.starter_code.python);
            } else {
                setCode(`# Solve ${data.title}\n# Difficulty: ${data.difficulty}\ndef solve():\n    pass\n`);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error generating question");
        } finally {
            setGeneratingQ(false);
        }
    };

    const handleLanguageChange = (newLang: Language) => {
        setLanguage(newLang);
        if (currentQuestion && currentQuestion.starter_code && currentQuestion.starter_code[newLang]) {
            setCode(currentQuestion.starter_code[newLang]);
        }
    };

    // ---------------------------------------------------------
    // CODE EXECUTION & SUBMISSION
    // ---------------------------------------------------------
    const handleRunCode = async () => {
        setIsRunning(true);
        setOutput("");
        setStatus("");
        setError(null);

        const token = localStorage.getItem("mockmate_token");
        try {
            const res = await fetch(`${API_BASE_URL}/api/code/run`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    code,
                    language,
                    stdin: stdinInput,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Execution failed.");

            setOutput(data.output || "Program finished execution with no output.");
            setStatus(data.status === "success" ? "success" : "error");
        } catch (err) {
            setStatus("error");
            setOutput(err instanceof Error ? err.message : "Execution failed");
        } finally {
            setIsRunning(false);
        }
    };

    const handleSubmitSolution = async () => {
        setIsSubmitting(true);
        setError(null);
        setSaveSnippetSuccess(false);

        const token = localStorage.getItem("mockmate_token");
        try {
            const res = await fetch(`${API_BASE_URL}/api/code/submit-dsa`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    question_id: currentQuestion?.id,
                    code,
                    language,
                    title: currentQuestion?.title || "DSA Problem Solution",
                    topic: currentQuestion?.topic || "DSA",
                    difficulty: currentQuestion?.difficulty || difficulty,
                    save_to_snippets: true,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Submission failed.");

            setOutput(data.output || "Solution executed.");
            setStatus(data.status === "passed" ? "success" : "error");
            setAiFeedback(data.ai_feedback || "Solution submitted successfully.");
            setSaveSnippetSuccess(true);
            setActiveTab("feedback");
            setTimeout(() => setSaveSnippetSuccess(false), 3000);
        } catch (err) {
            setStatus("error");
            setError(err instanceof Error ? err.message : "Submission error");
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
                    tags: ["DSA", currentQuestion?.topic || "Arrays", difficulty],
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

    return (
        <AppShell>
            <div className="min-h-screen bg-[#0F172A] text-slate-100">

                {/* ================= HEADER & PREFERENCES PANEL ================= */}
                <header className="border-b border-slate-800 bg-[#0F172A] px-6 py-5">
                    <div className="mx-auto max-w-7xl">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E3A5F] shadow-lg">
                                    <Code2 className="h-6 w-6 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-extrabold tracking-tight text-white">
                                        Coding Assessment Platform
                                    </h1>
                                    <p className="text-xs text-slate-400">
                                        Personalized DSA practice powered by AI & dynamic preferences
                                    </p>
                                </div>
                            </div>

                            {/* PREFERENCES BAR */}
                            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
                                <div className="flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                    <Sliders className="h-4 w-4 text-slate-300" />
                                    Difficulty:
                                </div>

                                <div className="flex rounded-xl bg-slate-950 p-1">
                                    {(["Easy", "Medium", "Hard"] as Difficulty[]).map((level) => (
                                        <button
                                            key={level}
                                            onClick={() => setDifficulty(level)}
                                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                difficulty === level
                                                    ? level === "Easy"
                                                        ? "bg-emerald-600 text-white"
                                                        : level === "Medium"
                                                        ? "bg-amber-600 text-white"
                                                        : "bg-rose-600 text-white"
                                                    : "text-slate-400 hover:text-white"
                                            }`}
                                        >
                                            {level}
                                        </button>
                                    ))}
                                </div>

                                <button
                                    onClick={handleSavePreferences}
                                    disabled={savingPref}
                                    className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50"
                                >
                                    {savingPref ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                                    {prefSuccess ? "Saved!" : "Save Preferences"}
                                </button>

                                <button
                                    onClick={() => generateQuestion(true)}
                                    disabled={generatingQ}
                                    className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-1.5 text-xs font-bold text-[#0F172A] shadow-md transition hover:bg-slate-200 disabled:opacity-50"
                                >
                                    {generatingQ ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-amber-600" />}
                                    Generate New DSA Question
                                </button>
                            </div>
                        </div>

                        {/* TOPICS SELECTION BAR */}
                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
                            <span className="flex items-center gap-1 text-xs font-medium text-slate-400 mr-1">
                                <Layers className="h-3.5 w-3.5" /> Selected Topics:
                            </span>
                            {AVAILABLE_TOPICS.map((topic) => {
                                const isSelected = selectedTopics.includes(topic);
                                return (
                                    <button
                                        key={topic}
                                        onClick={() => toggleTopic(topic)}
                                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                                            isSelected
                                                ? "border border-slate-500 bg-slate-800 text-white shadow-sm"
                                                : "border border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                                        }`}
                                    >
                                        {isSelected && "✓ "}{topic}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </header>

                {/* NOTIFICATIONS */}
                {error && (
                    <div className="mx-auto max-w-7xl px-6 pt-4">
                        <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-950/40 p-4 text-sm text-red-300">
                            <AlertCircle className="h-5 w-5 shrink-0" />
                            <span>{error}</span>
                        </div>
                    </div>
                )}

                {saveSnippetSuccess && (
                    <div className="mx-auto max-w-7xl px-6 pt-4">
                        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-4 text-sm text-emerald-300">
                            <CheckCircle2 className="h-5 w-5 shrink-0" />
                            <span>Solution successfully saved to your <strong>Code Snippets</strong> library!</span>
                        </div>
                    </div>
                )}

                {/* ================= MAIN SPLIT CONTENT ================= */}
                <main className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-12">

                    {/* LEFT PANEL: PROBLEM & DETAILS (COL-5) */}
                    <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 lg:col-span-5">
                        
                        {/* TAB NAV */}
                        <div className="flex border-b border-slate-800 bg-slate-950 px-4 pt-3">
                            <button
                                onClick={() => setActiveTab("problem")}
                                className={`border-b-2 px-4 py-2.5 text-xs font-bold transition ${
                                    activeTab === "problem"
                                        ? "border-white text-white"
                                        : "border-transparent text-slate-400 hover:text-slate-200"
                                }`}
                            >
                                Problem Statement
                            </button>
                            <button
                                onClick={() => setActiveTab("testcases")}
                                className={`border-b-2 px-4 py-2.5 text-xs font-bold transition ${
                                    activeTab === "testcases"
                                        ? "border-white text-white"
                                        : "border-transparent text-slate-400 hover:text-slate-200"
                                }`}
                            >
                                Sample Testcases
                            </button>
                            <button
                                onClick={() => setActiveTab("feedback")}
                                className={`border-b-2 px-4 py-2.5 text-xs font-bold transition ${
                                    activeTab === "feedback"
                                        ? "border-white text-white"
                                        : "border-transparent text-slate-400 hover:text-slate-200"
                                }`}
                            >
                                AI Evaluation {aiFeedback && "•"}
                            </button>
                        </div>

                        {/* TAB CONTENTS */}
                        <div className="flex-1 overflow-y-auto p-6">
                            {generatingQ ? (
                                <div className="flex h-96 flex-col items-center justify-center text-center text-slate-400">
                                    <Loader2 className="mb-3 h-8 w-8 animate-spin text-slate-200" />
                                    <p className="font-semibold text-slate-200">Generating DSA Problem...</p>
                                    <p className="mt-1 text-xs text-slate-500">Creating personalized question for {selectedTopics[0] || "Arrays"} ({difficulty})</p>
                                </div>
                            ) : currentQuestion ? (
                                <>
                                    {activeTab === "problem" && (
                                        <div className="space-y-6">
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2 mb-3">
                                                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                                                        currentQuestion.difficulty === "Easy"
                                                            ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                                                            : currentQuestion.difficulty === "Medium"
                                                            ? "bg-amber-950 text-amber-300 border border-amber-800"
                                                            : "bg-rose-950 text-rose-300 border border-rose-800"
                                                    }`}>
                                                        {currentQuestion.difficulty}
                                                    </span>

                                                    <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">
                                                        {currentQuestion.topic}
                                                    </span>
                                                </div>

                                                <h2 className="text-2xl font-bold text-white">
                                                    {currentQuestion.title}
                                                </h2>
                                            </div>

                                            {/* DESCRIPTION */}
                                            <div>
                                                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                                    Description
                                                </h3>
                                                <p className="whitespace-pre-wrap text-sm leading-7 text-slate-300">
                                                    {currentQuestion.description}
                                                </p>
                                            </div>

                                            {/* INPUT & OUTPUT FORMAT */}
                                            {currentQuestion.input_format && (
                                                <div>
                                                    <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                                        Input Format
                                                    </h3>
                                                    <p className="text-xs text-slate-300 leading-6">{currentQuestion.input_format}</p>
                                                </div>
                                            )}

                                            {currentQuestion.output_format && (
                                                <div>
                                                    <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                                        Output Format
                                                    </h3>
                                                    <p className="text-xs text-slate-300 leading-6">{currentQuestion.output_format}</p>
                                                </div>
                                            )}

                                            {/* CONSTRAINTS */}
                                            {currentQuestion.constraints && (
                                                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                                                    <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                                        Constraints
                                                    </h3>
                                                    <p className="font-mono text-xs text-slate-300">{currentQuestion.constraints}</p>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {activeTab === "testcases" && (
                                        <div className="space-y-6">
                                            <div>
                                                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                                    Sample Input
                                                </h3>
                                                <pre className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-emerald-400">
                                                    {currentQuestion.sample_input || "N/A"}
                                                </pre>
                                            </div>

                                            <div>
                                                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                                    Sample Output
                                                </h3>
                                                <pre className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-emerald-400">
                                                    {currentQuestion.sample_output || "N/A"}
                                                </pre>
                                            </div>

                                            {currentQuestion.explanation && (
                                                <div>
                                                    <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                                        Explanation
                                                    </h3>
                                                    <p className="text-xs leading-6 text-slate-300">{currentQuestion.explanation}</p>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {activeTab === "feedback" && (
                                        <div className="space-y-4">
                                            <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                                <Sparkles className="h-4 w-4 text-amber-400" /> AI Solution Analysis
                                            </h3>

                                            {aiFeedback ? (
                                                <div className="rounded-xl border border-slate-800 bg-slate-950 p-5 font-mono text-xs leading-6 text-slate-200 whitespace-pre-wrap">
                                                    {aiFeedback}
                                                </div>
                                            ) : (
                                                <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
                                                    Submit your solution to generate AI evaluation feedback, complexity analysis, and verification against testcases.
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="flex h-96 flex-col items-center justify-center text-center text-slate-400">
                                    <HelpCircle className="mb-3 h-8 w-8 text-slate-500" />
                                    <p className="font-semibold text-slate-200">No question loaded</p>
                                    <button
                                        onClick={() => generateQuestion(true)}
                                        className="mt-4 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0F172A]"
                                    >
                                        Generate DSA Question
                                    </button>
                                </div>
                            )}
                        </div>

                    </section>

                    {/* RIGHT PANEL: EDITOR & OUTPUT (COL-7) */}
                    <section className="flex flex-col space-y-6 lg:col-span-7">
                        
                        {/* EDITOR CARD */}
                        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-xl">
                            
                            {/* EDITOR HEADER */}
                            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                    <Code2 className="h-5 w-5 text-slate-300" />
                                    <select
                                        value={language}
                                        onChange={(e) => handleLanguageChange(e.target.value as Language)}
                                        className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white outline-none focus:border-slate-600"
                                    >
                                        <option value="python">Python</option>
                                        <option value="cpp">C++</option>
                                        <option value="java">Java</option>
                                        <option value="javascript">JavaScript</option>
                                    </select>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={copyCode}
                                        className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
                                    >
                                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                        {copied ? "Copied" : "Copy"}
                                    </button>

                                    <button
                                        onClick={handleSaveToSnippetsOnly}
                                        className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                                        title="Save solution into Code Snippets"
                                    >
                                        <Bookmark className="h-3.5 w-3.5 text-amber-400" />
                                        Save Snippet
                                    </button>
                                </div>
                            </div>

                            {/* TEXTAREA CODE EDITOR */}
                            <div className="p-4 bg-slate-950">
                                <textarea
                                    value={code}
                                    onChange={(e) => setCode(e.target.value)}
                                    spellCheck={false}
                                    className="min-h-[380px] w-full resize-y bg-transparent font-mono text-xs leading-6 text-slate-200 outline-none"
                                    placeholder="Write your DSA solution code here..."
                                />
                            </div>

                            {/* CUSTOM STDIN INPUT */}
                            <div className="border-t border-slate-800 bg-slate-900 p-4">
                                <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                    <Terminal className="h-3.5 w-3.5 text-slate-300" /> Program Stdin Input
                                </label>
                                <textarea
                                    value={stdinInput}
                                    onChange={(e) => setStdinInput(e.target.value)}
                                    placeholder="Enter test input data here..."
                                    className="min-h-[70px] w-full resize-none rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-300 outline-none focus:border-slate-700"
                                />
                            </div>

                            {/* ACTION BUTTONS */}
                            <div className="flex items-center justify-end gap-3 border-t border-slate-800 bg-slate-950 px-5 py-4">
                                <button
                                    onClick={handleRunCode}
                                    disabled={isRunning || isSubmitting}
                                    className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50"
                                >
                                    {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                                    Run Code
                                </button>

                                <button
                                    onClick={handleSubmitSolution}
                                    disabled={isSubmitting || isRunning}
                                    className="flex items-center gap-2 rounded-xl bg-white px-6 py-2.5 text-xs font-bold text-[#0F172A] shadow-lg transition hover:bg-slate-200 disabled:opacity-50"
                                >
                                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                                    Submit Solution & Save Snippet
                                </button>
                            </div>
                        </div>

                        {/* OUTPUT TERMINAL */}
                        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-xl">
                            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-3">
                                <div className="flex items-center gap-2">
                                    <Terminal className="h-4 w-4 text-slate-300" />
                                    <span className="text-xs font-bold text-white">Execution Console</span>
                                </div>
                                {status && (
                                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                        status === "success" ? "bg-emerald-950 text-emerald-400 border border-emerald-800" : "bg-rose-950 text-rose-400 border border-rose-800"
                                    }`}>
                                        {status === "success" ? "SUCCESS" : "ERROR"}
                                    </span>
                                )}
                            </div>

                            <div className="p-4 bg-slate-950">
                                <div className="min-h-[140px] rounded-xl border border-slate-900 bg-[#0A0F1D] p-4 font-mono text-xs leading-6 text-slate-300">
                                    {output ? (
                                        <pre className="whitespace-pre-wrap break-words">{output}</pre>
                                    ) : (
                                        <span className="text-slate-500">Output will appear here after clicking Run Code or Submit Solution...</span>
                                    )}
                                </div>
                            </div>
                        </div>

                    </section>

                </main>
            </div>
        </AppShell>
    );
}