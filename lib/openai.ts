import { ChatMessage, Difficulty, ExperienceLevel, InterviewType, JDAnalysis, InterviewReport, ScoreBreakdown } from "./types";
import { clampScore } from "./validate";

// Supports any OpenAI-compatible chat completions endpoint. Groq is the
// default because it has a genuinely free tier (no credit card, generous
// daily request limit) -- set AI_PROVIDER=openai in .env if you'd rather
// use your own OpenAI key instead.
type Provider = "groq" | "openai";

const PROVIDER_CONFIG: Record<
  Provider,
  { baseUrl: string; apiKeyEnv: string; modelEnv: string; defaultModel: string }
> = {
  groq: {
    baseUrl: "https://api.groq.com/openai/v1/chat/completions",
    apiKeyEnv: "GROQ_API_KEY",
    modelEnv: "GROQ_MODEL",
    defaultModel: "openai/gpt-oss-20b",
  },
  openai: {
    baseUrl: "https://api.openai.com/v1/chat/completions",
    apiKeyEnv: "OPENAI_API_KEY",
    modelEnv: "OPENAI_MODEL",
    defaultModel: "gpt-4o-mini",
  },
};

function getProvider(): Provider {
  return (process.env.AI_PROVIDER || "groq").toLowerCase() === "openai" ? "openai" : "groq";
}

function getModel(): string {
  const cfg = PROVIDER_CONFIG[getProvider()];
  return process.env[cfg.modelEnv] || cfg.defaultModel;
}

function getApiKey(): string {
  const provider = getProvider();
  const cfg = PROVIDER_CONFIG[provider];
  const key = process.env[cfg.apiKeyEnv];
  if (!key) {
    throw new Error(
      `${cfg.apiKeyEnv} is not set (current AI_PROVIDER=${provider}). Add it to your .env file ` +
        `(see .env.example) and restart the server, or set AI_PROVIDER to the provider whose key you have.`
    );
  }
  return key;
}

type OAMessage = { role: "system" | "user" | "assistant"; content: string };

async function callOpenAI(messages: OAMessage[], jsonMode: boolean, temperature = 0.7): Promise<string> {
  const cfg = PROVIDER_CONFIG[getProvider()];
  const res = await fetch(cfg.baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getApiKey()}`,
    },
    body: JSON.stringify({
      model: getModel(),
      messages,
      temperature,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`AI request failed (${res.status}): ${errBody.slice(0, 300)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new Error("AI response did not include message content.");
  }
  return content;
}

function parseJsonLoose<T>(raw: string): T {
  const cleaned = raw.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "");
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]) as T;
    }
    throw new Error("Could not parse AI response as JSON.");
  }
}

function asStringArray(value: unknown, fallback: string[] = []): string[] {
  if (!Array.isArray(value)) return fallback;
  return value.filter((v) => typeof v === "string").slice(0, 12);
}

// --- Job description analysis ---

export async function analyzeJobDescription(input: {
  jobTitle: string;
  company: string;
  jobDescription: string;
  experienceLevel: ExperienceLevel;
}): Promise<JDAnalysis> {
  const system =
    "You are an expert technical recruiter. Extract structured information from a job description. " +
    'Respond ONLY with a JSON object of this exact shape: {"skills": string[], "tools": string[], ' +
    '"qualifications": string[], "responsibilities": string[], "industry": string, "seniority": string}. ' +
    "Keep each array to at most 8 concise items.";

  const user = `Job title: ${input.jobTitle}\nCompany: ${input.company || "Not specified"}\nStated experience level: ${input.experienceLevel}\n\nJob description:\n${input.jobDescription}`;

  const raw = await callOpenAI(
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    true,
    0.3
  );

  const parsed = parseJsonLoose<Partial<JDAnalysis>>(raw);
  return {
    skills: asStringArray(parsed.skills),
    tools: asStringArray(parsed.tools),
    qualifications: asStringArray(parsed.qualifications),
    responsibilities: asStringArray(parsed.responsibilities),
    industry: typeof parsed.industry === "string" ? parsed.industry : "General",
    seniority: typeof parsed.seniority === "string" ? parsed.seniority : input.experienceLevel,
  };
}

// --- Interview turns ---

export interface InterviewerTurn {
  content: string;
  isNewTopic: boolean;
  isComplete: boolean;
}

