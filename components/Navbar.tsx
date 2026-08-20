"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { apiPost } from "@/lib/apiClient";
import Waveform from "./Waveform";
import FeedbackButton from "./FeedbackButton";

export default function Navbar() {
  const { user, loading, setUser } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await apiPost("/api/auth/logout");
    setUser(null);
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2.5">
          <Waveform bars={4} className="h-4" />
          <span className="font-display text-lg font-semibold tracking-tight">Interview Mentor AI</span>
        </Link>

        <nav className="flex items-center gap-4">
          {!loading && user && (
            <>
              <FeedbackButton />
              <Link href="/dashboard" className="text-sm font-medium text-slate hover:text-ink">
                Dashboard
              </Link>
              <button onClick={handleLogout} className="text-sm font-medium text-slate hover:text-ink">
                Log out
              </button>
            </>
          )}
          {!loading && !user && (
            <>
              <Link href="/login" className="text-sm font-medium text-slate hover:text-ink">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary text-sm">
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
