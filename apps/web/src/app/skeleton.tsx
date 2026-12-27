import type { ReactNode } from "react";
import { SnowCap } from "./snow/snow-cap";

type BoneProps = { className: string; isOnRed?: boolean };

export const Bone = ({ className, isOnRed = false }: BoneProps) => (
  <span
    aria-hidden
    className={`block animate-pulse rounded-full motion-reduce:animate-none ${
      isOnRed ? "bg-panel/35" : "bg-line/75"
    } ${className}`}
  />
);

type LoadingProps = { label: string; className?: string; children: ReactNode };

export const Loading = ({ label, className = "", children }: LoadingProps) => (
  <div role="status" aria-label={label} className={className}>
    {children}
  </div>
);

const times = (count: number) => Array.from({ length: count }, (_, index) => index);

const CARDS = 4;
const RAIDERS = 9;
const RECORDS = 3;
const TABS = 4;
const STATS = 3;
const BAR_HEIGHTS = ["h-8", "h-14", "h-10", "h-24", "h-12", "h-20", "h-8", "h-16"];

const TitleBones = () => (
  <span className="min-w-0 flex-1">
    <Bone className="h-4 w-4/5 max-w-28" />
    <Bone className="mt-2 h-3 w-3/5 max-w-20" />
  </span>
);

const StatBones = ({ count }: { count: number }) =>
  times(count).map((stat) => (
    <span key={stat}>
      <Bone className="h-3 w-16" />
      <Bone className="mt-2 h-4 w-20" />
    </span>
  ));

const HealthBones = () => (
  <span className="block">
    <span className="flex justify-between">
      <Bone className="h-3 w-24" />
      <Bone className="h-3 w-14" />
    </span>
    <Bone className="mt-2.5 h-2.5 w-full" />
  </span>
);

export const HeroStatsSkeleton = () => (
  <Loading label="Reading the latest numbers" className="flex flex-wrap gap-2">
    {times(STATS).map((stat) => (
      <span key={stat} className="flex items-center gap-2.5 rounded-2xl bg-panel py-2 pr-4 pl-2">
        <Bone className="size-10 rounded-xl" />
        <span>
          <Bone className="h-4 w-9" />
          <Bone className="mt-1.5 h-3 w-14" />
        </span>
      </span>
    ))}
  </Loading>
);

const CoinCardSkeleton = () => (
  <div className="relative flex flex-col gap-4 rounded-2xl border border-line bg-panel p-4 pt-9">
    <SnowCap />
    <span className="flex items-center gap-3">
      <Bone className="size-13 rounded-xl" />
      <TitleBones />
      <Bone className="h-6 w-14 shrink-0 self-start" />
    </span>
    <span className="grid grid-cols-2 gap-3">
      <StatBones count={4} />
    </span>
    <HealthBones />
    <span className="flex items-center justify-between">
      <Bone className="h-3.5 w-16" />
      <Bone className="h-10.5 w-28" />
    </span>
  </div>
);

export const CoinsSkeleton = () => (
  <Loading label="Reading raids from Solana devnet" className="flex flex-col gap-5">
    <div className="relative flex flex-wrap items-center gap-5 rounded-2xl border border-line bg-panel p-5 pt-10">
      <SnowCap />
      <Bone className="size-21 rounded-xl" />
      <span className="min-w-44 flex-1">
        <Bone className="h-3.5 w-32" />
        <Bone className="mt-2.5 h-6 w-44" />
        <Bone className="mt-2.5 h-3.5 w-16" />
      </span>
      <span className="w-full sm:w-64">
        <HealthBones />
      </span>
      <span className="flex gap-6">
        <StatBones count={2} />
      </span>
      <Bone className="h-10.5 w-28" />
    </div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {times(TABS).map((tab) => (
        <span
          key={tab}
          className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-2.5"
        >
          <Bone className="size-12 shrink-0 rounded-xl" />
          <TitleBones />
        </span>
      ))}
    </div>
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-panel p-2">
      <Bone className="h-11 flex-1 rounded-xl" />
      <Bone className="h-8 w-72 max-lg:hidden" />
    </div>
    <div className="mt-2 grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {times(CARDS).map((card) => (
        <CoinCardSkeleton key={card} />
      ))}
    </div>
  </Loading>
);

