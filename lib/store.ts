import fs from "fs";
import path from "path";
import { EventEmitter } from "events";

export interface TerminalSession {
  id: string;
  pid: number;
  shell: string;
  cwd: string;
  hostname: string;
  tty?: string;
  type?: "claude" | "terminal";
  startTime: string;
  endTime?: string;
  status: "active" | "closed";
}

export type StoreEvent =
  | { type: "init"; sessions: TerminalSession[] }
  | { type: "open"; session: TerminalSession }
  | { type: "close"; session: TerminalSession };

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "terminals.json");

export const emitter = new EventEmitter();
emitter.setMaxListeners(100);

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function isProcessRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function reconcileStaleSessions(sessions: TerminalSession[]): { sessions: TerminalSession[]; changed: boolean } {
  let changed = false;
  const now = new Date().toISOString();
  const reconciled = sessions.map((s) => {
    if (s.status === "active" && !isProcessRunning(s.pid)) {
      changed = true;
      return { ...s, status: "closed" as const, endTime: now };
    }
    return s;
  });
  return { sessions: reconciled, changed };
}

export function readSessions(): TerminalSession[] {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) return [];
  try {
    const sessions: TerminalSession[] = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
    const { sessions: reconciled, changed } = reconcileStaleSessions(sessions);
    if (changed) {
      writeSessions(reconciled);
    }
    return reconciled;
  } catch {
    return [];
  }
}

function writeSessions(sessions: TerminalSession[]) {
  ensureDataDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(sessions, null, 2));
}

export function openSession(
  data: Omit<TerminalSession, "id" | "status">
): TerminalSession {
  const sessions = readSessions();
  // Deduplicate: return existing active session for same PID
  const existing = sessions.find(
    (s) => s.pid === data.pid && s.status === "active"
  );
  if (existing) return existing;
  const session: TerminalSession = {
    ...data,
    id: `${data.pid}-${Date.now()}`,
    status: "active",
  };
  sessions.push(session);
  writeSessions(sessions);
  emitter.emit("update", { type: "open", session } satisfies StoreEvent);
  return session;
}

export function closeByPid(pid: number): TerminalSession | null {
  const sessions = readSessions();
  const idx = sessions.findIndex(
    (s) => s.pid === pid && s.status === "active"
  );
  if (idx === -1) return null;
  return closeSession(sessions[idx].id);
}

export function closeSession(id: string): TerminalSession | null {
  const sessions = readSessions();
  const idx = sessions.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  sessions[idx].status = "closed";
  sessions[idx].endTime = new Date().toISOString();
  writeSessions(sessions);
  emitter.emit("update", {
    type: "close",
    session: sessions[idx],
  } satisfies StoreEvent);
  return sessions[idx];
}
