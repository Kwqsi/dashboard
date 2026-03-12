import { NextRequest, NextResponse } from "next/server";
import { openSession } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const session = openSession({
    pid: Number(body.pid),
    shell: String(body.shell ?? ""),
    cwd: String(body.cwd ?? ""),
    hostname: String(body.hostname ?? ""),
    tty: body.tty ? String(body.tty) : undefined,
    startTime: body.startTime ?? new Date().toISOString(),
  });
  return NextResponse.json(session);
}
