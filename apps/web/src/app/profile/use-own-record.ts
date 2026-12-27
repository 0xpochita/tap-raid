import { useSyncExternalStore } from "react";
import { emptyRecord } from "@/application/own-record";
import { recordStore } from "@/infrastructure/browser-record-store";

export const useOwnRecord = () =>
  useSyncExternalStore(recordStore.subscribe, recordStore.read, () => emptyRecord);