export const RaidersSkeleton = () => (
  <Loading
    label="Reading raiders from Solana devnet"
    className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
  >
    {times(RAIDERS).map((raider) => (
      <span
        key={raider}
        className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-3"
      >
        <Bone className="size-14 shrink-0" />
        <TitleBones />
        <Bone className="h-7 w-8" />
      </span>
    ))}
  </Loading>
);

export const BannerSkeleton = () => (
  <div className="relative rounded-3xl bg-red p-6 pt-11 sm:p-8 sm:pt-12">
    <SnowCap />
    <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
      <Bone isOnRed className="size-28" />
      <span className="min-w-56 flex-1">
        <Bone isOnRed className="h-11 w-56 max-w-full" />
        <Bone isOnRed className="mt-4 h-4 w-40" />
      </span>
      <Bone isOnRed className="h-12 w-16" />
    </div>
    <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
      {times(STATS).map((stat) => (
        <span key={stat} className="flex items-center gap-2.5 rounded-2xl bg-panel p-2 sm:p-3">
          <Bone className="size-7 shrink-0 rounded-xl sm:size-11" />
          <span>
            <Bone className="h-5 w-8" />
            <Bone className="mt-1.5 h-3 w-8 sm:w-12" />
          </span>
        </span>
      ))}
    </div>
  </div>
);

export const RecordSkeleton = () => (
  <>
    <div className="rounded-2xl border border-line bg-panel p-5">
      <Bone className="h-6 w-44" />
      <Bone className="mt-2.5 h-3.5 w-56" />
      <span className="mt-5 flex h-36 items-end gap-2">
        {BAR_HEIGHTS.map((height, bar) => (
          <Bone key={bar} className={`flex-1 rounded-md ${height}`} />
        ))}
      </span>
    </div>
    <div className="divide-y divide-line rounded-2xl border border-line bg-panel">
      {times(RECORDS).map((record) => (
        <span key={record} className="flex items-center gap-4 p-3 sm:px-4">
          <Bone className="size-12 shrink-0 rounded-xl" />
          <TitleBones />
          <Bone className="h-5 w-14" />
        </span>
      ))}
    </div>
  </>
);

export const RaiderSkeleton = () => (
  <Loading label="Reading this raider from Solana devnet" className="flex flex-col gap-8">
    <BannerSkeleton />
    <RecordSkeleton />
  </Loading>
);

export const RaidSkeleton = () => (
  <Loading
    label="Reading the raid from Solana devnet"
    className="relative h-dvh overflow-hidden"
  >
    <svg aria-hidden className="absolute inset-0 size-full stroke-line/70" fill="none">
      <pattern id="loading-grid" width="88" height="80" patternUnits="userSpaceOnUse">
        <path d="M0 .5h88M.5 0v80" />
      </pattern>
      <rect width="100%" height="100%" fill="url(#loading-grid)" stroke="none" />
    </svg>
    <div className="absolute inset-x-2 top-3 flex flex-wrap items-start gap-2 sm:inset-x-5 sm:top-5">
      <span className="flex h-11 items-center gap-2 rounded-full border border-line bg-panel px-3">
        <Bone className="size-7 rounded-lg" />
        <Bone className="h-4 w-14" />
      </span>
      <span className="order-last flex w-full items-center gap-3 rounded-2xl border border-line bg-panel p-3 sm:order-none sm:w-80">
        <Bone className="size-11 shrink-0" />
        <span className="flex-1">
          <HealthBones />
        </span>
      </span>
      <Bone className="ml-auto h-9 w-32" />
    </div>
    <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2 sm:inset-x-5 sm:bottom-5">
      <span className="flex h-13 items-center gap-2 rounded-full border border-line bg-panel pr-5 pl-2">
        <Bone className="size-9" />
        <Bone className="h-4 w-20" />
      </span>
      <span className="relative flex h-13 w-full items-center justify-center rounded-full bg-red max-md:order-first md:w-80">
        <SnowCap size="wide" />
        <Bone isOnRed className="h-4 w-36" />
      </span>
      <span className="flex h-13 items-center rounded-full border border-line bg-panel px-5">
        <Bone className="h-4 w-20" />
      </span>
    </div>
  </Loading>
);
