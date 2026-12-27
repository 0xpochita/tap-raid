"use client";

import Link from "next/link";
import { playerAvatar } from "@/application/raid-board";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";
import { useAvatar } from "./use-avatar";

export function ProfileLink({ isCurrent }: { isCurrent: boolean }) {
  const avatar = useAvatar();
  return (
    <Link
      href="/profile"
      data-tour="profile"
      aria-label="Profile"
      aria-current={isCurrent ? "page" : undefined}
      className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-line px-1 text-sm font-semibold hover:border-red aria-[current=page]:bg-snow md:pr-4"
    >
      <Avatar avatar={playerAvatar(avatar)} size={36} ring={palette.red} />
      <span className="max-md:hidden">Profile</span>
    </Link>
  );
}
