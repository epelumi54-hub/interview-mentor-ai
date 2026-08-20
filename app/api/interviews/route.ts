import { NextRequest, NextResponse } from "next/server";
import { mutateDb, newId, readDb } from "@/lib/db";
import { getUserIdFromRequest, requireSameOrigin } from "@/lib/auth";
import { isNonEmptyString, isOneOf, sanitizePlainText } from "@/lib/validate";
import { isRateLimited, clientKeyFromHeaders } from "@/lib/rateLimit";
import { analyzeJobDescription, getNextInterviewerTurn } from "@/lib/openai";
import { questionsForDuration } from "@/lib/plan";
import { Difficulty, ExperienceLevel, Interview, InterviewType } from "@/lib/types";

const EXPERIENCE_LEVELS: ExperienceLevel[] = ["Beginner", "Intermediate", "Senior"];
const INTERVIEW_TYPES: InterviewType[] = ["Behavioral", "Technical", "Mixed"];
const DIFFICULTIES: Difficulty[] = ["Easy", "Medium", "Hard"];
const DURATIONS = [10, 20, 30];

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const db = readDb();
  const interviews = db.interviews
    .filter((i) => i.userId === userId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return NextResponse.json({ interviews });
}

export async function POST(req: NextRequest) {
  if (!requireSameOrigin(req)) return NextResponse.json({ error: "Invalid request." }, { status: 403 });
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  if (isRateLimited(clientKeyFromHeaders(req.headers, `newint:${userId}`), 8, 60_000)) {
    return NextResponse.json({ error: "Too many interviews started at once. Please wait a moment." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

  const jobTitle = isNonEmptyString(body.jobTitle, 150) ? sanitizePlainText(body.jobTitle) : "";
  const company = isNonEmptyString(body.company, 150) ? sanitizePlainText(body.company) : "";
  const jobDescription = isNonEmptyString(body.jobDescription, 8000) ? body.jobDescription.trim() : "";
  const experienceLevel = isOneOf(body.experienceLevel, EXPERIENCE_LEVELS) ? body.experienceLevel : null;
  const interviewType = isOneOf(body.interviewType, INTERVIEW_TYPES) ? body.interviewType : null;
  const difficulty = isOneOf(body.difficulty, DIFFICULTIES) ? body.difficulty : null;
  const durationMinutes = DURATIONS.includes(Number(body.durationMinutes)) ? Number(body.durationMinutes) : null;

  if (!jobTitle || !jobDescription || !experienceLevel || !interviewType || !difficulty || !durationMinutes) {
    return NextResponse.json(
      { error: "Job title, job description, experience level, interview type, difficulty, and duration are all required." },
      { status: 400 }
    );
  }

  try {
    const analysis = await analyzeJobDescription({ jobTitle, company, jobDescription, experienceLevel });
    const questionsPlanned = questionsForDuration(durationMinutes);

    const opening = await getNextInterviewerTurn({
      jobTitle,
      company,
      analysis,
      experienceLevel,
      interviewType,
      difficulty,
      questionsPlanned,
      mainQuestionsAsked: 0,
      history: [],
    });

    const interview: Interview = {
      id: newId("intv"),
      userId,
      jobTitle,
      company,
      jobDescription,
      experienceLevel,
      interviewType,
      difficulty,
      durationMinutes,
      questionsPlanned,
      mainQuestionsAsked: 1,
      status: "in_progress",
      analysis,
      messages: [{ role: "ai", content: opening.content, timestamp: new Date().toISOString() }],
      scores: null,
      report: null,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };

    await mutateDb((db) => {
      db.interviews.push(interview);
    });

    return NextResponse.json({ interview });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || "Could not start the interview." }, { status: 500 });
  }
}
