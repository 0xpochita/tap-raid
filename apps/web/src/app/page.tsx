import { Suspense } from "react";
import { isDefeated } from "@/domain/raid";
import { raidGateway } from "@/infrastructure/http-raid-gateway";
import { tapRaid } from "./actions";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold">Tap Raid</h1>
      <Suspense fallback={<p>Loading raid…</p>}>
        <RaidPanel />
      </Suspense>
    </main>
  );
}

async function RaidPanel() {
  const raid = await raidGateway.get(1);
  const defeated = isDefeated(raid);

  return (
    <form action={tapRaid} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        {defeated ? "Defeated" : `HP ${raid.hp} / ${raid.maxHp}`}
        <progress className="w-full" value={raid.hp} max={raid.maxHp} />
      </label>
      <button
        disabled={defeated}
        className="h-12 rounded-full bg-foreground text-background disabled:opacity-50"
      >
        Tap
      </button>
    </form>
  );
}
