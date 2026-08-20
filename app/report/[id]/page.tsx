"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiGet } from "@/lib/apiClient";
import { PublicReport } from "@/lib/types";
import ScoreBar from "@/components/ScoreBar";
import Waveform from "@/components/Waveform";

const DIMENSIONS: { key: keyof PublicReport["scores"]; label: string }[] = [
  { key: "communication", label: "Communication" },
  { key: "technicalKnowledge", label: "Technical knowledge" },
  { key: "confidence", label: "Confidence" },
  { key: "problemSolving", label: "Problem solving" },
  { key: "clarity", label: "Clarity" },
  { key: "relevance", label: "Relevance" },
];

function scoreRing(value: number): string {
  if (value >= 80) return "text-signal";
  if (value >= 60) return "text-amber";
  return "text-red-500";
}

export default function ReportPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<PublicReport | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiGet<{ report: PublicReport; error?: string }>(`/api/reports/${params.id}`).then(({ ok, data }) => {
      if (!ok) {
        setError(data?.error || "This report isn't available yet.");
        return;
      }
      setData(data.report);
    });
  }, [params.id]);

  function handleCopyLink() {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 text-center">
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 text-center">
        <Waveform bars={5} className="mx-auto h-6" />
        <p className="mt-4 text-sm text-slate">Loading report...</p>
      </div>
    );
  }

  return (
    <div className="print-area mx-auto max-w-4xl px-6 py-12">
      <div className="no-print mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Waveform bars={4} className="h-4" />
          <span className="text-xs font-medium uppercase tracking-wide text-slate">Interview report</span>
        </div>
        <div className="flex gap-3">
          <button onClick={handleCopyLink} className="btn-secondary text-xs">
            {copied ? "Link copied!" : "Copy shareable link"}
          </button>
          <button onClick={() => window.print()} className="btn-secondary text-xs">
            Save as PDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">{data.jobTitle}</h1>
          {data.company && <p className="mt-1 text-sm text-slate">{data.company}</p>}
          <p className="mt-1 text-xs text-slate">
            {data.interviewType} · {data.difficulty} · {data.experienceLevel}
          </p>
        </div>
        <div className="text-center">
          <p className={`font-display text-5xl font-semibold ${scoreRing(data.scores.overall)}`}>
            {data.scores.overall}
          </p>
          <p className="mt-1 text-xs uppercase tracking-wide text-slate">Overall score</p>
        </div>
      </div>

      <div className="card mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate">Score breakdown</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {DIMENSIONS.map((d) => (
            <ScoreBar key={d.key} label={d.label} value={data.scores[d.key]} />
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <div className="card">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate">Strengths</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink">
            {data.report.strengths.map((s, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-signal">+</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate">Weaknesses</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink">
            {data.report.weaknesses.map((w, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-amber">−</span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="card">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate">Best answers</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink">
            {data.report.bestAnswers.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate">Needs improvement</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink">
            {data.report.improvementAreas.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate">Question-by-question</h2>
        <div className="mt-4 divide-y divide-line">
          {data.report.questionAnalysis.map((q, i) => (
            <div key={i} className="py-4 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-4">
                <p className="text-sm font-medium text-ink">{q.question}</p>
                <span className={`font-mono text-sm ${scoreRing(q.score)}`}>{q.score}</span>
              </div>
              {q.answerSummary && <p className="mt-1.5 text-xs text-slate">{q.answerSummary}</p>}
              {q.feedback && <p className="mt-1.5 text-xs text-ink">{q.feedback}</p>}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="card">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate">Recommendations</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink">
            {data.report.recommendations.map((r, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-signal">→</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate">Skills to practice</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {data.report.skillsToImprove.map((s) => (
              <span key={s} className="rounded-full bg-amber/15 px-2.5 py-1 text-xs text-amber">
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
