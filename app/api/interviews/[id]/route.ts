import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const db = readDb();
  const interview = db.interviews.find((i) => i.id === params.id);
  if (!interview) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  if (interview.userId !== userId) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  return NextResponse.json({ interview });
}
