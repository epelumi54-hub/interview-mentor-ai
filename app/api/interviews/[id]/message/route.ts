import { NextRequest, NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/db";
import { getUserIdFromRequest, requireSameOrigin } from "@/lib/auth";
import { isNonEmptyString } from "@/lib/validate";
import { isRateLimited, clientKeyFromHeaders } from "@/lib/rateLimit";
import { getNextInterviewerTurn, generateInterviewReport } from "@/lib/openai";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  if (!requireSameOrigin(req)) return NextResponse.json({ error: "Invalid request." }, { status: 403 });
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  if (isRateLimited(clientKeyFromHeaders(req.headers, `msg:${userId}`), 30, 60_000)) {
    return NextResponse.json({ error: "You're sending messages too quickly. Please slow down." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const answer = isNonEmptyString(body?.answer, 6000) ? body.answer.trim() : "";
  if (!answer) return NextResponse.json({ error: "Please enter an answer before sending." }, { status: 400 });

  const db = readDb();
  const interview = db.interviews.find((i) => i.id === params.id);
  if (!interview) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  if (interview.userId !== userId) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  if (interview.status !== "in_progress") {
    return NextResponse.json({ error: "This interview has already ended." }, { status: 400 });
  }

  try {
    const historyWithAnswer = [
      ...interview.messages,
      { role: "user" as const, content: answer, timestamp: new Date().toISOString() },
    ];

    const turn = await getNextInterviewerTurn({
      jobTitle: interview.jobTitle,
      company: interview.company,
      analysis: interview.analysis,
      experienceLevel: interview.experienceLevel,
      interviewType: interview.interviewType,
      difficulty: interview.difficulty,
      questionsPlanned: interview.questionsPlanned,
      mainQuestionsAsked: interview.mainQuestionsAsked,
      history: historyWithAnswer,
    });

    const finalMessages = [
      ...historyWithAnswer,
      { role: "ai" as const, content: turn.content, timestamp: new Date().toISOString() },
    ];
    const nextMainCount = interview.mainQuestionsAsked + (turn.isNewTopic ? 1 : 0);

    if (turn.isComplete) {
      const { scores, report } = await generateInterviewReport({
        jobTitle: interview.jobTitle,
        analysis: interview.analysis,
        interviewType: interview.interviewType,
        difficulty: interview.difficulty,
        history: finalMessages,
      });

      const updated = await mutateDb((db2) => {
        const target = db2.interviews.find((i) => i.id === interview.id)!;
        target.messages = finalMessages;
        target.mainQuestionsAsked = nextMainCount;
        target.status = "completed";
        target.scores = scores;
        target.report = report;
        target.completedAt = new Date().toISOString();
        return target;
      });

      return NextResponse.json({ interview: updated, isComplete: true });
    }

    const updated = await mutateDb((db2) => {
      const target = db2.interviews.find((i) => i.id === interview.id)!;
      target.messages = finalMessages;
      target.mainQuestionsAsked = nextMainCount;
      return target;
    });

    return NextResponse.json({ interview: updated, isComplete: false });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || "Could not process your answer." }, { status: 500 });
  }
}