export async function getNextInterviewerTurn(params: {
  jobTitle: string;
  company: string;
  analysis: JDAnalysis;
  experienceLevel: ExperienceLevel;
  interviewType: InterviewType;
  difficulty: Difficulty;
  questionsPlanned: number;
  mainQuestionsAsked: number;
  history: ChatMessage[];
}): Promise<InterviewerTurn> {
  const {
    jobTitle,
    company,
    analysis,
    experienceLevel,
    interviewType,
    difficulty,
    questionsPlanned,
    mainQuestionsAsked,
    history,
  } = params;

  const isOpening = history.length === 0;
  const remaining = Math.max(0, questionsPlanned - mainQuestionsAsked);

  const system = `You are an experienced, warm but rigorous human interviewer conducting a ${difficulty.toLowerCase()}-difficulty ${interviewType.toLowerCase()} interview for a ${experienceLevel} candidate applying to "${jobTitle}"${company ? ` at ${company}` : ""}.

Role context extracted from the job description:
- Skills: ${analysis.skills.join(", ") || "n/a"}
- Tools: ${analysis.tools.join(", ") || "n/a"}
- Responsibilities: ${analysis.responsibilities.join(", ") || "n/a"}
- Industry: ${analysis.industry}

Rules:
- Ask exactly one question at a time. Never bundle multiple questions.
- The interview should have about ${questionsPlanned} main questions total. ${mainQuestionsAsked} have been asked so far (${remaining} remain, including the one you're about to ask if any).
- Ask a short, natural follow-up when the candidate's last answer was vague, surprising, or worth digging into -- but don't follow up on every single answer.
- Mix categories appropriate to "${interviewType}": behavioral, technical, situational, and problem-solving as fitting.
- Keep your tone conversational and encouraging, like a real interviewer, not a form.
- Never repeat a question already asked.
- If ${mainQuestionsAsked} main questions have already been asked and remaining is 0 (and no urgent follow-up is needed), wrap up warmly: thank the candidate and let them know the interview is complete. Do not ask a new question in that case.
${isOpening ? '- This is the very first message of the interview: open with a brief, warm welcome and an approachable opening question (e.g. a "tell me about yourself" style question tailored to this role).' : ""}

Respond ONLY with a JSON object of this exact shape:
{"message": string, "isNewTopic": boolean, "isComplete": boolean}

"isNewTopic" is true only when "message" introduces a fresh main question (not a follow-up on the previous topic). "isComplete" is true only when the interview is now over and "message" is your closing statement with no new question.`;

  const oaMessages: OAMessage[] = [
    { role: "system", content: system },
    ...history.map((m) => ({ role: (m.role === "ai" ? "assistant" : "user") as "assistant" | "user", content: m.content })),
  ];

  if (isOpening) {
    oaMessages.push({ role: "user", content: "Please begin the interview." });
  }

  const raw = await callOpenAI(oaMessages, true, 0.8);
  const parsed = parseJsonLoose<Partial<InterviewerTurn>>(raw);

  return {
    content: typeof parsed.content === "string" && parsed.content.trim()
      ? parsed.content
      : typeof (parsed as any).message === "string"
      ? (parsed as any).message
      : "Could you tell me more about that?",
    isNewTopic: Boolean((parsed as any).isNewTopic ?? true),
    isComplete: Boolean(parsed.isComplete ?? false),
  };
}

// --- Scoring and report generation ---

export async function generateInterviewReport(params: {
  jobTitle: string;
  analysis: JDAnalysis;
  interviewType: InterviewType;
  difficulty: Difficulty;
  history: ChatMessage[];
}): Promise<{ scores: ScoreBreakdown; report: InterviewReport }> {
  const { jobTitle, analysis, interviewType, difficulty, history } = params;

  const transcript = history
    .map((m) => `${m.role === "ai" ? "Interviewer" : "Candidate"}: ${m.content}`)
    .join("\n\n");

  const system = `You are a senior hiring manager reviewing a completed mock interview transcript for a "${jobTitle}" role (${interviewType}, ${difficulty} difficulty). Relevant skills: ${analysis.skills.join(", ") || "n/a"}.

Score the candidate honestly and constructively, 0-100 for each dimension. Then write a feedback report.

Respond ONLY with a JSON object of this exact shape:
{
  "scores": {"communication": number, "technicalKnowledge": number, "confidence": number, "problemSolving": number, "clarity": number, "relevance": number, "overall": number},
  "report": {
    "strengths": string[],
    "weaknesses": string[],
    "bestAnswers": string[],
    "improvementAreas": string[],
    "questionAnalysis": [{"question": string, "answerSummary": string, "score": number, "feedback": string}],
    "recommendations": string[],
    "skillsToImprove": string[]
  }
}
Keep each array to at most 6 items. "questionAnalysis" should cover each main question asked.`;

  const raw = await callOpenAI(
    [
      { role: "system", content: system },
      { role: "user", content: `Transcript:\n\n${transcript}` },
    ],
    true,
    0.4
  );

  const parsed = parseJsonLoose<any>(raw);
  const s = parsed.scores || {};
  const scores: ScoreBreakdown = {
    communication: clampScore(Number(s.communication)),
    technicalKnowledge: clampScore(Number(s.technicalKnowledge)),
    confidence: clampScore(Number(s.confidence)),
    problemSolving: clampScore(Number(s.problemSolving)),
    clarity: clampScore(Number(s.clarity)),
    relevance: clampScore(Number(s.relevance)),
    overall: clampScore(Number(s.overall)),
  };

  const r = parsed.report || {};
  const questionAnalysis = Array.isArray(r.questionAnalysis)
    ? r.questionAnalysis.slice(0, 15).map((q: any) => ({
        question: typeof q.question === "string" ? q.question : "",
        answerSummary: typeof q.answerSummary === "string" ? q.answerSummary : "",
        score: clampScore(Number(q.score)),
        feedback: typeof q.feedback === "string" ? q.feedback : "",
      }))
    : [];

  const report: InterviewReport = {
    overallScore: scores.overall,
    strengths: asStringArray(r.strengths),
    weaknesses: asStringArray(r.weaknesses),
    bestAnswers: asStringArray(r.bestAnswers),
    improvementAreas: asStringArray(r.improvementAreas),
    questionAnalysis,
    recommendations: asStringArray(r.recommendations),
    skillsToImprove: asStringArray(r.skillsToImprove),
  };

  return { scores, report };
}