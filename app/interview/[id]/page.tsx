"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { apiGet, apiPost } from "@/lib/apiClient";
import { Interview } from "@/lib/types";
import ChatBubble from "@/components/ChatBubble";
import Timer from "@/components/Timer";
import Waveform from "@/components/Waveform";

const TIPS = [
  "Structure answers with a brief setup, then the action you took, then the result.",
  "It's fine to pause for a moment before answering a tough question.",
  "Specific examples beat general claims — use real numbers when you can.",
  "If you don't know something, say so and explain how you'd find out.",
];

export default function InterviewChatPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const interviewId = params.id;

  const [interview, setInterview] = useState<Interview | null>(null);
  const [loadError, setLoadError] = useState("");
  const [answer, setAnswer] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [notes, setNotes] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user || !interviewId) return;
    apiGet<{ interview: Interview; error?: string }>(`/api/interviews/${interviewId}`).then(({ ok, data }) => {
      if (!ok) {
        setLoadError(data?.error || "Could not load this interview.");
        return;
      }
      if (data.interview.status === "completed") {
        router.push(`/report/${interviewId}`);
        return;
      }
      setInterview(data.interview);
    });
  }, [user, interviewId, router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [interview?.messages.length, sending]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!answer.trim() || !interview || sending) return;
    setSendError("");
    setSending(true);
    const { ok, data } = await apiPost<{ interview: Interview; isComplete: boolean; error?: string }>(
      `/api/interviews/${interview.id}/message`,
      { answer: answer.trim() }
    );
    setSending(false);
    if (!ok) {
      setSendError(data?.error || "Could not send your answer.");
      return;
    }
    setAnswer("");
    setInterview(data.interview);
    if (data.isComplete) {
      router.push(`/report/${interview.id}`);
    }
  }

  async function handleEndEarly() {
    if (!interview || sending) return;
    if (!confirm("End the interview now and generate your report?")) return;
    setSending(true);
    const { ok, data } = await apiPost<{ interview: Interview; error?: string }>(
      `/api/interviews/${interview.id}/finish`
    );
    setSending(false);
    if (!ok) {
      setSendError(data?.error || "Could not end the interview.");
      return;
    }
    router.push(`/report/${interview.id}`);
  }

  if (authLoading || !user) return null;

  if (loadError) {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 text-center">
        <p className="text-sm text-red-600">{loadError}</p>
      </div>
    );
  }

  if (!interview) {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 text-center">
        <Waveform bars={5} className="mx-auto h-6" />
        <p className="mt-4 text-sm text-slate">Loading your interview...</p>
      </div>
    );
  }

  const progress = Math.min(1, interview.mainQuestionsAsked / interview.questionsPlanned);

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-6 py-8 lg:grid-cols-[240px_1fr_260px]">
      {/* Left sidebar: interview info */}
      <aside className="space-y-6 lg:order-1 order-2">
        <div className="card">
          <h2 className="text-sm font-semibold text-ink">{interview.jobTitle}</h2>
          {interview.company && <p className="text-xs text-slate">{interview.company}</p>}
          <dl className="mt-4 space-y-2 text-xs text-slate">
            <div className="flex justify-between">
              <dt>Type</dt>
              <dd className="text-ink">{interview.interviewType}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Difficulty</dt>
              <dd className="text-ink">{interview.difficulty}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Duration</dt>
              <dd className="text-ink">{interview.durationMinutes} min</dd>
            </div>
          </dl>
        </div>
        <div className="card">
          <h2 className="text-sm font-semibold text-ink">Skills being evaluated</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {interview.analysis.skills.slice(0, 8).map((s) => (
              <span key={s} className="rounded-full bg-signal/10 px-2.5 py-1 text-xs text-signal">
                {s}
              </span>
            ))}
          </div>
        </div>
      </aside>

      {/* Main conversation panel */}
      <div className="flex flex-col lg:order-2 order-1">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate">
              Question {Math.min(interview.mainQuestionsAsked, interview.questionsPlanned)} of{" "}
              {interview.questionsPlanned}
            </p>
            <div className="mt-1.5 h-1.5 w-40 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-signal transition-all"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Timer totalSeconds={interview.durationMinutes * 60} running={interview.status === "in_progress"} />
            <button onClick={handleEndEarly} className="btn-secondary text-xs" disabled={sending}>
              End interview
            </button>
          </div>
        </div>

        <div
          className="flex-1 space-y-4 overflow-y-auto rounded-lg border border-line bg-paper/60 p-4"
          style={{ minHeight: "50vh" }}
        >
          {interview.messages.map((m, idx) => (
            <ChatBubble key={idx} message={m} />
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-tl-sm border border-line bg-white px-4 py-3">
                <Waveform bars={3} className="h-3" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} className="mt-4 flex gap-3">
          <textarea
            className="input-field min-h-[60px] flex-1"
            placeholder="Type your answer..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend(e as unknown as React.FormEvent);
              }
            }}
            disabled={sending}
          />
          <button type="submit" className="btn-primary self-end" disabled={sending || !answer.trim()}>
            Send
          </button>
        </form>
        {sendError && <p className="mt-2 text-sm text-red-600">{sendError}</p>}
      </div>

      {/* Right sidebar: notes + tips */}
      <aside className="space-y-6 lg:order-3 order-3">
        <div className="card">
          <h2 className="text-sm font-semibold text-ink">Notes</h2>
          <textarea
            className="input-field mt-3 min-h-[120px]"
            placeholder="Jot anything down for yourself..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <p className="mt-2 text-[11px] text-slate">Private to this session — not saved after you leave.</p>
        </div>
        <div className="card">
          <h2 className="text-sm font-semibold text-ink">Tips</h2>
          <ul className="mt-3 space-y-2 text-xs text-slate">
            {TIPS.map((t) => (
              <li key={t} className="flex gap-2">
                <span className="text-signal">•</span>
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
