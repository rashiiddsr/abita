/**
 * The password just used to sign in, passed to the "Buat kata sandi baru" (new password) page so it isn't retyped.
 * In memory only (lost on reload), expires after 10 minutes, cleared after the password is changed / on sign-out.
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
