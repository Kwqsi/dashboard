export default function CommandsPage() {
  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold text-zinc-900 dark:text-white">
        Commands
      </h1>
      <p className="mb-6 text-zinc-600 dark:text-zinc-400">
        Browse and filter terminal command history.
      </p>
      <div className="rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-zinc-500 dark:text-zinc-400">
          Command history table with filters will go here.
        </p>
      </div>
    </div>
  );
}
