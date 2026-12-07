/**
 * Staff app push notifications (Web Push): browser permission -> PushManager.subscribe (VAPID key from the API) -> store
 * the subscription on the server. Messages are shown by the service worker (public/push-sw.js). Only active in the built / hosted
 * version (the service worker isn't installed during `npm run dev`).
 */
import { api } from "./api";
import type { PushConfig } from "./types";

export const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function keyBytes(b64url: string): Uint8Array<ArrayBuffer> {
  const b64 = (b64url + "=".repeat((4 - (b64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function registration(timeoutMs = 8000): Promise<ServiceWorkerRegistration> {
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise<null>((r) => setTimeout(() => r(null), timeoutMs))]);
  if (!reg) throw new Error("Service worker aplikasi belum aktif. Buka aplikasi versi hosting lalu coba lagi.");
  return reg;
}

/** This device's subscription (null if none yet / unsupported). */
export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

/** Request permission, subscribe, and register this device to the signed-in account. */
export async function enablePush(): Promise<void> {
  if (!pushSupported()) throw new Error("Browser ini tidak mendukung notifikasi push.");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error(perm === "denied" ? "Izin notifikasi ditolak. Aktifkan di pengaturan browser/HP." : "Izin notifikasi belum diberikan.");
  const reg = await registration();
  const { public_key } = await api<PushConfig>("/me/push");
  let sub = await reg.pushManager.getSubscription();
  // the server key changed: the old subscription can no longer be used
  const key = sub?.options.applicationServerKey;
  if (sub && key && btoa(String.fromCharCode(...new Uint8Array(key))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") !== public_key) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(public_key) });
  await api("/me/push", { body: sub.toJSON() });
}

/** Stop receiving push on this device. */
export async function disablePush(): Promise<void> {
  const sub = await currentSubscription();
  if (!sub) return;
  await api("/me/push/unsubscribe", { body: { endpoint: sub.endpoint } }).catch(() => undefined);
  await sub.unsubscribe();
}

/** On app open: re-link the existing subscription to the signed-in account (account switch, server data reset). */
export async function syncPush(): Promise<void> {
  if (!pushSupported() || Notification.permission !== "granted") return;
  const sub = await currentSubscription();
  if (sub) await api("/me/push", { body: sub.toJSON() }).catch(() => undefined);
}
