import { NextRequest, NextResponse } from "next/server";
import { closeSession } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const session = closeSession(String(body.id));
  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
  return NextResponse.json(session);
}
