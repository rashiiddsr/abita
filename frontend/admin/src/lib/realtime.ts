import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { apiUrl } from "./api";

/** Server event topics (backend: src/core/events.ts) -> queries to reload. */
const KEYS: Record<string, string[]> = {
  files: ["folders", "folder", "folder-files", "staff-files", "employee-files", "file-categories"],
  schedule: ["shifts", "schedule", "schedule-index", "patterns", "staff-detail", "dashboard", "daily", "report"],
  settings: ["settings", "shift-types", "office", "holidays", "patterns", "shifts", "daily", "dashboard"],
  leaves: ["leaves", "leave", "pending-count", "dashboard", "staff-detail", "daily", "daily-detail", "report"],
  swaps: ["swaps", "pending-count", "dashboard", "shifts", "schedule", "staff-detail"],
  staff: ["staff", "users", "staff-detail", "units", "dashboard", "schedule-index"],
  units: ["units", "users", "staff"],
  attendance: ["daily", "daily-detail", "attendance-summary", "attendance-days", "dashboard", "summary", "staff-detail", "report"],
  notifications: ["notifs", "pending-count"],
};

/**
 * Changes by other users (HR Admin, Unit Head, staff) show up immediately without a page reload.
 * The server closes the stream periodically; on reconnect, missed events are replayed from the last id.
 * All data is reloaded only when the server sends `reset` (missed events no longer available, e.g. the API restarted).
 * If the server replies with an error (e.g. 502), the connection is reopened manually with increasing backoff (5–60 s).
 */
export function useRealtime(meId: number) {
  const qc = useQueryClient();
  useEffect(() => {
    let es: EventSource | null = null;
    let retry: number | undefined;
    let delay = 5000;
    let lastId = "";
    const pending = new Set<string>();
    let timer: number | undefined;
    const flush = () => {
      for (const k of pending) qc.invalidateQueries({ queryKey: [k] });
      pending.clear();
    };
    const onMessage = (m: MessageEvent) => {
      let e: { topic: string; by: number | null };
      try {
        e = JSON.parse(m.data);
      } catch {
        return;
      }
      if (e.by === meId) return; // own changes were already reloaded by the page that made them
      for (const k of KEYS[e.topic] ?? []) pending.add(k);
      window.clearTimeout(timer);
      timer = window.setTimeout(flush, 250); // batch consecutive events
    };
    const open = () => {
      es = new EventSource(apiUrl(`/api/v1/events${lastId ? `?last=${encodeURIComponent(lastId)}` : ""}`), { withCredentials: true });
      es.onmessage = (m) => {
        lastId = m.lastEventId || lastId;
        onMessage(m);
      };
      es.addEventListener("ready", (m) => {
        lastId = (m as MessageEvent).lastEventId || lastId;
        delay = 5000;
      });
      es.addEventListener("reset", () => void qc.invalidateQueries());
      es.onerror = () => {
        if (es?.readyState !== EventSource.CLOSED) return; // the browser reconnects on its own with Last-Event-ID
        es = null;
        retry = window.setTimeout(open, delay);
        delay = Math.min(delay * 2, 60_000);
      };
    };
    open();
    return () => {
      es?.close();
      window.clearTimeout(retry);
      window.clearTimeout(timer);
    };
  }, [qc, meId]);
}
