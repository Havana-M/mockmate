"use client";

import { useState } from "react";
import Link from "next/link";
import {
    ArrowLeft,
    ChevronDown,
    HelpCircle,
    Search,
} from "lucide-react";

const faqs = [
    {
        question: "How do I start a mock interview?",
        answer:
            "Go to Mock Interviews from the sidebar and select Start New Interview. Choose your target role and difficulty to begin your practice session.",
    },
    {
        question: "Can I upload my resume?",
        answer:
            "Yes. Go to My Resume and upload your resume. Your resume can then be used as part of your interview preparation.",
    },
    {
        question: "How are interview questions generated?",
        answer:
            "MockMate generates interview questions based on the selected role, difficulty, and available preparation information.",
    },
    {
        question: "Can I choose the interview difficulty?",
        answer:
            "Yes. You can choose the difficulty level when starting a mock interview.",
    },
    {
        question: "Where can I see my previous interviews?",
        answer:
            "Open Mock Interviews from the sidebar. Your previous interview sessions are displayed there so you can review them.",
    },
    {
        question: "How is my interview performance calculated?",
        answer:
            "Your performance is evaluated using the responses and assessment criteria used during the interview. Your overall progress can be viewed in the Progress section.",
    },
    {
        question: "Where can I find my weak areas?",
        answer:
            "Open Weak Areas from the Prepare section. It highlights areas that need more practice and provides recommendations.",
    },
    {
        question: "Can I save my code snippets?",
        answer:
            "Yes. Code Snippets lets you save useful code, organize it by language and tags, search through your snippets, and copy them when needed.",
    },
    {
        question: "Can I create personal notes?",
        answer:
            "Yes. My Notes lets you create, edit, search, and delete personal preparation notes.",
    },
    {
        question: "Is my interview progress saved?",
        answer:
            "Your interview activity and progress can be viewed through the relevant Mock Interviews and Progress sections.",
    },
];

export default function HelpPage() {
    const [openIndex, setOpenIndex] = useState<number | null>(null);
    const [search, setSearch] = useState("");

    const filteredFaqs = faqs.filter((faq) => {
        const query = search.toLowerCase();

        return (
            faq.question.toLowerCase().includes(query) ||
            faq.answer.toLowerCase().includes(query)
        );
    });

    const toggleFaq = (index: number) => {
        setOpenIndex((current) =>
            current === index ? null : index
        );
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
                        <HelpCircle className="h-5 w-5" />
                        <span className="font-semibold">
                            Help & Support
                        </span>
                    </div>
                </div>
            </header>

            {/* CONTENT */}
            <section className="mx-auto max-w-4xl px-6 py-12">
                {/* TITLE */}
                <div className="mb-8 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F172A]">
                        <HelpCircle className="h-7 w-7 text-white" />
                    </div>

                    <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-[#64748B]">
                        HELP & SUPPORT
                    </p>

                    <h1 className="mt-2 text-4xl font-extrabold">
                        Common FAQs
                    </h1>

                    <p className="mx-auto mt-3 max-w-2xl text-[#64748B]">
                        Find quick answers to common questions about
                        using MockMate.
                    </p>
                </div>

                {/* SEARCH */}
                <div className="relative mb-8">
                    <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#94A3B8]" />

                    <input
                        type="text"
                        value={search}
                        onChange={(e) =>
                            setSearch(e.target.value)
                        }
                        placeholder="Search FAQs..."
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white py-4 pl-12 pr-4 outline-none transition focus:border-[#64748B] focus:ring-2 focus:ring-[#E2E8F0]"
                    />
                </div>

                {/* FAQ LIST */}
                <div className="space-y-3">
                    {filteredFaqs.map((faq, index) => {
                        const isOpen = openIndex === index;

                        return (
                            <div
                                key={faq.question}
                                className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm"
                            >
                                <button
                                    onClick={() =>
                                        toggleFaq(index)
                                    }
                                    className="flex w-full items-center justify-between gap-5 px-6 py-5 text-left transition hover:bg-[#F8FAFC]"
                                >
                                    <span className="font-semibold">
                                        {faq.question}
                                    </span>

                                    <ChevronDown
                                        className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-200 ${isOpen
                                                ? "rotate-180"
                                                : ""
                                            }`}
                                    />
                                </button>

                                {isOpen && (
                                    <div className="border-t border-[#E2E8F0] px-6 py-5">
                                        <p className="text-sm leading-7 text-[#64748B]">
                                            {faq.answer}
                                        </p>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* EMPTY STATE */}
                {filteredFaqs.length === 0 && (
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center shadow-sm">
                        <HelpCircle className="mx-auto h-10 w-10 text-[#94A3B8]" />

                        <h2 className="mt-4 text-xl font-bold">
                            No FAQ found
                        </h2>

                        <p className="mt-2 text-sm text-[#64748B]">
                            Try searching with a different keyword.
                        </p>
                    </div>
                )}

                {/* BOTTOM CTA */}
                <div className="mt-10 rounded-2xl bg-[#0F172A] p-7 text-white">
                    <h2 className="text-xl font-bold">
                        Still preparing for your interview?
                    </h2>

                    <p className="mt-2 text-sm leading-6 text-[#CBD5E1]">
                        Use Interview Prep, Question Bank, and Mock
                        Interviews to continue practicing.
                    </p>

                    <div className="mt-5 flex flex-wrap gap-3">
                        <Link
                            href="/interview-prep"
                            className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#E2E8F0]"
                        >
                            Interview Prep
                        </Link>

                        <Link
                            href="/question-bank"
                            className="rounded-xl border border-[#475569] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
                        >
                            Question Bank
                        </Link>
                    </div>
                </div>
            </section>
        </main>
    );
}