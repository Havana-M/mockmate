"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { API_BASE_URL } from "@/lib/api";
import { ArrowLeft, CheckCircle2, Loader2, Play, Sparkles } from "lucide-react";

const LANGUAGES = [
    { value: "python", label: "Python" },
    { value: "cpp", label: "C++" },
    { value: "java", label: "Java" },
];
const DIFFICULTIES = ["Easy", "Medium", "Hard"];

type CodingQuestion = {
    question_id: number;
    title: string;
    problem_statement: string;
    input_format: string;
    output_format: string;
    constraints: string[];
    examples: { input: string; output: string }[];
    starter_code: string;
    expected_complexity: string;
    topic: string;
    difficulty: string;
    language: string;
};

export default function CodingRoundPage() {
    const params = useParams();
    const router = useRouter();
    const sessionId = String(params.id);
    const [difficulty, setDifficulty] = useState("Medium");
    const [language, setLanguage] = useState("python");
    const [question, setQuestion] = useState<CodingQuestion | null>(null);
    const [code, setCode] = useState("");
    const [loadingQuestion, setLoadingQuestion] = useState(false);
    const [running, setRunning] = useState(false);
    const [reviewing, setReviewing] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [review, setReview] = useState<any>(null);
    const [error, setError] = useState("");

    const authHeaders = () => ({
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("mockmate_token") || ""}`,
    });

    const generateQuestion = async () => {
        setLoadingQuestion(true);
        setError("");
        setResult(null);
        setReview(null);
        try {
            const response = await fetch(`${API_BASE_URL}/api/interview/coding-question`, {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify({ session_id: Number(sessionId), difficulty, language }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.detail || "Could not generate coding question.");
            setQuestion(data);
            setCode(data.starter_code || "");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not generate coding question.");
        } finally {
            setLoadingQuestion(false);
        }
    };


    const runTests = async () => {
        if (!question) return;
        setRunning(true); setError(""); setReview(null);
        try {
            const response = await fetch(`${API_BASE_URL}/api/code/run-tests`, {
                method: "POST", headers: authHeaders(),
                body: JSON.stringify({ question_id: question.question_id, code, language }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.detail || "Code execution failed.");
            setResult(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Code execution failed.");
        } finally { setRunning(false); }
    };

    const finishCodingRound = async () => {
        if (!question || !result) return;
        setReviewing(true); setError("");
        try {
            const reviewResponse = await fetch(`${API_BASE_URL}/api/code/review`, {
                method: "POST", headers: authHeaders(),
                body: JSON.stringify({ question_id: question.question_id, code, language, test_results: result.results }),
            });
            const reviewData = await reviewResponse.json();
            if (!reviewResponse.ok) throw new Error(reviewData.detail || "AI code review failed.");

            const savedAnswers = sessionStorage.getItem(`mockmate_voice_answers_${sessionId}`);
            const answers = savedAnswers ? JSON.parse(savedAnswers) : {};
            const evaluationResponse = await fetch(`${API_BASE_URL}/api/interview/evaluate`, {
                method: "POST", headers: authHeaders(),
                body: JSON.stringify({ session_id: Number(sessionId), answers }),
            });
            const evaluationData = await evaluationResponse.json();
            if (!evaluationResponse.ok) throw new Error(evaluationData.detail || "Interview evaluation failed.");

            sessionStorage.setItem(`mockmate_final_${sessionId}`, JSON.stringify({
                interview: evaluationData, coding: reviewData, coding_execution: result,
            }));
            router.push(`/interview/${sessionId}/results`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not finish the coding round.");
        } finally { setReviewing(false); }
    };

    return (
        <main className="min-h-screen bg-[#090d16] text-white">
            <header className="border-b border-white/10">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
                    <Link href={`/interview/${sessionId}`} className="flex items-center gap-2 text-sm text-gray-300 hover:text-white"><ArrowLeft className="h-4 w-4" /> Back to interview</Link>
                    <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-indigo-400" /> AI Coding Round</div>
                </div>
            </header>
            <section className="mx-auto max-w-7xl px-6 py-8">
                <div className="mb-6"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400">Technical Round</p><h1 className="mt-2 text-3xl font-bold">DSA Coding Challenge</h1><p className="mt-2 text-gray-400">Choose the difficulty and language. Then ask the AI interviewer to generate a fresh DSA problem for this interview.</p></div>
                <div className="mb-6 grid gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 md:grid-cols-2">
                    <div><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Difficulty</p><div className="flex gap-2">{DIFFICULTIES.map(item => <button key={item} onClick={() => { setDifficulty(item); setQuestion(null); setResult(null); setReview(null); }} className={`rounded-xl px-4 py-2 text-sm font-semibold ${difficulty === item ? "bg-indigo-600 text-white" : "bg-white/10 text-gray-300"}`}>{item}</button>)}</div></div>
                    <div><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Language</p><div className="flex gap-2">{LANGUAGES.map(item => <button key={item.value} onClick={() => { setLanguage(item.value); setQuestion(null); setResult(null); setReview(null); }} className={`rounded-xl px-4 py-2 text-sm font-semibold ${language === item.value ? "bg-indigo-600 text-white" : "bg-white/10 text-gray-300"}`}>{item.label}</button>)}</div></div>
                    <div className="md:col-span-2"><button onClick={generateQuestion} disabled={loadingQuestion} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] disabled:opacity-50">{loadingQuestion ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Ask AI for DSA Question</button></div>
                </div>
                {error && <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{error}</div>}
                {loadingQuestion && !question ? <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-gray-300">Generating your DSA question...</div> : question ? (
                    <div className="grid gap-6 lg:grid-cols-2">
                        <article className="rounded-2xl border border-white/10 bg-white/5 p-6">
                            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-wider text-indigo-400">{question.topic}</p><h2 className="mt-1 text-2xl font-bold">{question.title}</h2></div><span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">{question.difficulty}</span></div>
                            <p className="mt-5 whitespace-pre-line text-sm leading-7 text-gray-300">{question.problem_statement}</p>
                            <h3 className="mt-6 font-semibold">Input</h3><pre className="mt-2 whitespace-pre-wrap rounded-xl bg-black/30 p-4 text-xs text-gray-300">{question.input_format}</pre>
                            <h3 className="mt-5 font-semibold">Output</h3><pre className="mt-2 whitespace-pre-wrap rounded-xl bg-black/30 p-4 text-xs text-gray-300">{question.output_format}</pre>
                            <h3 className="mt-5 font-semibold">Constraints</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-300">{question.constraints.map((c, i) => <li key={i}>{c}</li>)}</ul>
                            {question.examples?.length > 0 && <div className="mt-5"><h3 className="font-semibold">Example</h3><pre className="mt-2 whitespace-pre-wrap rounded-xl bg-black/30 p-4 text-xs text-gray-300">Input: {question.examples[0].input}{"\n"}Output: {question.examples[0].output}</pre></div>}
                        </article>
                        <section className="rounded-2xl border border-white/10 bg-[#0d1422] p-4">
                            <div className="mb-3 flex items-center justify-between"><span className="text-sm font-semibold">{language.toUpperCase()} Editor</span><span className="text-xs text-gray-500">Hidden-test judge</span></div>
                            <textarea value={code} onChange={e => setCode(e.target.value)} spellCheck={false} className="min-h-[520px] w-full resize-y rounded-xl border border-white/10 bg-[#050912] p-4 font-mono text-sm leading-6 text-gray-100 outline-none focus:border-indigo-500" />
                            <div className="mt-4 flex flex-wrap gap-3"><button onClick={runTests} disabled={running || reviewing} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold disabled:opacity-50">{running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Run Tests</button>{result && <button onClick={finishCodingRound} disabled={reviewing} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#0F172A] disabled:opacity-50">{reviewing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Finish Coding Round</button>}</div>
                            {result && <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4"><p className="font-semibold">{result.passed}/{result.total} test cases passed</p><div className="mt-3 space-y-2">{result.results.map((item: any) => <div key={item.case} className={`rounded-lg p-3 text-xs ${item.passed ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300"}`}>Case {item.case}: {item.passed ? "Passed" : "Failed"}</div>)}</div></div>}
                            {review && <div className="mt-4 rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4 text-sm text-gray-200"><strong>AI feedback:</strong> {review.summary}</div>}
                        </section>
                    </div>
                ) : null}
            </section>
        </main>
    );
}
