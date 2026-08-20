export type ExperienceLevel = "Beginner" | "Intermediate" | "Senior";
export type InterviewType = "Behavioral" | "Technical" | "Mixed";
export type Difficulty = "Easy" | "Medium" | "Hard";
export type InterviewStatus = "in_progress" | "completed";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

export interface JDAnalysis {
  skills: string[];
  tools: string[];
  qualifications: string[];
  responsibilities: string[];
  industry: string;
  seniority: string;
}

export interface ChatMessage {
  role: "ai" | "user";
  content: string;
  timestamp: string;
}

export interface QuestionAnalysis {
  question: string;
  answerSummary: string;
  score: number;
  feedback: string;
}

export interface ScoreBreakdown {
  communication: number;
  technicalKnowledge: number;
  confidence: number;
  problemSolving: number;
  clarity: number;
  relevance: number;
  overall: number;
}

export interface InterviewReport {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  bestAnswers: string[];
  improvementAreas: string[];
  questionAnalysis: QuestionAnalysis[];
  recommendations: string[];
  skillsToImprove: string[];
}

export interface Interview {
  id: string;
  userId: string;
  jobTitle: string;
  company: string;
  jobDescription: string;
  experienceLevel: ExperienceLevel;
  interviewType: InterviewType;
  difficulty: Difficulty;
  durationMinutes: number;
  questionsPlanned: number;
  mainQuestionsAsked: number;
  status: InterviewStatus;
  analysis: JDAnalysis;
  messages: ChatMessage[];
  scores: ScoreBreakdown | null;
  report: InterviewReport | null;
  createdAt: string;
  completedAt: string | null;
}

export interface Feedback {
  id: string;
  userId: string;
  userEmail: string;
  category: "Bug" | "Suggestion" | "Interview quality" | "User experience";
  message: string;
  createdAt: string;
}

export interface PublicReport {
  id: string;
  jobTitle: string;
  company: string;
  experienceLevel: ExperienceLevel;
  interviewType: InterviewType;
  difficulty: Difficulty;
  analysis: JDAnalysis;
  scores: ScoreBreakdown;
  report: InterviewReport;
  completedAt: string | null;
}

export interface DBShape {
  users: User[];
  interviews: Interview[];
  feedback: Feedback[];
}
