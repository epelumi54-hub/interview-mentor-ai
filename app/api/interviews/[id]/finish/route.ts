import { NextRequest, NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/db";
import { getUserIdFromRequest, requireSameOrigin } from "@/lib/auth";
import { generateInterviewReport } from "@/lib/openai";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  if (!requireSameOrigin(req)) return NextResponse.json({ error: "Invalid request." }, { status: 403 });
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const db = readDb();
  const interview = db.interviews.find((i) => i.id === params.id);
  if (!interview) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  if (interview.userId !== userId) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  if (interview.status !== "in_progress") {
    return NextResponse.json({ interview });
  }
  if (!interview.messages.some((m) => m.role === "user")) {
    return NextResponse.json({ error: "Answer at least one question before ending the interview." }, { status: 400 });
  }

  try {
    const { scores, report } = await generateInterviewReport({
      jobTitle: interview.jobTitle,
      analysis: interview.analysis,
      interviewType: interview.interviewType,
      difficulty: interview.difficulty,
      history: interview.messages,
    });

    const updated = await mutateDb((db2) => {
      const target = db2.interviews.find((i) => i.id === interview.id)!;
      target.status = "completed";
      target.scores = scores;
      target.report = report;
      target.completedAt = new Date().toISOString();
      return target;
    });

    return NextResponse.json({ interview: updated });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || "Could not finish the interview." }, { status: 500 });
  }
}
