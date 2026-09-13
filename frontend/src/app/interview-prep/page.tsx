"use client";

import React from "react";
import Link from "next/link";
import {
    ArrowLeft,
    BookOpen,
    Brain,
    Code2,
    MessageSquare,
    CheckCircle2,
    Clock3,
    Target,
    Lightbulb,
    ChevronRight,
    Mic,
    FileText,
} from "lucide-react";

const preparationSteps = [
    {
        title: "Resume Preparation",
        description:
            "Review your resume and prepare to explain your projects, skills, and experience.",
        icon: FileText,
        status: "Recommended",
        href: "/resume",
    },
    {
        title: "Technical Questions",
        description:
            "Practice questions related to programming, DSA, databases, and core CS concepts.",
        icon: Code2,
        status: "Practice",
        href: "/question-bank",
    },
    {
        title: "Behavioral Questions",
        description:
            "Prepare structured answers for common HR and behavioral interview questions.",
        icon: MessageSquare,
        status: "Practice",
        href: "/question-bank",
    },
    {
        title: "Mock Interview",
        description:
            "Take a complete AI-powered mock interview based on your target role.",
        icon: Mic,
        status: "Recommended",
        href: "/interview",
    },
];

const topics = [
    {
        title: "Data Structures & Algorithms",
        description: "Arrays, strings, linked lists, stacks, queues, trees and more.",
        icon: Code2,
    },
    {
        title: "Programming Fundamentals",
        description: "Practice programming concepts and problem-solving questions.",
        icon: Brain,
    },
    {
        title: "Database & SQL",
        description: "Prepare for SQL queries, DBMS concepts and database questions.",
        icon: BookOpen,
    },
    {
        title: "Behavioral & HR",
        description: "Improve your answers to common HR and behavioral questions.",
        icon: MessageSquare,
    },
];

const tips = [
    "Understand your resume before every interview.",
    "Practice explaining your projects in simple words.",
    "Think aloud while solving technical problems.",
    "Use specific examples when answering behavioral questions.",
    "Review your mistakes after every practice session.",
];

