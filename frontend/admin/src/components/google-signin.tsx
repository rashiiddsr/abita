import { useEffect, useRef, useState } from "react";

/**
 * "Sign in with Google" button (Google Identity Services). Google renders the button in an iframe and hands back an
 * ID token ("credential"); the API verifies it and signs in the account with the same email.
 * Hidden when the API has no GOOGLE_CLIENT_ID, and when Google's script cannot load (e.g. offline).
 */
type Gsi = {
  accounts: {
    id: {
      initialize: (o: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: "popup"; auto_select?: boolean; itp_support?: boolean; use_fedcm_for_button?: boolean }) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    };
  };
};
declare global {
  interface Window {
    google?: Gsi;
  }
}

let loading: Promise<Gsi> | null = null;
function loadGsi(): Promise<Gsi> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  loading ??= new Promise<Gsi>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => (window.google ? resolve(window.google) : reject(new Error("gsi")));
    s.onerror = () => {
      loading = null;
      s.remove();
      reject(new Error("gsi"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export function GoogleSignIn({ clientId, onCredential, disabled }: { clientId: string | undefined; onCredential: (credential: string) => void; disabled?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef(onCredential);
  useEffect(() => {
    cb.current = onCredential;
  }, [onCredential]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!clientId) return;
    let alive = true;
    loadGsi().then(
      (g) => {
        if (!alive || !box.current) return;
        g.accounts.id.initialize({ client_id: clientId, callback: (r) => cb.current(r.credential), ux_mode: "popup", auto_select: false, itp_support: true, use_fedcm_for_button: true });
        const width = Math.max(200, Math.min(400, Math.floor(box.current.clientWidth)));
        g.accounts.id.renderButton(box.current, { type: "standard", theme: "outline", size: "large", text: "signin_with", shape: "rectangular", logo_alignment: "center", locale: "id", width });
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [clientId]);

  if (!clientId || failed) return null;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 text-[12px] text-faint">
        <span className="h-px flex-1 bg-line" />
        atau
        <span className="h-px flex-1 bg-line" />
      </div>
      <div ref={box} aria-busy={disabled} className={disabled ? "pointer-events-none flex min-h-[44px] justify-center opacity-60" : "flex min-h-[44px] justify-center"} />
    </div>
  );
}
