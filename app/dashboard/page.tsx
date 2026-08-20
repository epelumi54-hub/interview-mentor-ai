"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { apiGet } from "@/lib/apiClient";
import { Interview } from "@/lib/types";
import ScoreBar from "@/components/ScoreBar";

const DIMENSIONS: { key: keyof NonNullable<Interview["scores"]>; label: string }[] = [
  { key: "communication", label: "Communication" },
  { key: "technicalKnowledge", label: "Technical knowledge" },
  { key: "confidence", label: "Confidence" },
  { key: "problemSolving", label: "Problem solving" },
  { key: "clarity", label: "Clarity" },
  { key: "relevance", label: "Relevance" },
];

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    apiGet<{ interviews: Interview[] }>("/api/interviews").then(({ ok, data }) => {
      if (ok) setInterviews(data.interviews);
      setLoading(false);
    });
  }, [user]);

  const completed = useMemo(() => interviews.filter((i) => i.status === "completed" && i.scores), [interviews]);

  const averages = useMemo(() => {
    if (completed.length === 0) return null;
    const sums: Record<string, number> = {};
    DIMENSIONS.forEach((d) => (sums[d.key] = 0));
    completed.forEach((i) => DIMENSIONS.forEach((d) => (sums[d.key] += i.scores![d.key])));
    const result: Record<string, number> = {};
    DIMENSIONS.forEach((d) => (result[d.key] = Math.round(sums[d.key] / completed.length)));
    return result;
  }, [completed]);

  const overallAverage = useMemo(() => {
    if (completed.length === 0) return null;
    return Math.round(completed.reduce((s, i) => s + (i.scores?.overall ?? 0), 0) / completed.length);
  }, [completed]);

  if (authLoading || !user) return null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Welcome back, {user.name.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-slate">{user.email}</p>
        </div>
        <Link href="/dashboard/new-interview" className="btn-primary">
          Start a new interview
        </Link>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div className="card">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate">At a glance</h2>
          <div className="mt-4 grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="font-display text-3xl font-semibold text-ink">{interviews.length}</p>
              <p className="mt-1 text-xs text-slate">Interviews</p>
            </div>
            <div>
              <p className="font-display text-3xl font-semibold text-ink">{completed.length}</p>
              <p className="mt-1 text-xs text-slate">Completed</p>
            </div>
            <div>
              <p className="font-display text-3xl font-semibold text-ink">
                {overallAverage !== null ? overallAverage : "—"}
              </p>
              <p className="mt-1 text-xs text-slate">Avg. score</p>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate">Performance trends</h2>
          {averages ? (
            <div className="mt-4 space-y-3">
              {DIMENSIONS.map((d) => (
                <ScoreBar key={d.key} label={d.label} value={averages[d.key]} />
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate">Complete an interview to see your trends here.</p>
          )}
        </div>
      </div>

      <div className="mt-10">
        <h2 className="font-display text-lg font-semibold">Interview history</h2>
        {loading ? (
          <p className="mt-4 text-sm text-slate">Loading…</p>
        ) : interviews.length === 0 ? (
          <div className="card mt-4">
            <p className="text-sm text-slate">
              No interviews yet. Start one to get your first personalized session.
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-line overflow-hidden rounded-lg border border-line bg-white/60">
            {interviews.map((i) => (
              <Link
                key={i.id}
                href={i.status === "completed" ? `/report/${i.id}` : `/interview/${i.id}`}
                className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-line/20"
              >
                <div>
                  <p className="font-medium text-ink">
                    {i.jobTitle}
                    {i.company ? ` · ${i.company}` : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-slate">
                    {i.interviewType} · {i.difficulty} · {new Date(i.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {i.status === "completed" ? (
                    <span className="font-mono text-sm text-signal">{i.scores?.overall ?? "—"}</span>
                  ) : (
                    <span className="rounded-full bg-amber/20 px-2.5 py-1 text-xs font-medium text-amber">
                      In progress
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
