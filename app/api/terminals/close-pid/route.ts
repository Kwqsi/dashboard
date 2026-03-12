import { NextRequest, NextResponse } from "next/server";
import { closeByPid } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const session = closeByPid(Number(body.pid));
  if (!session) {
    return NextResponse.json({ error: "No active session for pid" }, { status: 404 });
  }
  return NextResponse.json(session);
}
