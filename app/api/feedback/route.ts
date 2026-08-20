import { NextRequest, NextResponse } from "next/server";
import { mutateDb, newId, readDb } from "@/lib/db";
import { getUserIdFromRequest, requireSameOrigin } from "@/lib/auth";
import { isNonEmptyString, isOneOf, sanitizePlainText } from "@/lib/validate";
import { isRateLimited, clientKeyFromHeaders } from "@/lib/rateLimit";
import { Feedback } from "@/lib/types";

const CATEGORIES: Feedback["category"][] = ["Bug", "Suggestion", "Interview quality", "User experience"];

export async function POST(req: NextRequest) {
  if (!requireSameOrigin(req)) return NextResponse.json({ error: "Invalid request." }, { status: 403 });
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  if (isRateLimited(clientKeyFromHeaders(req.headers, `fb:${userId}`), 10, 60_000)) {
    return NextResponse.json({ error: "Too many submissions. Please wait a moment." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const category = isOneOf(body?.category, CATEGORIES) ? body.category : null;
  const message = isNonEmptyString(body?.message, 3000) ? sanitizePlainText(body.message) : "";

  if (!category || !message) {
    return NextResponse.json({ error: "Please choose a category and enter a message." }, { status: 400 });
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  const feedback: Feedback = {
    id: newId("fb"),
    userId,
    userEmail: user.email,
    category,
    message,
    createdAt: new Date().toISOString(),
  };

  await mutateDb((db2) => {
    db2.feedback.push(feedback);
  });

  return NextResponse.json({ ok: true });
}
