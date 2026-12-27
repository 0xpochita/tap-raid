import type { BossMood } from "@/application/raid-session";

const mouths: Record<BossMood, string> = {
  taunting: "M22 45 Q32 53 42 45",
  healing: "M25 45 Q32 50 39 45",
  cracked: "M27 48 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0",
  furious: "M21 49 L26 44 L32 49 L38 44 L43 49",
  defeated: "M23 50 Q32 42 41 50",
};

export function Boss({ mood }: { mood: BossMood }) {
  const eye = "#ffffff";
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label="Krampus" className="size-full">
      <path d="M16 24 Q2 18 8 2 Q14 12 26 15 Z" fill="#10212f" />
      <path d="M48 24 Q62 18 56 2 Q50 12 38 15 Z" fill="#10212f" />
      <path
        d="M10 32 Q10 12 32 12 Q54 12 54 32 Q54 48 42 56 L32 63 L22 56 Q10 48 10 32 Z"
        fill="#4a3a40"
      />
      <path d="M18 42 Q32 34 46 42 L42 55 L32 62 L22 55 Z" fill="#241a1e" />
      <path d="M16 25 L29 30 M48 25 L35 30" stroke="#10212f" strokeWidth="4" strokeLinecap="round" />
      {mood === "defeated" ? (
        <path
          d="M19 30 l7 6 m0 -6 l-7 6 M38 30 l7 6 m0 -6 l-7 6"
          stroke={eye}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      ) : (
        <>
          <circle cx="23" cy="33" r="4" fill={eye} />
          <circle cx="41" cy="33" r="4" fill={eye} />
          <circle cx="24" cy="34" r="1.8" fill="#d42426" />
          <circle cx="40" cy="34" r="1.8" fill="#d42426" />
        </>
      )}
      <path d={mouths[mood]} fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
