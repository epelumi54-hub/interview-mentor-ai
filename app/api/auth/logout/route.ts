import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, requireSameOrigin } from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!requireSameOrigin(req)) return NextResponse.json({ error: "Invalid request." }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
