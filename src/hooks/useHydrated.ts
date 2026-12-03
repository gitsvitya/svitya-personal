import { useSyncExternalStore } from "react";

const subscribeToHydration = () => () => undefined;
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function useHydrated() {
  return useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
}
