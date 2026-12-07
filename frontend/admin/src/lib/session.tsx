import { useQuery } from "@tanstack/react-query";
import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { accessFor, type Access } from "./access";
import { api } from "./api";
import type { Me, UnitOut } from "./types";

interface Session {
  me: Me;
  /** This role's permissions (menus, actions, settings sections): lib/access.ts. */
  can: Access;
  /** HR Admin: access to all units. */
  isGlobal: boolean;
  /** HR Admin: monitoring (read-only) + operational settings. */
  isHr: boolean;
  /** Unit Head. */
  isHead: boolean;
  /** The Unit Head's active unit (null for HR Admin). */
  ownUnit: string | null;
  /** Units led by the Unit Head (1–2); empty for HR Admin. */
  headUnits: string[];
  /** Sidebar unit filter: HR Admin ("all" = all units) or a Unit Head leading several units. */
  scope: string;
  setScope: (u: string) => void;
  units: UnitOut[];
  /** Units that have a Unit Head (for approval & schedule rules). */
  headed: Set<string>;
  /** Active unit that scopes every page: the Unit Head's unit, or the sidebar unit pick. null = all units. */
  lockedUnit: string | null;
}

const Ctx = createContext<Session | null>(null);

export function useSession(): Session {
  const s = useContext(Ctx);
  if (!s) throw new Error("useSession used outside SessionProvider");
  return s;
}

/** Effective unit for queries: always the Unit Head's unit; HR Admin's pick otherwise. */
export function useScopeUnit(local?: string): string | undefined {
  const s = useSession();
  if (s.ownUnit) return s.ownUnit;
  const v = local ?? s.scope;
  return v === "all" ? undefined : v;
}

export function SessionProvider({ me, children }: { me: Me; children: ReactNode }) {
  const isGlobal = me.user.role === "admin";
  const scope = useSyncExternalStore(subscribeScope, readScope, () => "all");
  const setScope = (u: string) => {
    try {
      localStorage.setItem(SCOPE_KEY, u);
    } catch {}
    window.dispatchEvent(new Event(SCOPE_EVENT));
  };
  const units = useQuery({ queryKey: ["units"], queryFn: () => api<UnitOut[]>("/api/v1/admin/units"), staleTime: 5 * 60_000 });
  const list = units.data ?? [];
  // single-unit Unit Head: always their unit. Multi-unit Unit Head: like HR Admin, default "Semua unit" (all their units)
  // with a unit picker in the sidebar.
  const headUnits = me.user.role === "unit_head" ? me.user.head_units : [];
  const own = isGlobal ? null : headUnits.length > 1 ? (headUnits.includes(scope) ? scope : null) : (headUnits[0] ?? me.user.unit);
  const value: Session = {
    me,
    can: accessFor(me.user.role),
    isGlobal,
    isHr: me.user.role === "admin",
    isHead: me.user.role === "unit_head",
    ownUnit: own,
    headUnits,
    scope: isGlobal ? scope : (own ?? "all"),
    setScope,
    units: list,
    headed: new Set(list.filter((u) => u.heads.length).map((u) => u.name)),
    lockedUnit: isGlobal ? (scope === "all" ? null : scope) : own,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// Global unit filter stored per browser (localStorage), read via an external store.
const SCOPE_KEY = "presensi.scope";
const SCOPE_EVENT = "presensi-scope";

function subscribeScope(cb: () => void) {
  window.addEventListener(SCOPE_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(SCOPE_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function readScope() {
  try {
    return localStorage.getItem(SCOPE_KEY) || "all";
  } catch {
    return "all";
  }
}

const noopSubscribe = () => () => {};

/** A value computed only in the browser (null on server render), so dates/times don't mismatch on hydration. */
export function useMounted<T>(fn: () => T): T | null {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return mounted ? fn() : null;
}
