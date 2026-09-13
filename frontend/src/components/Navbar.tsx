"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, LayoutDashboard, LogOut } from "lucide-react";

export function Navbar() {
    const router = useRouter();
    const [isLoggedIn, setIsLoggedIn] = useState(false);

    useEffect(() => {
        setIsLoggedIn(Boolean(localStorage.getItem("mockmate_token")));
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("mockmate_token");
        localStorage.removeItem("mockmate_user");
        setIsLoggedIn(false);
        router.push("/login");
    };

    return (
        <header className="sticky top-0 z-50 border-b border-slate-700 bg-[#0F172A]">
            <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
                <Link href={isLoggedIn ? "/dashboard" : "/"} className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1E3A5F] shadow-lg">
                        <Bot className="h-6 w-6 text-white" />
                    </div>
                    <div>
                        <p className="text-lg font-extrabold tracking-tight text-white">
                            Mock<span className="text-slate-300">Mate</span>
                        </p>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                            AI Interviewer
                        </p>
                    </div>
                </Link>

                <div className="flex items-center gap-3">
                    {isLoggedIn ? (
                        <>
                            <Link
                                href="/dashboard"
                                className="hidden items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white sm:flex"
                            >
                                <LayoutDashboard className="h-4 w-4" />
                                Dashboard
                            </Link>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                            >
                                <LogOut className="h-4 w-4" />
                                Sign Out
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                href="/login"
                                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                            >
                                Sign In
                            </Link>
                            <Link
                                href="/signup"
                                className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-200"
                            >
                                Get Started
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
