import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  const db = readDb();

  const users = db.users.map((u) => ({ id: u.id, name: u.name, email: u.email, createdAt: u.createdAt }));

  const interviews = db.interviews.map((i) => ({
    id: i.id,
    userId: i.userId,
    jobTitle: i.jobTitle,
    company: i.company,
    status: i.status,
    interviewType: i.interviewType,
    difficulty: i.difficulty,
    overallScore: i.scores?.overall ?? null,
    createdAt: i.createdAt,
    completedAt: i.completedAt,
  }));

  const completed = db.interviews.filter((i) => i.status === "completed" && i.scores);
  const averageScore =
    completed.length > 0
      ? Math.round(completed.reduce((sum, i) => sum + (i.scores?.overall ?? 0), 0) / completed.length)
      : null;

  return NextResponse.json({
    stats: {
      totalUsers: users.length,
      totalInterviews: interviews.length,
      completedInterviews: completed.length,
      averageScore,
    },
    users,
    interviews,
    feedback: db.feedback.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
  });
}
