"use client";

import { SnowCap } from "./snow/snow-cap";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-normal tracking-tight">Something went wrong</h1>
      <button
        onClick={() => retry()}
        className="relative h-13 rounded-full bg-red font-semibold text-panel"
      >
        <SnowCap size="wide" />
        Try again
      </button>
    </main>
  );
}
