/**
 * Web Push for the staff app: notifications appear on the phone/computer even when the app is closed.
 * VAPID keys come from .env (VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY) or are generated once and stored in app_settings.
 * Messages are encrypted by web-push (generateRequestDetails) then sent with fetch; subscriptions that are no longer valid
 * (404/410 from the push service) are deleted.
 */
import { and, eq, inArray } from "drizzle-orm";
import webpush from "web-push";
import { settings } from "../core/config";
import { db, schema } from "../db";
import { log } from "../common/logger";

const { appSettings, notifications, pushSubscriptions, users } = schema;
const KEY = "push_vapid";

type Vapid = { publicKey: string; privateKey: string };
let cached: Vapid | null = null;

/** VAPID keys (generated once if missing). */
export async function vapidKeys(): Promise<Vapid> {
  if (cached) return cached;
  if (settings.VAPID_PUBLIC_KEY && settings.VAPID_PRIVATE_KEY) return (cached = { publicKey: settings.VAPID_PUBLIC_KEY, privateKey: settings.VAPID_PRIVATE_KEY });
  const [row] = await db().select().from(appSettings).where(eq(appSettings.key, KEY));
  const saved = row?.value?.v as Vapid | undefined;
  if (saved?.publicKey && saved.privateKey) return (cached = saved);
  const keys = webpush.generateVAPIDKeys();
  await db().insert(appSettings).values({ key: KEY, value: { v: keys } }).onDuplicateKeyUpdate({ set: { key: KEY } });
  const [again] = await db().select().from(appSettings).where(eq(appSettings.key, KEY)); // another process may have saved first
  return (cached = (again?.value?.v as Vapid) ?? keys);
}

/** "mailto:" or the site's https URL (required by Apple/Google push services). */
function subject(): string {
  if (settings.VAPID_SUBJECT) return settings.VAPID_SUBJECT;
  return /^https:\/\//.test(settings.PUBLIC_APP_URL) ? settings.PUBLIC_APP_URL : "mailto:noreply@abita.local";
}

export type PushPayload = { title: string; body: string; url: string; tag?: string };

/** Send to all of the user's devices. Returns the number sent. */
export async function pushToUser(userId: number, payload: PushPayload): Promise<number> {
  const subs = await db().select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
  if (!subs.length) return 0;
  const { publicKey, privateKey } = await vapidKeys();
  let sent = 0;
  for (const s of subs) {
    try {
      const req = webpush.generateRequestDetails({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), {
        vapidDetails: { subject: subject(), publicKey, privateKey },
        TTL: 24 * 3600,
        urgency: "high",
        topic: payload.tag?.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || undefined,
      });
      const res = await fetch(req.endpoint, { method: req.method, headers: req.headers as Record<string, string>, body: req.body ? new Uint8Array(req.body) : undefined, signal: AbortSignal.timeout(10_000) });
      if (res.status === 404 || res.status === 410) {
        await db().delete(pushSubscriptions).where(eq(pushSubscriptions.id, s.id)); // subscription expired / revoked
      } else if (res.ok) {
        sent++;
        await db().update(pushSubscriptions).set({ lastUsedAt: new Date() }).where(eq(pushSubscriptions.id, s.id));
      } else {
        log("warn", "push", `Push rejected (${res.status})`, { user: userId, body: (await res.text()).slice(0, 200) });
      }
    } catch (e) {
      log("warn", "push", `Push failed: ${(e as Error).message}`, { user: userId });
    }
  }
  return sent;
}

/** Push for newly created notifications (staff accounts only). Opens the notification detail in the app when tapped. */
export async function pushNotifications(ids: number[]): Promise<void> {
  if (!ids.length) return;
  const rows = await db()
    .select({ id: notifications.id, userId: notifications.userId, title: notifications.title, body: notifications.body, kind: notifications.kind })
    .from(notifications)
    .innerJoin(users, eq(users.id, notifications.userId))
    .where(and(inArray(notifications.id, ids), eq(users.role, "staff")));
  for (const n of rows) await pushToUser(n.userId, { title: n.title, body: n.body ?? "", url: `/staff/notifications/${n.id}`, tag: `n${n.id}` });
}

/** Save / update a device subscription (the same endpoint moves to the currently signed-in account). */
export async function saveSubscription(userId: number, sub: { endpoint: string; keys: { p256dh: string; auth: string } }, userAgent: string | null) {
  await db()
    .insert(pushSubscriptions)
    .values({ userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, userAgent: userAgent?.slice(0, 255) ?? null })
    .onDuplicateKeyUpdate({ set: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth, userAgent: userAgent?.slice(0, 255) ?? null } });
}

export async function removeSubscription(userId: number, endpoint: string) {
  await db().delete(pushSubscriptions).where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
}
