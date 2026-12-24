import { useSyncExternalStore } from "react";
import { isChristmasSeason } from "@/lib/seasonal-brand";

const subscribe = () => () => {};

/**
 * True in the browser while the Christmas window (lib/seasonal-brand.ts) is
 * open. Always false on the server, so prerendered pages stay the same
 * whatever day they were built.
 */
export function useChristmasSeason(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => isChristmasSeason(),
    () => false,
  );
}
