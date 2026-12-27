"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <button
        onClick={() => retry()}
        className="h-12 rounded-full bg-red font-semibold text-panel"
      >
        Try again
      </button>
    </main>
  );
}
