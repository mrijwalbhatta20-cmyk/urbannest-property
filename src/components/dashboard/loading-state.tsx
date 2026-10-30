export default function LoadingState() {
  return (
    <div
      role="status"
      aria-label="Loading workspace"
      className="space-y-6 motion-safe:animate-pulse"
    >
      <span className="sr-only">Loading your workspace…</span>
      <div className="h-8 w-40 rounded-lg bg-stone-200/60" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-36 rounded-2xl border border-stone-200 bg-white p-5"
          >
            <div className="h-4 w-24 rounded bg-stone-100" />
            <div className="mt-6 h-8 w-16 rounded bg-stone-100" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-72 rounded-2xl border border-stone-200 bg-white"
          />
        ))}
      </div>
    </div>
  );
}
