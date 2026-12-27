"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { launchPreview } from "@/application/launch";
import type { Coin } from "@/domain/coin";
import { NAME_LENGTH, SYMBOL_LENGTH, cleanSymbol, findLaunchProblem } from "@/domain/launch";
import { CoinLogo } from "../market/coin-logo";
import { BossHealth } from "../market/coin-stats";
import { PoolBadge } from "../market/pool-badge";
import { RaidGame } from "../raid/raid-game";
import { SnowCap } from "../snow/snow-cap";

const LARGEST_PICTURE = 2_000_000;
const PICTURE_TYPES = ["image/png", "image/jpeg", "image/webp"];

const settings = [
  ["Starting value", "30,000 $RAID"],
  ["Finish value", "300,000 $RAID"],
  ["Raised to beat the boss", "84,400 $RAID"],
  ["Price rows", "16, four with ice armour"],
  ["Launch fee", "20% down to 1% in 3 minutes"],
  ["Move to a normal pool", "No extra fee, liquidity locked"],
];

type Picture = { name: string; picture: string };
type LaunchFormProps = { taken: string[]; pictures: Picture[] };

const field =
  "h-12 w-full rounded-xl border border-line bg-snow px-4 text-base text-ink placeholder:text-muted";

export function LaunchForm({ taken, pictures }: LaunchFormProps) {
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [picture, setPicture] = useState(pictures[0].picture);
  const [upload, setUpload] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [coin, setCoin] = useState<Coin | null>(null);

  const choosePicture = (file: File | undefined) => {
    if (!file) return;
    if (!PICTURE_TYPES.includes(file.type) || file.size > LARGEST_PICTURE) {
      setProblem("Use a PNG, JPG or WebP picture up to 2 MB.");
      return;
    }
    if (upload) URL.revokeObjectURL(upload);
    const address = URL.createObjectURL(file);
    setProblem(null);
    setUpload(address);
    setPicture(address);
  };

  if (coin) {
    return createPortal(
      <div className="fixed inset-0 z-50 bg-snow">
        <RaidGame coin={coin} onExit={() => setCoin(null)} />
      </div>,
      document.body,
    );
  }

  const choices = upload
    ? [{ name: "Your picture", picture: upload }, ...pictures]
    : pictures;

  return (
    <div className="grid items-start gap-6 md:grid-cols-[1fr_20rem]">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const found = findLaunchProblem({ name, symbol }, taken);
          setProblem(found);
          if (!found) setCoin(launchPreview({ name, symbol }, picture));
        }}
        className="relative flex flex-col gap-5 rounded-3xl border border-line bg-panel p-5 pt-10 sm:p-7 sm:pt-11"
      >
        <SnowCap />
        <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Coin name
            <input
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setProblem(null);
              }}
              maxLength={NAME_LENGTH}
              placeholder="Snow Fox"
              autoComplete="off"
              className={field}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Ticker
            <input
              value={symbol}
              onChange={(event) => {
                setSymbol(cleanSymbol(event.target.value));
                setProblem(null);
              }}
              maxLength={SYMBOL_LENGTH + 1}
              placeholder="FOX"
              autoComplete="off"
              className={field}
            />
          </label>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Picture</legend>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
            {choices.map((choice) => (
              <button
                key={choice.picture}
                type="button"
                onClick={() => setPicture(choice.picture)}
                aria-label={choice.name}
                aria-pressed={choice.picture === picture}
                className="grid aspect-square place-items-center rounded-2xl border-2 border-transparent hover:border-line aria-pressed:border-red"
              >
                <CoinLogo picture={choice.picture} size={48} />
              </button>
            ))}
            <label className="grid aspect-square cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-line text-center text-xs font-semibold text-muted focus-within:border-red hover:border-red hover:text-red">
              Upload
              <input
                type="file"
                accept={PICTURE_TYPES.join(",")}
                onChange={(event) => choosePicture(event.target.files?.[0])}
                className="sr-only"
              />
            </label>
          </div>
        </fieldset>

        <p role="alert" className="text-sm font-semibold text-red empty:hidden">
          {problem}
        </p>
        <button
          type="submit"
          className="relative h-13 rounded-full bg-red font-semibold text-panel hover:bg-red/85"
        >
          <SnowCap size="wide" />
          Preview launch
        </button>
        <p className="text-sm text-muted">
          Your picture stays on this device. Only use names and pictures you have the right to
          use.
        </p>
      </form>

      <aside className="flex flex-col gap-4">
        <section
          aria-label="Coin preview"
          className="relative flex flex-col gap-4 rounded-2xl border border-line bg-panel p-4 pt-9"
        >
          <SnowCap />
          <div className="flex items-center gap-3">
            <CoinLogo picture={picture} size={52} hasHat />
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-semibold">{name.trim() || "Coin name"}</h2>
              <p className="truncate text-sm text-muted">${symbol || "TICKER"}, not started</p>
            </div>
            <span className="self-start">
              <PoolBadge kind="DBC" />
            </span>
          </div>
          <BossHealth health={1} row={1} />
        </section>
        <section className="rounded-2xl border border-line bg-panel p-4">
          <h2 className="mb-1 font-semibold">Raid settings</h2>
          <dl className="divide-y divide-line text-sm">
            {settings.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="pt-2 text-xs text-muted">Every raid uses the same rules for now.</p>
        </section>
      </aside>
    </div>
  );
}
