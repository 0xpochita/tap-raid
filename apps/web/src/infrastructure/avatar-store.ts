import { PLAYER_AVATARS } from "@/application/raid-board";
import { createBrowserStore } from "./browser-store";

export const avatarStore = createBrowserStore("tap-raid-avatar", 0, (saved) =>
  typeof saved === "number" && Number.isInteger(saved) && saved >= 0 && saved < PLAYER_AVATARS
    ? saved
    : 0,
);
