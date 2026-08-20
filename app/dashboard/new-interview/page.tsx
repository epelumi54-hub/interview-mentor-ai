"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { apiPost } from "@/lib/apiClient";

const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Senior"] as const;
const INTERVIEW_TYPES = ["Behavioral", "Technical", "Mixed"] as const;
const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
const DURATIONS = [10, 20, 30] as const;

export default function NewInterviewPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<(typeof EXPERIENCE_LEVELS)[number]>("Intermediate");
  const [interviewType, setInterviewType] = useState<(typeof INTERVIEW_TYPES)[number]>("Mixed");
  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number]>("Medium");
  const [durationMinutes, setDurationMinutes] = useState<(typeof DURATIONS)[number]>(20);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [authLoading, user, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { ok, data } = await apiPost("/api/interviews", {
      jobTitle,
      company,
      jobDescription,
      experienceLevel,
      interviewType,
      difficulty,
      durationMinutes,
    });
    if (!ok) {
      setLoading(false);
      setError(data?.error || "Could not start the interview.");
      return;
    }
    router.push(`/interview/${data.interview.id}`);
  }

  if (authLoading || !user) return null;

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="font-display text-2xl font-semibold">Start a new interview</h1>
      <p className="mt-2 text-sm text-slate">
        Paste the job description and we'll build a personalized session around it.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Job title</label>
            <input className="input-field" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} required />
          </div>
          <div>
            <label className="label">Company (optional)</label>
            <input className="input-field" value={company} onChange={(e) => setCompany(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="label">Job description</label>
          <textarea
            className="input-field min-h-[180px]"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description here..."
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Experience level</label>
            <select
              className="input-field"
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as any)}
            >
              {EXPERIENCE_LEVELS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Interview type</label>
            <select
              className="input-field"
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value as any)}
            >
              {INTERVIEW_TYPES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Difficulty</label>
            <select className="input-field" value={difficulty} onChange={(e) => setDifficulty(e.target.value as any)}>
              {DIFFICULTIES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Duration</label>
          <div className="flex gap-3">
            {DURATIONS.map((d) => (
              <button
                type="button"
                key={d}
                onClick={() => setDurationMinutes(d)}
                className={`rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                  durationMinutes === d
                    ? "border-signal bg-signal/10 text-signal"
                    : "border-line text-slate hover:border-signal"
                }`}
              >
                {d} minutes
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? "Analyzing the job description..." : "Generate my interview"}
        </button>
      </form>
    </div>
  );
}
