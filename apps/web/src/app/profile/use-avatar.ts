import { useSyncExternalStore } from "react";
import { avatarStore } from "@/infrastructure/avatar-store";

export const useAvatar = () =>
  useSyncExternalStore(avatarStore.subscribe, avatarStore.read, () => 0);
