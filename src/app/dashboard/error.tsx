"use client";
export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-stone-200 bg-white p-8 text-center"
    >
      <h2 className="text-lg font-semibold">Unable to load your workspace</h2>
      <p className="mt-2 text-sm text-stone-500">
        Please try again in a moment.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 min-h-11 rounded-xl bg-[#25483e] px-5 text-sm text-white"
      >
        Try again
      </button>
    </div>
  );
}