export default function InterviewPrepPage() {
    return (
        <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
            {/* HEADER */}
            <header className="sticky top-0 z-50 border-b border-[#E2E8F0] bg-[#0F172A]">
                <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
                    <Link
                        href="/dashboard"
                        className="flex items-center gap-2 text-sm font-semibold text-white transition hover:text-[#B4C0D1]"
                    >
                        <ArrowLeft className="h-5 w-5" />
                        Back to Dashboard
                    </Link>

                    <div className="flex items-center gap-2 text-white">
                        <BookOpen className="h-5 w-5" />
                        <span className="font-semibold">
                            Interview Prep
                        </span>
                    </div>
                </div>
            </header>

            {/* MAIN */}
            <main className="mx-auto max-w-7xl px-6 py-12">
                {/* HERO */}
                <section className="mb-10">
                    <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#64748B]">
                        PREPARE SMARTER
                    </p>

                    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                        <div>
                            <h1 className="text-4xl font-extrabold tracking-tight text-[#0F172A] md:text-5xl">
                                Interview Preparation
                            </h1>

                            <p className="mt-4 max-w-2xl text-lg leading-8 text-[#64748B]">
                                Build your confidence with structured preparation
                                for technical, behavioral, and AI-powered mock
                                interviews.
                            </p>
                        </div>

                        <Link
                            href="/interview"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-6 py-3.5 font-semibold text-white shadow-sm transition hover:bg-[#1E293B]"
                        >
                            <Mic className="h-5 w-5" />
                            Start Mock Interview
                        </Link>
                    </div>
                </section>

                {/* QUICK STATS */}
                <section className="mb-10 grid gap-5 md:grid-cols-3">
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F172A]">
                            <Target className="h-5 w-5 text-white" />
                        </div>

                        <p className="text-sm font-medium text-[#64748B]">
                            Your Goal
                        </p>

                        <h2 className="mt-1 text-xl font-bold">
                            Get Interview Ready
                        </h2>

                        <p className="mt-2 text-sm text-[#64748B]">
                            Follow the preparation path below.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F172A]">
                            <Clock3 className="h-5 w-5 text-white" />
                        </div>

                        <p className="text-sm font-medium text-[#64748B]">
                            Recommended
                        </p>

                        <h2 className="mt-1 text-xl font-bold">
                            Daily Practice
                        </h2>

                        <p className="mt-2 text-sm text-[#64748B]">
                            Spend a little time practicing every day.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F172A]">
                            <Brain className="h-5 w-5 text-white" />
                        </div>

                        <p className="text-sm font-medium text-[#64748B]">
                            Focus
                        </p>

                        <h2 className="mt-1 text-xl font-bold">
                            Practice + Feedback
                        </h2>

                        <p className="mt-2 text-sm text-[#64748B]">
                            Practice, review mistakes, and improve.
                        </p>
                    </div>
                </section>

                {/* PREPARATION ROADMAP */}
                <section className="mb-10">
                    <div className="mb-6">
                        <p className="text-sm font-semibold uppercase tracking-[0.15em] text-[#64748B]">
                            YOUR ROADMAP
                        </p>

                        <h2 className="mt-2 text-2xl font-bold">
                            Prepare for every stage
                        </h2>

                        <p className="mt-2 text-[#64748B]">
                            Work through these areas before your interview.
                        </p>
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                        {preparationSteps.map((step) => {
                            const Icon = step.icon;

                            return (
                                <Link
                                    key={step.title}
                                    href={step.href}
                                    className="group block rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex items-start gap-4">
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0F172A]">
                                                <Icon className="h-5 w-5 text-white" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-bold">{step.title}</h3>
                                                <p className="mt-2 text-sm leading-6 text-[#64748B]">{step.description}</p>
                                            </div>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#475569]">{step.status}</span>
                                    </div>
                                    <div className="mt-5 flex items-center justify-end border-t border-[#E2E8F0] pt-4">
                                        <span className="flex items-center gap-1 text-sm font-semibold text-[#334155] transition group-hover:text-[#0F172A]">
                                            Explore
                                            <ChevronRight className="h-4 w-4" />
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </section>

                {/* TOPICS */}
                <section className="mb-10">
                    <div className="mb-6">
                        <p className="text-sm font-semibold uppercase tracking-[0.15em] text-[#64748B]">
                            PRACTICE AREAS
                        </p>

                        <h2 className="mt-2 text-2xl font-bold">
                            What should you prepare?
                        </h2>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {topics.map((topic) => {
                            const Icon = topic.icon;

                            return (
                                <div
                                    key={topic.title}
                                    className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm transition hover:shadow-md"
                                >
                                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#F1F5F9]">
                                        <Icon className="h-5 w-5 text-[#0F172A]" />
                                    </div>

                                    <h3 className="font-bold">
                                        {topic.title}
                                    </h3>

                                    <p className="mt-2 text-sm leading-6 text-[#64748B]">
                                        {topic.description}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* TIPS */}
                <section className="mb-10 rounded-2xl border border-[#E2E8F0] bg-white p-7 shadow-sm">
                    <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0F172A]">
                            <Lightbulb className="h-5 w-5 text-white" />
                        </div>

                        <div>
                            <h2 className="text-xl font-bold">
                                Interview Tips
                            </h2>

                            <p className="mt-1 text-sm text-[#64748B]">
                                Small improvements can make a big difference.
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 grid gap-4 md:grid-cols-2">
                        {tips.map((tip, index) => (
                            <div
                                key={index}
                                className="flex items-start gap-3"
                            >
                                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#334155]" />

                                <p className="text-sm leading-6 text-[#475569]">
                                    {tip}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* CTA */}
                <section className="rounded-2xl bg-[#0F172A] p-8 text-white md:p-10">
                    <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                        <div>
                            <p className="text-sm font-semibold uppercase tracking-[0.15em] text-[#94A3B8]">
                                READY?
                            </p>

                            <h2 className="mt-2 text-2xl font-bold md:text-3xl">
                                Put your preparation to the test.
                            </h2>

                            <p className="mt-2 max-w-xl text-sm leading-6 text-[#CBD5E1]">
                                Start an AI-powered mock interview and practice
                                answering questions in a realistic interview
                                environment.
                            </p>
                        </div>

                        <Link
                            href="/interview"
                            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3.5 font-semibold text-[#0F172A] transition hover:bg-[#E2E8F0]"
                        >
                            Start Interview
                            <ChevronRight className="h-5 w-5" />
                        </Link>
                    </div>
                </section>
            </main>
        </div>
    );
}