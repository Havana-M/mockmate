"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { API_BASE_URL } from "@/lib/api";
import { BookOpen, CheckCircle2, ChevronRight, Search, Sparkles } from "lucide-react";

type Question = {
  id: number;
  role_title: string;
  topic: string;
  question: string;
  question_type: string;
  difficulty: string;
};

type CatalogItem = { role_title: string; topic: string; count: number };

export default function QuestionBankPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [completed, setCompleted] = useState<number[]>([]);
  const [role, setRole] = useState("");
  const [topic, setTopic] = useState("");
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("All");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const token = typeof window !== "undefined" ? localStorage.getItem("mockmate_token") : null;

  const load = async (selectedRole = role, selectedTopic = topic) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedRole.trim()) params.set("role_title", selectedRole.trim());
      if (selectedTopic.trim()) params.set("topic", selectedTopic.trim());
      if (difficulty !== "All") params.set("difficulty", difficulty);
      if (search.trim()) params.set("search", search.trim());

      const [questionResponse, catalogResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/api/question-bank?${params.toString()}`),
        fetch(`${API_BASE_URL}/api/question-bank/catalog`),
      ]);

      const questionData = await questionResponse.json();
      const catalogData = await catalogResponse.json();
      if (!questionResponse.ok) throw new Error(questionData.detail || "Failed to load question bank");
      if (!catalogResponse.ok) throw new Error(catalogData.detail || "Failed to load question bank catalog");

      setQuestions(questionData.questions || []);
      setCatalog(catalogData.catalog || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load question bank");
    } finally {
      setLoading(false);
    }
  };

  const loadCompleted = async () => {
    if (!token) return;
    const response = await fetch(`${API_BASE_URL}/api/question-bank/completed`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.ok) {
      const data = await response.json();
      setCompleted(data.question_ids || []);
    }
  };

  useEffect(() => {
    load();
    loadCompleted();
    // Initial load only. Filters are applied by the button below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const roles = useMemo(() => [...new Set(catalog.map((item) => item.role_title))], [catalog]);
  const topicsForRole = useMemo(
    () => [...new Set(catalog.filter((item) => !role || item.role_title === role).map((item) => item.topic))],
    [catalog, role]
  );
  const difficulties = useMemo(() => ["All", ...new Set(questions.map((item) => item.difficulty))], [questions]);

  const generate = async () => {
    if (!token) {
      setError("Please sign in before generating a question bank.");
      return;
    }
    if (!role.trim() || !topic.trim()) {
      setError("Enter a target role and topic first.");
      return;
    }

    setGenerating(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/question-bank/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ role_title: role.trim(), topic: topic.trim(), target_count: 50 }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Failed to generate questions");
      await load(role, topic);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate questions");
    } finally {
      setGenerating(false);
    }
  };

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

  return (
    <AppShell>
      <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
        <section className="mx-auto max-w-7xl px-6 py-10">
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#64748B]">PRACTICE</p>
              <h1 className="mt-2 text-4xl font-extrabold">Question Bank</h1>
              <p className="mt-3 max-w-2xl text-[#64748B]">
                Questions are stored in the database and generated for the role and topic you choose.
              </p>
            </div>
            <Link href="/interview" className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3 font-semibold text-white hover:bg-[#1E293B]">
              Mock Interview <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mb-6 grid gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm md:grid-cols-2 lg:grid-cols-4">
            <input value={role} onChange={(e) => setRole(e.target.value)} list="question-bank-roles" placeholder="Target role" className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 outline-none focus:border-[#334155]" />
            <datalist id="question-bank-roles">{roles.map((value) => <option key={value} value={value} />)}</datalist>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} list="question-bank-topics" placeholder="Topic" className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 outline-none focus:border-[#334155]" />
            <datalist id="question-bank-topics">{topicsForRole.map((value) => <option key={value} value={value} />)}</datalist>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 outline-none focus:border-[#334155]">
              {difficulties.map((value) => <option key={value}>{value}</option>)}
            </select>
            <button onClick={generate} disabled={generating} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 py-3 font-semibold text-white disabled:opacity-60">
              <Sparkles className="h-4 w-4" />
              {generating ? "Generating 50..." : "Generate 50 Questions"}
            </button>
          </div>

          <div className="mb-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#94A3B8]" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search questions, roles, or topics..." className="w-full rounded-xl border border-[#E2E8F0] bg-white py-3 pl-11 pr-4 outline-none focus:border-[#334155]" />
            </div>
            <button onClick={() => load()} className="rounded-xl border border-[#CBD5E1] bg-white px-5 py-3 font-semibold text-[#334155] hover:bg-[#F8FAFC]">Apply Filters</button>
          </div>

          {error && <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Practice Questions</h2>
              <p className="mt-1 text-sm text-[#64748B]">{loading ? "Loading..." : `${questions.length} questions found`}</p>
            </div>
          </div>

          <div className="space-y-4">
            {!loading && questions.map((item, index) => {
              const isCompleted = completed.includes(item.id);
              return (
                <div key={item.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                  <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
                    <div className="flex gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-sm font-bold text-white">{index + 1}</div>
                      <div>
                        <h3 className="text-lg font-bold leading-7">{item.question}</h3>
                        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{item.role_title}</span>
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{item.topic}</span>
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{item.difficulty}</span>
                        </div>
                      </div>
                    </div>
                    <button onClick={() => toggleComplete(item.id)} disabled={!token} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${isCompleted ? "bg-emerald-50 text-emerald-700" : "border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]"}`}>
                      <CheckCircle2 className="h-4 w-4" />
                      {isCompleted ? "Completed" : "Mark Complete"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {!loading && questions.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center shadow-sm">
              <BookOpen className="mx-auto h-10 w-10 text-[#94A3B8]" />
              <h2 className="mt-4 text-xl font-bold">No question-bank records yet</h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-[#64748B]">
                Enter a role and topic, then generate at least 50 questions. They will be saved in the database and reused instead of being hard-coded into the UI.
              </p>
            </div>
          )}
        </section>
      </main>
    </AppShell>
  );
}
