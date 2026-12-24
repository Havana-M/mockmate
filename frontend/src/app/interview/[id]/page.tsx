"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/api";
import { useSpeech } from "@/hooks/useSpeech";
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    Award,
    Bot,
    CheckCircle2,
    Clock,
    FileText,
    HelpCircle,
    Lightbulb,
    Loader2,
    Mic,
    MicOff,
    Sparkles,
    Target,
    User,
    Volume2,
    VolumeX,
} from "lucide-react";

interface QuestionItem {
    id: number;
    text: string;
    type: string;
    difficulty: string;
    model_answer?: string;
    explanation?: string;
    ideal_answer?: string;
}

interface QuestionFeedback {
    technical_score: number;
    relevance_score: number;
    communication_score: number;
    star_score: number;
    overall_score: number;
    strengths: string[];
    weaknesses: string[];
    improved_answer: string;
    model_answer?: string;
    explanation?: string;
}

interface SessionData {
    id: number;
    session_id: number;
    role_title: string;
    track_type: string;
    category?: string;
    difficulty: string;
    question_limit: number;
    selected_project?: string;
    status: string;
    overall_score: number | null;
    final_report?: any;
    questions: QuestionItem[];
    feedbacks?: Record<number, any>;
}

export default function InterviewRoomPage() {
    const params = useParams();
    const router = useRouter();
    const sessionId = params.id as string;

    const [session, setSession] = useState<SessionData | null>(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [answers, setAnswers] = useState<Record<number, string>>({});
    const [feedbacks, setFeedbacks] = useState<Record<number, QuestionFeedback>>({});
    const [evaluating, setEvaluating] = useState(false);
    const [advancing, setAdvancing] = useState(false);
    const [finishing, setFinishing] = useState(false);
    const [timerSeconds, setTimerSeconds] = useState(0);
    const [error, setError] = useState<string | null>(null);

    const {
        isListening,
        transcript,
        setTranscript,
        startListening,
        stopListening,
        isSpeaking,
        speakText,
        stopSpeaking,
    } = useSpeech();

    useEffect(() => {
        fetchSession();
    }, [sessionId]);

    useEffect(() => {
        const interval = setInterval(() => {
            setTimerSeconds((prev) => prev + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    // Sync speech recognition transcript into current question's answer
    useEffect(() => {
        if (!transcript || !session?.questions[currentIndex]) return;
        const qId = session.questions[currentIndex].id;
        setAnswers((prev) => ({
            ...prev,
            [qId]: transcript,
        }));
    }, [transcript, currentIndex, session]);

    const getAuthHeaders = () => {
        const token = localStorage.getItem("mockmate_token") || "";
        return {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        };
    };

    const fetchSession = async () => {
        try {
            setLoading(true);
            setError(null);

            const token = localStorage.getItem("mockmate_token");
            if (!token) {
                router.push("/login");
                return;
            }

            const res = await fetch(`${API_BASE_URL}/api/interview/${sessionId}`, {
                headers: getAuthHeaders(),
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => null);
                throw new Error(errData?.detail || "Failed to load interview session.");
            }

            const data: SessionData = await res.json();
            setSession(data);

            // Populate existing answers and feedbacks if already recorded
            if (data.feedbacks) {
                const initialAnswers: Record<number, string> = {};
                const initialFeedbacks: Record<number, QuestionFeedback> = {};

                Object.entries(data.feedbacks).forEach(([qIdStr, fb]: [string, any]) => {
                    const qId = Number(qIdStr);
                    if (fb.user_transcript) {
                        initialAnswers[qId] = fb.user_transcript;
                    }
                    initialFeedbacks[qId] = {
                        technical_score: fb.technical_score,
                        relevance_score: fb.relevance_score ?? fb.technical_score,
                        communication_score: fb.communication_score,
                        star_score: fb.star_score,
                        overall_score: fb.overall_score || fb.technical_score,
                        strengths: fb.strengths || [],
                        weaknesses: fb.weaknesses || [],
                        improved_answer: fb.improved_answer || "",
                        model_answer: fb.model_answer,
                        explanation: fb.explanation,
                    };
                });

                setAnswers(initialAnswers);
                setFeedbacks(initialFeedbacks);
            }
        } catch (err) {
            console.error("Failed to load interview:", err);
            setError(err instanceof Error ? err.message : "Failed to load session.");
        } finally {
            setLoading(false);
        }
    };

    const currentQuestion = session?.questions[currentIndex];
    const currentFeedback = currentQuestion ? feedbacks[currentQuestion.id] : undefined;

    const handleEvaluateAnswer = async () => {
        if (!currentQuestion) return;
        setError(null);

        const currentAns = (answers[currentQuestion.id] || "").trim();
        if (!currentAns) {
            setError("Please speak or type your answer before submitting for evaluation.");
            return;
        }

        try {
            setEvaluating(true);
            stopListening();
            stopSpeaking();

            const response = await fetch(`${API_BASE_URL}/api/interview/${sessionId}/evaluate-question`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    question_id: currentQuestion.id,
                    answer: currentAns,
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.detail || "Failed to evaluate answer.");
            }

            const evalObj: QuestionFeedback = {
                technical_score: data.evaluation.technical_score,
                relevance_score: data.evaluation.relevance_score ?? data.evaluation.technical_score,
                communication_score: data.evaluation.communication_score,
                star_score: data.evaluation.star_score,
                overall_score: data.evaluation.overall_score,
                strengths: data.evaluation.strengths || [],
                weaknesses: data.evaluation.weaknesses || [],
                improved_answer: data.evaluation.improved_answer,
                model_answer: data.model_answer || currentQuestion.model_answer,
                explanation: data.explanation || currentQuestion.explanation,
            };

            setFeedbacks((prev) => ({
                ...prev,
                [currentQuestion.id]: evalObj,
            }));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Evaluation failed.");
        } finally {
            setEvaluating(false);
        }
    };

    const handleAdvance = async () => {
        stopListening();
        stopSpeaking();
        setTranscript("");
        setError(null);

        if (session && currentIndex < session.questions.length - 1) {
            setCurrentIndex((prev) => prev + 1);
            return;
        }

        if (!session || !currentQuestion || !feedbacks[currentQuestion.id]) return;

        try {
            setAdvancing(true);
            const response = await fetch(`${API_BASE_URL}/api/interview/${sessionId}/next-question`, {
                method: "POST",
                headers: getAuthHeaders(),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.detail || "Failed to prepare the next adaptive step.");
            }

            if (!data.should_continue) {
                setSession((prev) => prev ? { ...prev, status: "ready_to_finish" } : prev);
                await handleFinishInterview(true);
                return;
            }

            setSession((prev) => prev ? { ...prev, questions: [...prev.questions, data.question] } : prev);
            setCurrentIndex((prev) => prev + 1);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not continue the adaptive interview.");
        } finally {
            setAdvancing(false);
        }
    };

    const handlePrev = () => {
        stopListening();
        stopSpeaking();
        setTranscript("");
        setError(null);

        if (currentIndex > 0) {
            setCurrentIndex((prev) => prev - 1);
        }
    };

    const handleFinishInterview = async (afterAiDecision = false) => {
        if (!session || (!afterAiDecision && session.status !== "ready_to_finish")) return;
        setError(null);
        try {
            setFinishing(true);
            stopListening();
            stopSpeaking();

            const res = await fetch(`${API_BASE_URL}/api/interview/${sessionId}/finish`, {
                method: "POST",
                headers: getAuthHeaders(),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.detail || "Failed to finalize interview.");
            }

            // Route to permanent final report page
            router.push(`/interview/${sessionId}/results`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to finish interview.");
            setFinishing(false);
        }
    };

    const formatTime = (totalSecs: number) => {
        const mins = Math.floor(totalSecs / 60);
        const secs = totalSecs % 60;
        return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    };

    const getScoreColor = (score: number) => {
        if (score >= 80) return "text-emerald-700 bg-emerald-50 border-emerald-200";
        if (score >= 60) return "text-blue-700 bg-blue-50 border-blue-200";
        return "text-amber-700 bg-amber-50 border-amber-200";
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
                <div className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                    <Loader2 className="h-6 w-6 animate-spin text-[#0F172A]" />
                    <span className="font-semibold text-[#0F172A]">
                        Loading your interview room...
                    </span>
                </div>
            </div>
        );
    }

    if (!session || !session.questions || session.questions.length === 0) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
                <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
                    <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
                    <h2 className="mt-4 text-xl font-bold text-[#0F172A]">
                        Interview unavailable
                    </h2>
                    <p className="mt-2 text-sm text-[#64748B]">
                        {error || "Could not load this interview session."}
                    </p>
                    <Link
                        href="/interview"
                        className="mt-6 inline-flex rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
                    >
                        Back to Mock Interviews
                    </Link>
                </div>
            </div>
        );
    }

    const answeredCount = Object.keys(feedbacks).length;

    return (
        <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-16">
            {/* TOP HEADER BAR */}
            <header className="border-b border-[#E2E8F0] bg-white sticky top-0 z-30 shadow-xs">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link
                        href="/interview"
                        className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#475569] transition hover:text-[#0F172A]"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Mock Interviews</span>
                    </Link>

                    <div className="flex items-center gap-3">
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 border border-blue-200">
                            {session.role_title}
                        </span>
                        <span className={`hidden sm:inline-block rounded-full border px-2.5 py-1 text-xs font-bold ${
                            currentQuestion?.difficulty === "Hard"
                                ? "border-red-200 bg-red-50 text-red-700"
                                : currentQuestion?.difficulty === "Easy"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-blue-200 bg-blue-50 text-blue-700"
                        }`}>
                            {currentQuestion?.difficulty || session.difficulty}
                        </span>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-bold text-[#0F172A]">
                            <Clock className="h-3.5 w-3.5 text-blue-600" />
                            <span>{formatTime(timerSeconds)}</span>
                        </div>

                        <button
                            onClick={() => handleFinishInterview()}
                            disabled={finishing || session.status !== "ready_to_finish"}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#1E293B] disabled:opacity-50"
                        >
                            {finishing ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <Award className="h-3.5 w-3.5 text-amber-400" />
                            )}
                            <span className="hidden sm:inline">Finish & View Report</span>
                            <span className="sm:hidden">Finish</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* MAIN CONTENT AREA */}
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6">
                {/* ADAPTIVE QUESTION PROGRESS */}
                <div className="mb-6 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                                Question {currentIndex + 1} of up to {session.question_limit}
                            </span>
                            <span className="ml-2 text-xs font-semibold text-emerald-600">
                                ({answeredCount} evaluated)
                            </span>
                        </div>

                        {/* Pills 1-10 */}
                        <div className="flex flex-wrap items-center gap-1.5">
                            {session.questions.map((q, idx) => {
                                const isEvaluated = feedbacks[q.id] !== undefined;
                                const isCurrent = currentIndex === idx;

                                return (
                                    <button
                                        key={q.id}
                                        onClick={() => {
                                            stopListening();
                                            stopSpeaking();
                                            setCurrentIndex(idx);
                                        }}
                                        className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition ${
                                            isCurrent
                                                ? "bg-[#0F172A] text-white shadow-sm ring-2 ring-blue-600/30"
                                                : isEvaluated
                                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                                : "border border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B] hover:bg-slate-100"
                                        }`}
                                    >
                                        {isEvaluated && !isCurrent ? (
                                            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                                        ) : (
                                            idx + 1
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* ERROR BANNER */}
                {error && (
                    <div className="mb-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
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

                {/* QUESTION & ANSWER GRID */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* LEFT COLUMN: QUESTION CARD */}
                    <div className="lg:col-span-6 space-y-6">
                        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F172A] text-white shadow-sm">
                                        <Bot className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-sm text-[#0F172A]">
                                            AI Interviewer
                                        </h3>
                                        <span className="text-[11px] text-[#64748B]">
                                            MockMate Real-time Evaluator
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                                        Q{currentIndex + 1}
                                    </span>
                                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                        currentQuestion?.difficulty === "Hard"
                                            ? "bg-red-50 text-red-700"
                                            : currentQuestion?.difficulty === "Easy"
                                            ? "bg-emerald-50 text-emerald-700"
                                            : "bg-blue-50 text-blue-700"
                                    }`}>
                                        {currentQuestion?.difficulty}
                                    </span>
                                </div>
                            </div>

                            <div className="my-6">
                                <p className="text-lg font-bold leading-relaxed text-[#0F172A]">
                                    "{currentQuestion?.text}"
                                </p>
                            </div>

                            <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9]">
                                <button
                                    onClick={() => {
                                        if (isSpeaking) {
                                            stopSpeaking();
                                        } else if (currentQuestion) {
                                            speakText(currentQuestion.text);
                                        }
                                    }}
                                    className="inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-100"
                                >
                                    {isSpeaking ? (
                                        <>
                                            <VolumeX className="h-4 w-4 text-red-600" />
                                            <span>Stop Voice</span>
                                        </>
                                    ) : (
                                        <>
                                            <Volume2 className="h-4 w-4 text-blue-600" />
                                            <span>Listen Question Aloud</span>
                                        </>
                                    )}
                                </button>

                                <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                                    Category: {session.track_type.replace("_", " ")}
                                </span>
                            </div>
                        </div>

                        {/* INSTANT EVALUATION & LEARNING CARD (If Answered) */}
                        {currentFeedback && (
                            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm space-y-5 animate-in fade-in duration-300">
                                <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-4">
                                    <div className="flex items-center gap-2">
                                        <Sparkles className="h-5 w-5 text-blue-600" />
                                        <h3 className="font-bold text-sm text-[#0F172A]">
                                            AI Evaluation & Feedback
                                        </h3>
                                    </div>
                                    <div className={`rounded-xl border px-3 py-1 text-sm font-extrabold ${getScoreColor(currentFeedback.overall_score)}`}>
                                        Score: {currentFeedback.overall_score}%
                                    </div>
                                </div>

                                {/* Dimension Sub-Scores */}
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Correctness</p>
                                        <p className="mt-1 text-lg font-extrabold text-[#0F172A]">{currentFeedback.technical_score}%</p>
                                    </div>
                                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Relevance</p>
                                        <p className="mt-1 text-lg font-extrabold text-[#0F172A]">{currentFeedback.relevance_score}%</p>
                                    </div>
                                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Clarity</p>
                                        <p className="mt-1 text-lg font-extrabold text-[#0F172A]">{currentFeedback.communication_score}%</p>
                                    </div>
                                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">STAR Score</p>
                                        <p className="mt-1 text-lg font-extrabold text-[#0F172A]">{currentFeedback.star_score}%</p>
                                    </div>
                                </div>

                                {/* Strengths */}
                                {currentFeedback.strengths && currentFeedback.strengths.length > 0 && (
                                    <div>
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                            Strengths Identified
                                        </h4>
                                        <ul className="mt-2 space-y-1.5 text-xs text-[#334155]">
                                            {currentFeedback.strengths.map((str, idx) => (
                                                <li key={idx} className="flex items-start gap-2">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                                                    <span>{str}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Weaknesses */}
                                {currentFeedback.weaknesses && currentFeedback.weaknesses.length > 0 && (
                                    <div>
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                                            <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                                            Areas for Improvement
                                        </h4>
                                        <ul className="mt-2 space-y-1.5 text-xs text-[#334155]">
                                            {currentFeedback.weaknesses.map((w, idx) => (
                                                <li key={idx} className="flex items-start gap-2">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-amber-600 mt-1.5 shrink-0" />
                                                    <span>{w}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* AI Improved Answer */}
                                {currentFeedback.improved_answer && (
                                    <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                                            <Lightbulb className="h-3.5 w-3.5 text-blue-600" />
                                            Suggested Improvement
                                        </h4>
                                        <p className="mt-1.5 text-xs leading-relaxed text-blue-950">
                                            {currentFeedback.improved_answer}
                                        </p>
                                    </div>
                                )}

                                {/* MODEL ANSWER & EXPLANATION LEARNING BOX */}
                                <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-4 space-y-3">
                                    <div>
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-purple-900 flex items-center gap-1.5">
                                            <Award className="h-3.5 w-3.5 text-purple-600" />
                                            Exemplary Model Answer (For Learning)
                                        </h4>
                                        <p className="mt-1.5 text-xs leading-relaxed text-purple-950 font-medium">
                                            {currentFeedback.model_answer || currentQuestion?.model_answer || currentQuestion?.ideal_answer}
                                        </p>
                                    </div>

                                    {(currentFeedback.explanation || currentQuestion?.explanation) && (
                                        <div className="border-t border-purple-200/60 pt-3">
                                            <h5 className="text-[11px] font-bold uppercase tracking-wider text-purple-800 flex items-center gap-1.5">
                                                <HelpCircle className="h-3 w-3 text-purple-600" />
                                                Evaluation Concept & Explanation
                                            </h5>
                                            <p className="mt-1 text-xs text-purple-900 leading-relaxed">
                                                {currentFeedback.explanation || currentQuestion?.explanation}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN: CANDIDATE ANSWER INPUT CARD */}
                    <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                        <div>
                            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#0F172A]">
                                        <User className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-sm text-[#0F172A]">
                                            Your Response
                                        </h3>
                                        <span className="text-[11px] text-[#64748B]">
                                            Speak using microphone or type your response
                                        </span>
                                    </div>
                                </div>

                                {isListening && (
                                    <span className="flex animate-pulse items-center gap-1.5 rounded-full bg-red-50 border border-red-200 px-3 py-1 text-xs font-bold text-red-600">
                                        <span className="h-2 w-2 rounded-full bg-red-600" />
                                        Recording Live...
                                    </span>
                                )}
                            </div>

                            <div className="mt-4">
                                <textarea
                                    value={currentQuestion ? answers[currentQuestion.id] || "" : ""}
                                    onChange={(e) => {
                                        if (!currentQuestion) return;
                                        setAnswers((prev) => ({
                                            ...prev,
                                            [currentQuestion.id]: e.target.value,
                                        }));
                                    }}
                                    placeholder="Speak your response with the microphone below, or type your answer directly here..."
                                    rows={10}
                                    className="w-full resize-none rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-sm leading-relaxed text-[#0F172A] placeholder-[#94A3B8] outline-none transition focus:border-[#0F172A] focus:bg-white"
                                />
                            </div>

                            {/* Voice Button */}
                            <div className="mt-3 flex items-center justify-between">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (isListening) {
                                            stopListening();
                                        } else {
                                            setTranscript("");
                                            startListening();
                                        }
                                    }}
                                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition shadow-sm ${
                                        isListening
                                            ? "bg-red-600 text-white hover:bg-red-700"
                                            : "border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:bg-slate-100"
                                    }`}
                                >
                                    {isListening ? (
                                        <>
                                            <MicOff className="h-4 w-4" />
                                            <span>Stop Microphone</span>
                                        </>
                                    ) : (
                                        <>
                                            <Mic className="h-4 w-4 text-blue-600" />
                                            <span>Speak Answer (Voice-to-Text)</span>
                                        </>
                                    )}
                                </button>

                                <span className="text-[11px] text-[#64748B]">
                                    {(answers[currentQuestion?.id || 0] || "").split(/\s+/).filter(Boolean).length} words
                                </span>
                            </div>
                        </div>

                        {/* Submit & Evaluate Button */}
                        <div className="mt-6 border-t border-[#F1F5F9] pt-4">
                            <button
                                onClick={handleEvaluateAnswer}
                                disabled={evaluating || advancing}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1E293B] disabled:opacity-50"
                            >
                                {evaluating ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        <span>Evaluating Answer with AI...</span>
                                    </>
                                ) : currentFeedback ? (
                                    <>
                                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                                        <span>Re-evaluate Answer</span>
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="h-4 w-4 text-blue-400" />
                                        <span>Submit Answer & Get Feedback</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* BOTTOM NAVIGATION FOOTER */}
                <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-t border-[#E2E8F0] pt-6">
                    <button
                        onClick={handlePrev}
                        disabled={currentIndex === 0}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 py-2.5 text-xs font-bold text-[#0F172A] transition hover:bg-[#F8FAFC] disabled:opacity-40"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Previous Question</span>
                    </button>

                    <div className="flex items-center gap-3">
                        {currentIndex < session.questions.length - 1 ? (
                            <button
                                onClick={handleAdvance}
                                className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#1E293B]"
                            >
                                <span>Next Question</span>
                                <ArrowRight className="h-4 w-4" />
                            </button>
                        ) : (
                            <button
                                onClick={handleAdvance}
                                disabled={!currentFeedback || evaluating || advancing || finishing}
                                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50 shadow-sm"
                            >
                                {advancing || finishing ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Sparkles className="h-4 w-4" />
                                )}
                                <span>{advancing ? "Adapting Next Step..." : "Continue Interview"}</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}