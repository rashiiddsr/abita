/**
 * The password just used to log in, passed to the "Buat kata sandi baru" (Create new password) page so it isn't retyped.
 * Memory only (lost on reload), expires after 10 minutes, cleared once the password is changed / on logout.
 */
const TTL_MS = 10 * 60_000;
let held: { pw: string; at: number } | null = null;

export function holdLoginPassword(pw: string) {
  held = { pw, at: Date.now() };
}

/** Read without clearing (StrictMode runs state initializers twice). */
export function heldLoginPassword(): string {
  if (held && Date.now() - held.at > TTL_MS) held = null;
  return held?.pw ?? "";
}

export function clearLoginPassword() {
  held = null;
}
