"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, Code2, Mic, Trophy } from "lucide-react";

type FinalData = {
    interview?: { overall_score?: number; questions_evaluated?: number };
    coding?: { score?: number; summary?: string; strengths?: string[]; improvements?: string[]; time_complexity?: string; space_complexity?: string };
    coding_execution?: { passed?: number; total?: number };
};

export default function InterviewResultsPage() {
    const params = useParams();
    const sessionId = String(params.id);
    const [data, setData] = useState<FinalData | null>(null);

    useEffect(() => {
        const raw = sessionStorage.getItem(`mockmate_final_${sessionId}`);
        if (raw) setData(JSON.parse(raw));
    }, [sessionId]);

    if (!data) {
        return <main className="flex min-h-screen items-center justify-center bg-[#090d16] px-6 text-white"><div className="text-center"><h1 className="text-2xl font-bold">Results unavailable</h1><p className="mt-2 text-gray-400">Complete an interview and coding round first.</p><Link href="/dashboard" className="mt-5 inline-block rounded-xl bg-white px-5 py-3 font-semibold text-[#0F172A]">Back to Dashboard</Link></div></main>;
    }

    return (
        <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
            <section className="mx-auto max-w-5xl px-6 py-12">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#64748B]">Interview Complete</p>
                <h1 className="mt-2 text-4xl font-extrabold">Your MockMate Results</h1>
                <p className="mt-3 text-[#64748B]">Your resume-based interview and DSA coding round have been evaluated.</p>
                <div className="mt-8 grid gap-5 md:grid-cols-3">
                    <div className="rounded-2xl border bg-white p-6 shadow-sm"><Mic className="h-6 w-6"/><p className="mt-5 text-sm text-[#64748B]">Interview Score</p><p className="text-4xl font-bold">{Math.round(data.interview?.overall_score || 0)}%</p></div>
                    <div className="rounded-2xl border bg-white p-6 shadow-sm"><Code2 className="h-6 w-6"/><p className="mt-5 text-sm text-[#64748B]">Coding Score</p><p className="text-4xl font-bold">{Math.round(data.coding?.score || 0)}%</p></div>
                    <div className="rounded-2xl border bg-white p-6 shadow-sm"><Trophy className="h-6 w-6"/><p className="mt-5 text-sm text-[#64748B]">Tests Passed</p><p className="text-4xl font-bold">{data.coding_execution?.passed || 0}/{data.coding_execution?.total || 0}</p></div>
                </div>
                <div className="mt-6 rounded-2xl border bg-white p-7 shadow-sm">
                    <h2 className="text-xl font-bold">AI Coding Feedback</h2>
                    <p className="mt-3 leading-7 text-[#475569]">{data.coding?.summary || "No summary available."}</p>
                    <div className="mt-5 grid gap-5 md:grid-cols-2"><div><h3 className="font-semibold">Strengths</h3><ul className="mt-2 space-y-2 text-sm text-[#475569]">{(data.coding?.strengths || []).map((x, i) => <li key={i} className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0"/>{x}</li>)}</ul></div><div><h3 className="font-semibold">Improvements</h3><ul className="mt-2 space-y-2 text-sm text-[#475569]">{(data.coding?.improvements || []).map((x, i) => <li key={i}>{x}</li>)}</ul></div></div>
                </div>
                <Link href="/dashboard" className="mt-7 inline-flex rounded-xl bg-[#0F172A] px-6 py-3 font-semibold text-white">Back to Dashboard</Link>
            </section>
        </main>
    );
}
