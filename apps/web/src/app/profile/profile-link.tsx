"use client";

import Link from "next/link";
import { playerAvatar } from "@/application/raid-board";
import { pathsOn } from "../market/format";
import { useNetwork } from "../network";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";
import { useAvatar } from "./use-avatar";

export function ProfileLink({ isCurrent }: { isCurrent: boolean }) {
  const avatar = useAvatar();
  return (
    <Link
      href={pathsOn(useNetwork()).profile}
      data-tour="profile"
      aria-label="Profile"
      aria-current={isCurrent ? "page" : undefined}
      className="flex items-center gap-1.5 rounded-l-full px-1 text-sm font-semibold hover:bg-snow hover:text-red aria-[current=page]:bg-snow sm:pr-3"
    >
      <Avatar avatar={playerAvatar(avatar)} size={36} ring={palette.red} />
      <span className="max-sm:hidden">Profile</span>
    </Link>
  );
}
