"use client";

import { useEffect, useState } from "react";

interface TerminalSession {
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

function duration(start: string, end?: string) {
  const ms =
    (end ? new Date(end) : new Date()).getTime() - new Date(start).getTime();
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

function SessionCard({ session }: { session: TerminalSession }) {
  const isClaude = session.type === "claude" || session.shell === "claude";
  const shellName = isClaude
    ? "Claude Code"
    : (session.shell.split("/").pop() ?? session.shell);

  return (
    <div
      className={`rounded-lg border p-4 ${
        isClaude
          ? "border-orange-200 bg-orange-50 dark:border-orange-900 dark:bg-orange-950/30"
          : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              session.status === "active" ? "bg-green-500" : "bg-zinc-400"
            }`}
          />
          {isClaude && (
            <span className="rounded bg-orange-100 px-1.5 py-0.5 text-xs font-medium text-orange-700 dark:bg-orange-900 dark:text-orange-300">
              Claude
            </span>
          )}
          <span className="font-mono text-sm font-medium text-zinc-900 dark:text-white">
            {shellName} — PID {session.pid}
          </span>
          {session.tty && (
            <span className="text-xs text-zinc-400 dark:text-zinc-500">
              {session.tty}
            </span>
          )}
        </div>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {duration(session.startTime, session.endTime)}
        </span>
      </div>
      <p className="mt-1 truncate font-mono text-xs text-zinc-500 dark:text-zinc-400">
        {session.cwd}
      </p>
      <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">
        {session.hostname} · started{" "}
        {new Date(session.startTime).toLocaleTimeString()}
        {session.endTime &&
          ` · ended ${new Date(session.endTime).toLocaleTimeString()}`}
      </p>
    </div>
  );
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<TerminalSession[]>([]);
  const [tab, setTab] = useState<"active" | "history">("active");

  useEffect(() => {
    const es = new EventSource("/api/terminals/stream");

    es.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.type === "init") {
        setSessions(data.sessions);
      } else if (data.type === "open") {
        setSessions((prev) => [...prev, data.session]);
      } else if (data.type === "close") {
        setSessions((prev) =>
          prev.map((s) => (s.id === data.session.id ? data.session : s))
        );
      }
    };

    return () => es.close();
  }, []);

  const active = sessions.filter((s) => s.status === "active");
  const history = sessions.filter((s) => s.status === "closed");
  const displayed = tab === "active" ? active : history;

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold text-zinc-900 dark:text-white">
        Sessions
      </h1>
      <p className="mb-6 text-zinc-600 dark:text-zinc-400">
        Terminal sessions monitored by the dashboard agent.
      </p>

      {/* Tabs */}
      <div className="mb-4 flex gap-0 border-b border-zinc-200 dark:border-zinc-800">
        {(["active", "history"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors ${
              tab === t
                ? "border-b-2 border-zinc-900 text-zinc-900 dark:border-white dark:text-white"
                : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
            }`}
          >
            {t === "active" ? "Active" : "History"}{" "}
            <span className="ml-1 rounded-full bg-zinc-100 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
              {t === "active" ? active.length : history.length}
            </span>
          </button>
        ))}
      </div>

      {/* Session list */}
      {displayed.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-zinc-500 dark:text-zinc-400">
            {tab === "active"
              ? "No active terminal sessions."
              : "No session history yet."}
          </p>
          {tab === "active" && (
            <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
              Source{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 dark:bg-zinc-800">
                terminal-monitor.sh
              </code>{" "}
              in your shell to start tracking.
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {displayed.map((s) => (
            <SessionCard key={s.id} session={s} />
          ))}
        </div>
      )}
    </div>
  );
}
