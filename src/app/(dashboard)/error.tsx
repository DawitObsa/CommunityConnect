"use client";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="p-6">
      <p>Something went wrong while loading this page.</p>
      <button type="button" className="mt-3 underline" onClick={reset}>Try again</button>
    </div>
  );
}
