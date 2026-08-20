"use client";

import { useState } from "react";
import { apiPost } from "@/lib/apiClient";

const CATEGORIES = ["Bug", "Suggestion", "Interview quality", "User experience"] as const;

export default function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Suggestion");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit() {
    if (!message.trim()) {
      setError("Please enter a message.");
      return;
    }
    setStatus("sending");
    setError("");
    const { ok, data } = await apiPost("/api/feedback", { category, message: message.trim() });
    if (ok) {
      setStatus("sent");
      setMessage("");
    } else {
      setStatus("error");
      setError(data?.error || "Could not send feedback.");
    }
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-secondary text-xs">
        Send Feedback
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="card w-full max-w-md bg-paper">
            <div className="mb-4 flex items-start justify-between">
              <h3 className="text-lg font-semibold">Send feedback</h3>
              <button
                onClick={() => {
                  setOpen(false);
                  setStatus("idle");
                }}
                aria-label="Close"
                className="text-slate hover:text-ink"
              >
                ✕
              </button>
            </div>

            {status === "sent" ? (
              <div>
                <p className="text-sm text-slate">Thanks — your feedback was sent.</p>
                <button
                  className="btn-primary mt-4"
                  onClick={() => {
                    setOpen(false);
                    setStatus("idle");
                  }}
                >
                  Close
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="label">Category</label>
                  <select
                    className="input-field"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">What's on your mind?</label>
                  <textarea
                    className="input-field min-h-[100px]"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us what worked, what didn't, or what broke..."
                  />
                </div>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <button className="btn-primary w-full" onClick={submit} disabled={status === "sending"}>
                  {status === "sending" ? "Sending..." : "Send feedback"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
