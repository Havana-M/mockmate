"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { API_BASE_URL } from "@/lib/api";
import { BookOpen, CheckCircle2, ChevronDown, ChevronRight, ChevronUp, Sparkles } from "lucide-react";

type Question = {
  id: number;
  role_title: string;
  topic: string;
  question: string;
  question_type: string;
  difficulty: string;
  correct_answer?: string;
  explanation?: string;
  answer_explanation?: string;
};

type CatalogItem = { role_title: string; topic: string; count: number };

export default function QuestionBankPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [completed, setCompleted] = useState<number[]>([]);
  const [expandedIds, setExpandedIds] = useState<number[]>([]);
  const [role, setRole] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [hasGenerated, setHasGenerated] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [generatedFor, setGeneratedFor] = useState("");
  const [error, setError] = useState<string | null>(null);

  const token = typeof window !== "undefined" ? localStorage.getItem("mockmate_token") : null;
  const selectionKey = `${role.trim().toLowerCase()}|${topic.trim().toLowerCase()}|${difficulty}`;
  const canLoadMore = generatedFor === selectionKey;

  const generate = async (append = false) => {
    if (!token) {
      setError("Please sign in before generating questions.");
      return;
    }
    if (!role.trim() || !topic.trim()) {
      setError("Please enter both a target role and topic before generating questions.");
      return;
    }

    if (append) setLoadingMore(true);
    else setGenerating(true);
    setError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 55_000);

    try {
      const response = await fetch(`${API_BASE_URL}/api/question-bank/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          role_title: role.trim(),
          topic: topic.trim(),
          difficulty,
          target_count: 10,
        }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Failed to generate questions. Please try again.");

      const batch = (data.questions || []) as Question[];
      if (batch.length === 0) throw new Error("No new questions were generated. Please try this batch again.");
      setQuestions((current) => append ? [...current, ...batch] : batch);
      setHasGenerated(true);
      setGeneratedFor(`${role.trim().toLowerCase()}|${topic.trim().toLowerCase()}|${difficulty}`);
      setCatalog((current) => {
        const found = current.some((item) => item.role_title.toLowerCase() === role.trim().toLowerCase() && item.topic.toLowerCase() === topic.trim().toLowerCase());
        if (!found) return [...current, { role_title: role.trim(), topic: topic.trim(), count: data.total || batch.length }];
        return current.map((item) =>
          item.role_title.toLowerCase() === role.trim().toLowerCase() && item.topic.toLowerCase() === topic.trim().toLowerCase()
            ? { ...item, count: data.total || item.count + batch.length }
            : item
        );
      });
    } catch (err) {
      setError(
        err instanceof DOMException && err.name === "AbortError"
          ? "Question generation took too long. Please try again."
          : err instanceof Error
            ? err.message
            : "Failed to generate questions. Please verify your connection and try again."
      );
    } finally {
      window.clearTimeout(timeoutId);
      setGenerating(false);
      setLoadingMore(false);
    }
  };

  const loadCompleted = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/question-bank/completed`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setCompleted(data.question_ids || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    // Only load catalog metadata and user progress on initial page load; do NOT display questions initially.
    const init = async () => {
      try {
        const catalogResponse = await fetch(`${API_BASE_URL}/api/question-bank/catalog`);
        if (catalogResponse.ok) {
          const catalogData = await catalogResponse.json();
          setCatalog(catalogData.catalog || []);
        }
      } catch {
        // ignore
      }
      loadCompleted();
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const roles = useMemo(() => [...new Set(catalog.map((item) => item.role_title))], [catalog]);
  const topicsForRole = useMemo(
    () => [...new Set(catalog.filter((item) => !role || item.role_title === role).map((item) => item.topic))],
    [catalog, role]
  );
  const difficulties = ["Medium", "Easy", "Hard", "Mixed"];

  const toggleComplete = async (id: number) => {
    if (!token) return;
    const next = !completed.includes(id);
    const response = await fetch(`${API_BASE_URL}/api/question-bank/${id}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ completed: next }),
    });
    if (response.ok) {
      setCompleted((current) => next ? [...current, id] : current.filter((value) => value !== id));
    }
  };

  const toggleExpanded = (id: number) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <AppShell>
      <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
        <section className="mx-auto max-w-7xl px-6 py-10">
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#64748B]">PRACTICE</p>
              <h1 className="mt-2 text-4xl font-extrabold">Question Bank</h1>
            </div>
            <Link href="/interview" className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3 font-semibold text-white hover:bg-[#1E293B]">
              Mock Interview <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mb-6 grid gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm md:grid-cols-2 lg:grid-cols-4">
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              list="question-bank-roles"
              placeholder="Target role (e.g. Frontend Developer)"
              className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 outline-none focus:border-[#334155]"
            />
            <datalist id="question-bank-roles">{roles.map((value) => <option key={value} value={value} />)}</datalist>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              list="question-bank-topics"
              placeholder="Topic (e.g. React, Docker)"
              className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 outline-none focus:border-[#334155]"
            />
            <datalist id="question-bank-topics">{topicsForRole.map((value) => <option key={value} value={value} />)}</datalist>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 outline-none focus:border-[#334155]"
            >
              {difficulties.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <button
              onClick={() => generate()}
              disabled={generating || loadingMore}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 py-3 font-semibold text-white disabled:opacity-60 hover:bg-[#1E293B] transition-colors"
            >
              <Sparkles className={`h-4 w-4 ${generating ? "animate-spin" : ""}`} />
              {generating ? "Generating 10 Questions..." : hasGenerated ? "Generate New Set" : "Generate 10 Questions"}
            </button>
          </div>

          {error && <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

          {generating && (
            <div className="mb-8 rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white">
                <Sparkles className="h-7 w-7 animate-spin text-amber-300" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-[#0F172A]">Generating Questions...</h3>
              <p className="mx-auto mt-2 max-w-lg text-sm text-[#64748B]">
                Preparing 10 focused questions for <strong className="text-[#0F172A]">{role}</strong> · {topic} ({difficulty} difficulty).
              </p>
            </div>
          )}

          {!generating && !hasGenerated && (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center shadow-sm">
              <BookOpen className="mx-auto h-10 w-10 text-[#94A3B8]" />
              <h2 className="mt-4 text-xl font-bold text-[#0F172A]">Ready to Practice?</h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-[#64748B]">
                Enter a target role and topic, select a difficulty, and generate 10 tailored questions. Load another batch whenever you are ready.
              </p>
            </div>
          )}

          {!generating && hasGenerated && (
            <>
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">Practice Questions</h2>
                  <p className="mt-1 text-sm text-[#64748B]">
                    {questions.length} questions generated for {role} ({topic})
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {questions.map((item, index) => {
                  const isCompleted = completed.includes(item.id);
                  const isExpanded = expandedIds.includes(item.id);
                  return (
                    <div key={item.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition-all hover:shadow-md">
                      <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
                        <div className="flex gap-4">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-sm font-bold text-white">{index + 1}</div>
                          <div>
                            <h3 className="text-lg font-bold leading-7 text-[#0F172A]">{item.question}</h3>
                            <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                              <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{item.role_title}</span>
                              <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{item.topic}</span>
                              <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{item.difficulty}</span>
                            </div>
                          </div>
                        </div>
                        <button onClick={() => toggleComplete(item.id)} disabled={!token} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${isCompleted ? "bg-emerald-50 text-emerald-700" : "border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]"}`}>
                          <CheckCircle2 className="h-4 w-4" />
                          {isCompleted ? "Completed" : "Mark Complete"}
                        </button>
                      </div>

                      <div className="mt-5 border-t border-[#F1F5F9] pt-4">
                        <button
                          onClick={() => toggleExpanded(item.id)}
                          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] hover:text-[#334155] transition-colors"
                        >
                          <span>{isExpanded ? "Hide Answer & Explanation" : "View Answer & Explanation"}</span>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-[#64748B]" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-[#64748B]" />
                          )}
                        </button>

                        {isExpanded && (
                          <div className="mt-3 space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
                            <div>
                              <div className="flex items-center gap-2 font-semibold text-emerald-800">
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                <span>Correct Answer</span>
                              </div>
                              <p className="mt-1.5 pl-6 leading-relaxed text-[#1E293B]">
                                {item.correct_answer || item.answer_explanation || "No answer provided."}
                              </p>
                            </div>

                            {(item.explanation || (item.answer_explanation && item.answer_explanation !== item.correct_answer)) && (
                              <div className="border-t border-[#E2E8F0] pt-3">
                                <div className="flex items-center gap-2 font-semibold text-slate-800">
                                  <Sparkles className="h-4 w-4 text-amber-500 shrink-0" />
                                  <span>Explanation</span>
                                </div>
                                <p className="mt-1.5 pl-6 leading-relaxed text-[#475569]">
                                  {item.explanation || item.answer_explanation}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {questions.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center shadow-sm">
                    <BookOpen className="mx-auto h-10 w-10 text-[#94A3B8]" />
                    <h2 className="mt-4 text-xl font-bold">No questions found</h2>
                    <p className="mx-auto mt-2 max-w-xl text-sm text-[#64748B]">
                      Click &quot;Generate Questions&quot; to generate questions for this role and topic.
                    </p>
                  </div>
                )}

                {questions.length > 0 && (
                  <div className="flex justify-center py-4">
                    <button
                      onClick={() => generate(true)}
                      disabled={generating || loadingMore || !canLoadMore}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Sparkles className={`h-4 w-4 ${loadingMore ? "animate-spin" : ""}`} />
                      {loadingMore ? "Generating Next 10..." : canLoadMore ? "Load More Questions" : "Generate a New Set Above"}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </main>
    </AppShell>
  );
}
