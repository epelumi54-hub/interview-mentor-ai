"use client";

import { useEffect, useState } from "react";
import { apiGet, apiPost } from "@/lib/apiClient";

interface AdminData {
  stats: {
    totalUsers: number;
    totalInterviews: number;
    completedInterviews: number;
    averageScore: number | null;
  };
  users: { id: string; name: string; email: string; createdAt: string }[];
  interviews: {
    id: string;
    userId: string;
    jobTitle: string;
    company: string;
    status: string;
    interviewType: string;
    difficulty: string;
    overallScore: number | null;
    createdAt: string;
  }[];
  feedback: { id: string; userEmail: string; category: string; message: string; createdAt: string }[];
}

export default function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [data, setData] = useState<AdminData | null>(null);

  async function loadData() {
    const { ok, data } = await apiGet<AdminData>("/api/admin/data");
    if (ok) {
      setAuthed(true);
      setData(data);
    } else {
      setAuthed(false);
    }
    setChecking(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoginLoading(true);
    const { ok, data } = await apiPost("/api/admin/login", { password });
    setLoginLoading(false);
    if (!ok) {
      setError(data?.error || "Incorrect password.");
      return;
    }
    setPassword("");
    await loadData();
  }

  if (checking) return null;

  if (!authed) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-sm items-center px-6 py-16">
        <form onSubmit={handleLogin} className="w-full">
          <h1 className="font-display text-xl font-semibold">Admin access</h1>
          <p className="mt-2 text-sm text-slate">Enter the admin password to continue.</p>
          <input
            type="password"
            className="input-field mt-4"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin password"
            autoFocus
          />
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn-primary mt-4 w-full" disabled={loginLoading}>
            {loginLoading ? "Checking..." : "Enter"}
          </button>
        </form>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="font-display text-2xl font-semibold">Admin dashboard</h1>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Users", value: data.stats.totalUsers },
          { label: "Interviews", value: data.stats.totalInterviews },
          { label: "Completed", value: data.stats.completedInterviews },
          { label: "Avg. score", value: data.stats.averageScore ?? "—" },
        ].map((s) => (
          <div key={s.label} className="card text-center">
            <p className="font-display text-2xl font-semibold text-ink">{s.value}</p>
            <p className="mt-1 text-xs text-slate">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold">Users</h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-line/30 text-xs uppercase text-slate">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-2">{u.name}</td>
                  <td className="px-4 py-2">{u.email}</td>
                  <td className="px-4 py-2 text-slate">{new Date(u.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold">Interviews</h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-line/30 text-xs uppercase text-slate">
              <tr>
                <th className="px-4 py-2">Job title</th>
                <th className="px-4 py-2">Type</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Score</th>
                <th className="px-4 py-2">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.interviews.map((i) => (
                <tr key={i.id}>
                  <td className="px-4 py-2">
                    {i.jobTitle}
                    {i.company ? ` · ${i.company}` : ""}
                  </td>
                  <td className="px-4 py-2">
                    {i.interviewType} / {i.difficulty}
                  </td>
                  <td className="px-4 py-2 capitalize">{i.status.replace("_", " ")}</td>
                  <td className="px-4 py-2">{i.overallScore ?? "—"}</td>
                  <td className="px-4 py-2 text-slate">{new Date(i.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold">Feedback</h2>
        <div className="mt-3 space-y-3">
          {data.feedback.length === 0 && <p className="text-sm text-slate">No feedback submitted yet.</p>}
          {data.feedback.map((f) => (
            <div key={f.id} className="card">
              <div className="flex items-center justify-between text-xs text-slate">
                <span className="rounded-full bg-signal/10 px-2 py-0.5 text-signal">{f.category}</span>
                <span>
                  {f.userEmail} · {new Date(f.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="mt-2 text-sm text-ink">{f.message}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
