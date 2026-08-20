import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const db = readDb();
  const interview = db.interviews.find((i) => i.id === params.id);

  if (!interview || interview.status !== "completed" || !interview.report || !interview.scores) {
    return NextResponse.json({ error: "This report isn't available." }, { status: 404 });
  }

  // Intentionally omit the raw message transcript and userId from the
  // public payload -- the report's structured summary is what's meant to
  // be shareable, not the verbatim conversation or account details.
  return NextResponse.json({
    report: {
      id: interview.id,
      jobTitle: interview.jobTitle,
      company: interview.company,
      experienceLevel: interview.experienceLevel,
      interviewType: interview.interviewType,
      difficulty: interview.difficulty,
      analysis: interview.analysis,
      scores: interview.scores,
      report: interview.report,
      completedAt: interview.completedAt,
    },
  });
}
