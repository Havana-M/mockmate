"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { API_BASE_URL } from "@/lib/api";
import { User, Mail, Lock, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Registration failed");

      localStorage.setItem("mockmate_token", data.access_token);
      localStorage.setItem("mockmate_user", JSON.stringify(data.user));
      setSuccess(true);
      setTimeout(() => router.push("/dashboard"), 500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Navbar />
      <main className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-7xl items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
          <div className="mb-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F172A] text-white">
              <User className="h-5 w-5" />
            </div>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight">Create your account</h1>
            <p className="mt-2 text-sm text-[#64748B]">Start building your real interview practice history.</p>
          </div>

          {error && <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><AlertCircle className="h-5 w-5 shrink-0" />{error}</div>}
          {success && <div className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"><CheckCircle2 className="h-5 w-5 shrink-0" />Account created. Redirecting...</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#334155]">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#94A3B8]" />
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} type="text" required placeholder="Your name" className="w-full rounded-xl border border-[#CBD5E1] bg-white py-3 pl-11 pr-4 text-[#0F172A] outline-none transition focus:border-[#334155] focus:ring-2 focus:ring-slate-100" />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#334155]">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#94A3B8]" />
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder="you@example.com" className="w-full rounded-xl border border-[#CBD5E1] bg-white py-3 pl-11 pr-4 text-[#0F172A] outline-none transition focus:border-[#334155] focus:ring-2 focus:ring-slate-100" />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#334155]">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#94A3B8]" />
                <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required placeholder="Create a password" className="w-full rounded-xl border border-[#CBD5E1] bg-white py-3 pl-11 pr-4 text-[#0F172A] outline-none transition focus:border-[#334155] focus:ring-2 focus:ring-slate-100" />
              </div>
            </div>
            <button disabled={loading} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3.5 font-semibold text-white transition hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? "Creating account..." : "Create Account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[#64748B]">
            Already have an account? <Link href="/login" className="font-semibold text-[#0F172A] hover:underline">Sign In</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
