"use client";

import { useEffect, useMemo, useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import Link from "next/link";
import {
    ArrowLeft,
    Check,
    ChevronDown,
    Code2,
    Copy,
    Heart,
    Plus,
    Search,
    Trash2,
    X,
} from "lucide-react";

type Snippet = {
    id: number;
    title: string;
    language: string;
    tags: string[];
    code: string;
    favorite: boolean;
};

const languages = [
    "All",
    "Python",
    "JavaScript",
    "TypeScript",
    "SQL",
    "Java",
    "C++",
];

export default function CodeSnippetsPage() {
    const [snippets, setSnippets] = useState<Snippet[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const authHeaders = () => ({
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("mockmate_token") || ""}`,
    });

    useEffect(() => {
        const loadSnippets = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/api/snippets`, { headers: authHeaders() });
                const data = await response.json();
                if (!response.ok) throw new Error(data.detail || "Failed to load snippets.");
                setSnippets(data.snippets || []);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to load snippets.");
            } finally {
                setLoading(false);
            }
        };
        loadSnippets();
    }, []);

    const [search, setSearch] = useState("");
    const [language, setLanguage] = useState("All");
    const [showFavorites, setShowFavorites] = useState(false);

    const [showModal, setShowModal] = useState(false);

    const [newTitle, setNewTitle] = useState("");
    const [newLanguage, setNewLanguage] = useState("Python");
    const [newTags, setNewTags] = useState("");
    const [newCode, setNewCode] = useState("");

    const [copiedId, setCopiedId] = useState<number | null>(null);

    const filteredSnippets = useMemo(() => {
        return snippets.filter((snippet) => {
            const searchValue = search.toLowerCase();

            const matchesSearch =
                snippet.title
                    .toLowerCase()
                    .includes(searchValue) ||
                snippet.code
                    .toLowerCase()
                    .includes(searchValue) ||
                snippet.tags.some((tag) =>
                    tag.toLowerCase().includes(searchValue)
                );

            const matchesLanguage =
                language === "All" ||
                snippet.language === language;

            const matchesFavorite =
                !showFavorites || snippet.favorite;

            return (
                matchesSearch &&
                matchesLanguage &&
                matchesFavorite
            );
        });
    }, [snippets, search, language, showFavorites]);

    const toggleFavorite = async (id: number) => {
        const snippet = snippets.find((item) => item.id === id);
        if (!snippet) return;
        try {
            const response = await fetch(`${API_BASE_URL}/api/snippets/${id}`, {
                method: "PATCH", headers: authHeaders(),
                body: JSON.stringify({ favorite: !snippet.favorite }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.detail || "Could not update favorite.");
            setSnippets((current) => current.map((item) => item.id === id ? data : item));
        } catch (err) { setError(err instanceof Error ? err.message : "Could not update favorite."); }
    };

    const deleteSnippet = async (id: number) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/snippets/${id}`, { method: "DELETE", headers: authHeaders() });
            const data = await response.json();
            if (!response.ok) throw new Error(data.detail || "Could not delete snippet.");
            setSnippets((current) => current.filter((snippet) => snippet.id !== id));
        } catch (err) { setError(err instanceof Error ? err.message : "Could not delete snippet."); }
    };

    const copySnippet = async (snippet: Snippet) => {
        try {
            await navigator.clipboard.writeText(snippet.code);

            setCopiedId(snippet.id);

            setTimeout(() => {
                setCopiedId(null);
            }, 1500);
        } catch (error) {
            console.error("Failed to copy snippet:", error);
        }
    };

    const addSnippet = () => {
        if (!newTitle.trim() || !newCode.trim()) {
            return;
        }

        const saveSnippet = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/api/snippets`, {
                    method: "POST", headers: authHeaders(),
                    body: JSON.stringify({
                        title: newTitle.trim(), language: newLanguage,
                        tags: newTags.split(",").map((tag) => tag.trim()).filter(Boolean),
                        code: newCode,
                    }),
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.detail || "Could not save snippet.");
                setSnippets((current) => [data, ...current]);
                setNewTitle(""); setNewLanguage("Python"); setNewTags(""); setNewCode(""); setShowModal(false);
            } catch (err) { setError(err instanceof Error ? err.message : "Could not save snippet."); }
        };
        void saveSnippet();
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
                        <Code2 className="h-5 w-5" />
                        <span className="font-semibold">
                            Code Snippets
                        </span>
                    </div>
                </div>
            </header>

            <section className="mx-auto max-w-7xl px-6 py-10">
                {error && <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
                {loading && <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">Loading your snippets...</div>}
                {/* TITLE */}
                <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#64748B]">
                            MY SPACE
                        </p>

                        <h1 className="mt-2 text-4xl font-extrabold">
                            Code Snippets
                        </h1>

                        <p className="mt-3 max-w-2xl text-[#64748B]">
                            Save useful solutions, patterns, and code
                            examples for quick access during your
                            preparation.
                        </p>
                    </div>

                    <button
                        onClick={() => setShowModal(true)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3 font-semibold text-white transition hover:bg-[#1E293B]"
                    >
                        <Plus className="h-5 w-5" />
                        Add Snippet
                    </button>
                </div>

                {/* STATS */}
                <div className="mb-8 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                        <p className="text-sm text-[#64748B]">
                            Total Snippets
                        </p>

                        <p className="mt-1 text-3xl font-extrabold">
                            {snippets.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                        <p className="text-sm text-[#64748B]">
                            Favorites
                        </p>

                        <p className="mt-1 text-3xl font-extrabold">
                            {
                                snippets.filter(
                                    (snippet) =>
                                        snippet.favorite
                                ).length
                            }
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                        <p className="text-sm text-[#64748B]">
                            Languages
                        </p>

                        <p className="mt-1 text-3xl font-extrabold">
                            {
                                new Set(
                                    snippets.map(
                                        (snippet) =>
                                            snippet.language
                                    )
                                ).size
                            }
                        </p>
                    </div>
                </div>

                {/* FILTER BAR */}
                <div className="mb-8 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                    <div className="flex flex-col gap-3 lg:flex-row">
                        <div className="relative flex-1">
                            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#94A3B8]" />

                            <input
                                value={search}
                                onChange={(e) =>
                                    setSearch(e.target.value)
                                }
                                placeholder="Search snippets..."
                                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-3 pl-12 pr-4 outline-none transition focus:border-[#64748B]"
                            />
                        </div>

                        <div className="relative">
                            <select
                                value={language}
                                onChange={(e) =>
                                    setLanguage(e.target.value)
                                }
                                className="w-full appearance-none rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-3 pl-4 pr-10 outline-none lg:w-48"
                            >
                                {languages.map((item) => (
                                    <option
                                        key={item}
                                        value={item}
                                    >
                                        {item}
                                    </option>
                                ))}
                            </select>

                            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                        </div>

                        <button
                            onClick={() =>
                                setShowFavorites(
                                    !showFavorites
                                )
                            }
                            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${showFavorites
                                    ? "bg-[#0F172A] text-white"
                                    : "border border-[#CBD5E1] text-[#475569] hover:bg-[#F8FAFC]"
                                }`}
                        >
                            <Heart
                                className={`h-4 w-4 ${showFavorites
                                        ? "fill-current"
                                        : ""
                                    }`}
                            />
                            Favorites
                        </button>
                    </div>
                </div>

                {/* SNIPPETS */}
                {filteredSnippets.length > 0 ? (
                    <div className="grid gap-5 lg:grid-cols-2">
                        {filteredSnippets.map((snippet) => (
                            <article
                                key={snippet.id}
                                className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm transition hover:shadow-md"
                            >
                                {/* CARD HEADER */}
                                <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] p-5">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="text-lg font-bold">
                                                {snippet.title}
                                            </h2>

                                            <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-xs font-semibold text-[#475569]">
                                                {snippet.language}
                                            </span>
                                        </div>

                                        <div className="mt-3 flex flex-wrap gap-2">
                                            {snippet.tags.map(
                                                (tag) => (
                                                    <span
                                                        key={tag}
                                                        className="text-xs text-[#64748B]"
                                                    >
                                                        #{tag}
                                                    </span>
                                                )
                                            )}
                                        </div>
                                    </div>

                                    <button
                                        onClick={() =>
                                            toggleFavorite(
                                                snippet.id
                                            )
                                        }
                                        className="rounded-lg p-2 text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                                        title="Toggle favorite"
                                    >
                                        <Heart
                                            className={`h-5 w-5 ${snippet.favorite
                                                    ? "fill-current"
                                                    : ""
                                                }`}
                                        />
                                    </button>
                                </div>

                                {/* CODE */}
                                <div className="bg-[#0F172A] p-5">
                                    <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-sm leading-6 text-[#E2E8F0]">
                                        <code>
                                            {snippet.code}
                                        </code>
                                    </pre>
                                </div>

                                {/* ACTIONS */}
                                <div className="flex items-center justify-between p-4">
                                    <button
                                        onClick={() =>
                                            copySnippet(
                                                snippet
                                            )
                                        }
                                        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#475569] transition hover:bg-[#F1F5F9]"
                                    >
                                        {copiedId ===
                                            snippet.id ? (
                                            <>
                                                <Check className="h-4 w-4" />
                                                Copied
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="h-4 w-4" />
                                                Copy Code
                                            </>
                                        )}
                                    </button>

                                    <button
                                        onClick={() =>
                                            deleteSnippet(
                                                snippet.id
                                            )
                                        }
                                        className="rounded-lg p-2 text-[#94A3B8] transition hover:bg-red-50 hover:text-red-600"
                                        title="Delete snippet"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center shadow-sm">
                        <Code2 className="mx-auto h-10 w-10 text-[#94A3B8]" />

                        <h2 className="mt-4 text-xl font-bold">
                            No snippets found
                        </h2>

                        <p className="mt-2 text-sm text-[#64748B]">
                            Try a different search or add a new
                            snippet.
                        </p>
                    </div>
                )}

                {/* CTA */}
                <div className="mt-10 rounded-2xl bg-[#0F172A] p-8 text-white">
                    <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                        <div>
                            <h2 className="text-2xl font-bold">
                                Keep your best solutions close.
                            </h2>

                            <p className="mt-2 text-sm text-[#CBD5E1]">
                                Save patterns you learn while preparing
                                for technical interviews.
                            </p>
                        </div>

                        <Link
                            href="/coding-round"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-[#0F172A] transition hover:bg-[#E2E8F0]"
                        >
                            Open Coding Assessment
                            <Code2 className="h-5 w-5" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* ADD SNIPPET MODAL */}
            {showModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-[#E2E8F0] p-6">
                            <div>
                                <h2 className="text-xl font-bold">
                                    Add Code Snippet
                                </h2>

                                <p className="mt-1 text-sm text-[#64748B]">
                                    Save a useful piece of code for
                                    later.
                                </p>
                            </div>

                            <button
                                onClick={() =>
                                    setShowModal(false)
                                }
                                className="rounded-lg p-2 text-[#64748B] hover:bg-[#F1F5F9]"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-5 p-6">
                            <div>
                                <label className="mb-2 block text-sm font-semibold">
                                    Title
                                </label>

                                <input
                                    value={newTitle}
                                    onChange={(e) =>
                                        setNewTitle(
                                            e.target.value
                                        )
                                    }
                                    placeholder="e.g. Merge Sort"
                                    className="w-full rounded-xl border border-[#CBD5E1] px-4 py-3 outline-none focus:border-[#64748B]"
                                />
                            </div>

                            <div className="grid gap-5 md:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-semibold">
                                        Language
                                    </label>

                                    <select
                                        value={newLanguage}
                                        onChange={(e) =>
                                            setNewLanguage(
                                                e.target.value
                                            )
                                        }
                                        className="w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 outline-none focus:border-[#64748B]"
                                    >
                                        {languages
                                            .filter(
                                                (item) =>
                                                    item !==
                                                    "All"
                                            )
                                            .map(
                                                (item) => (
                                                    <option
                                                        key={
                                                            item
                                                        }
                                                        value={
                                                            item
                                                        }
                                                    >
                                                        {item}
                                                    </option>
                                                )
                                            )}
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-semibold">
                                        Tags
                                    </label>

                                    <input
                                        value={newTags}
                                        onChange={(e) =>
                                            setNewTags(
                                                e.target.value
                                            )
                                        }
                                        placeholder="DSA, Arrays"
                                        className="w-full rounded-xl border border-[#CBD5E1] px-4 py-3 outline-none focus:border-[#64748B]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold">
                                    Code
                                </label>

                                <textarea
                                    value={newCode}
                                    onChange={(e) =>
                                        setNewCode(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Paste your code here..."
                                    rows={12}
                                    className="w-full resize-y rounded-xl border border-[#CBD5E1] bg-[#0F172A] px-4 py-3 font-mono text-sm leading-6 text-white outline-none focus:border-[#64748B]"
                                />
                            </div>

                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() =>
                                        setShowModal(false)
                                    }
                                    className="rounded-xl border border-[#CBD5E1] px-5 py-3 text-sm font-semibold text-[#475569] transition hover:bg-[#F8FAFC]"
                                >
                                    Cancel
                                </button>

                                <button
                                    onClick={addSnippet}
                                    disabled={
                                        !newTitle.trim() ||
                                        !newCode.trim()
                                    }
                                    className="rounded-xl bg-[#0F172A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Save Snippet
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}