import { NextRequest, NextResponse } from "next/server";
import { mutateDb, newId } from "@/lib/db";
import { hashPassword, createSessionToken, sessionCookieOptions, SESSION_COOKIE, requireSameOrigin } from "@/lib/auth";
import { isEmail, isNonEmptyString, sanitizePlainText } from "@/lib/validate";
import { isRateLimited, clientKeyFromHeaders } from "@/lib/rateLimit";
import { PublicUser } from "@/lib/types";

export async function POST(req: NextRequest) {
  if (!requireSameOrigin(req)) return NextResponse.json({ error: "Invalid request." }, { status: 403 });
  if (isRateLimited(clientKeyFromHeaders(req.headers, "signup"), 10, 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a moment and try again." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

  const name = isNonEmptyString(body.name, 100) ? sanitizePlainText(body.name) : "";
  const email = isEmail(body.email) ? body.email.toLowerCase().trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!name || !email || password.length < 8) {
    return NextResponse.json(
      { error: "Please provide a name, a valid email, and a password of at least 8 characters." },
      { status: 400 }
    );
  }

  try {
    const result = await mutateDb((db) => {
      if (db.users.some((u) => u.email === email)) {
        return { error: "An account with this email already exists." as const };
      }
      return { userId: newId("user") };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const user = {
      id: result.userId,
      name,
      email,
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    await mutateDb((db) => {
      db.users.push(user);
    });

    const publicUser: PublicUser = { id: user.id, name: user.name, email: user.email };
    const res = NextResponse.json({ user: publicUser });
    res.cookies.set(SESSION_COOKIE, createSessionToken(user.id), sessionCookieOptions);
    return res;
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || "Sign up failed." }, { status: 500 });
  }
}
