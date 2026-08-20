import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { verifyPassword, createSessionToken, sessionCookieOptions, SESSION_COOKIE, requireSameOrigin } from "@/lib/auth";
import { isEmail } from "@/lib/validate";
import { isRateLimited, clientKeyFromHeaders } from "@/lib/rateLimit";
import { PublicUser } from "@/lib/types";

export async function POST(req: NextRequest) {
  if (!requireSameOrigin(req)) return NextResponse.json({ error: "Invalid request." }, { status: 403 });
  if (isRateLimited(clientKeyFromHeaders(req.headers, "login"), 15, 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a moment and try again." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

  const email = isEmail(body.email) ? body.email.toLowerCase().trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  const db = readDb();
  const user = db.users.find((u) => u.email === email);
  const genericError = () => NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });

  if (!user) return genericError();

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return genericError();

  const publicUser: PublicUser = { id: user.id, name: user.name, email: user.email };
  const res = NextResponse.json({ user: publicUser });
  res.cookies.set(SESSION_COOKIE, createSessionToken(user.id), sessionCookieOptions);
  return res;
}
