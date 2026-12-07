import { useSyncExternalStore } from "react";

// Profile photo version: bumped after upload/delete so <img> reloads (same URL, new content).
let version = 0;
const subs = new Set<() => void>();

export function bumpAvatar() {
  version += 1;
  subs.forEach((f) => f());
}

export function useAvatarVersion() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => version,
    () => 0,
  );
}
