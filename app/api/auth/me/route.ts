import { NextRequest, NextResponse } from "next/server";
import { getUserIdFromRequest } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { PublicUser } from "@/lib/types";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ user: null });

  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ user: null });

  const publicUser: PublicUser = { id: user.id, name: user.name, email: user.email };
  return NextResponse.json({ user: publicUser });
}
