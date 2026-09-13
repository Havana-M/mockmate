import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import {
  ArrowRight,
  BarChart3,
  Code2,
  FileText,
  Mic,
  ShieldCheck,
} from "lucide-react";

const capabilities = [
  {
    title: "Voice Mock Interviews",
    description: "Practice realistic technical and behavioral interviews with role-aware AI questions.",
    icon: Mic,
  },
  {
    title: "Resume-Aware Questions",
    description: "Use your uploaded resume to make interview questions relevant to your projects and skills.",
    icon: FileText,
  },
  {
    title: "Coding Rounds",
    description: "Solve coding problems in your preferred language and execute submissions through the coding engine.",
    icon: Code2,
  },
  {
    title: "Real Performance Tracking",
    description: "See scores, feedback, weak areas, and interview history based on your actual activity.",
    icon: BarChart3,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Navbar />

      <main>
        <section className="bg-[#0F172A] px-6 py-20 text-white sm:py-24">
          <div className="mx-auto max-w-6xl text-center">
            <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
              <ShieldCheck className="h-4 w-4" />
              AI Interview Preparation
            </div>

            <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight sm:text-6xl">
              Prepare for technical interviews with MockMate
            </h1>

            <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-slate-300">
              Practice role-specific voice interviews, coding rounds, resume-based questions, and performance review in one place.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 font-semibold text-[#0F172A] transition hover:bg-slate-200"
              >
                Start Free Practice
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-xl border border-slate-600 px-6 py-3.5 font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                Sign In
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-10">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#64748B]">
              WHAT MOCKMATE PROVIDES
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Everything stays connected to your real practice
            </h2>
            <p className="mt-3 max-w-2xl text-[#64748B]">
              Your dashboard, interviews, coding activity, resumes, and performance should reflect what you actually do — not demo numbers.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {capabilities.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-xl font-bold">{item.title}</h3>
                  <p className="mt-2 leading-7 text-[#64748B]">{item.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
