export default function DashboardPage() {
  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold text-zinc-900 dark:text-white">
        Dashboard
      </h1>
      <p className="mb-6 text-zinc-600 dark:text-zinc-400">
        Overview of terminal activity and agent performance.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
            Recent commands
          </h2>
          <p className="mt-2 text-zinc-400 dark:text-zinc-500">
            Placeholder — command list will go here.
          </p>
        </section>
        <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
            Sessions
          </h2>
          <p className="mt-2 text-zinc-400 dark:text-zinc-500">
            Placeholder — session summary will go here.
          </p>
        </section>
        <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
            Agent metrics
          </h2>
          <p className="mt-2 text-zinc-400 dark:text-zinc-500">
            Placeholder — success rate, latency, etc.
          </p>
        </section>
      </div>
    </div>
  );
}
