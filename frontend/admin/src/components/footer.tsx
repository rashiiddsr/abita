import { cx } from "./ui";

/** Developer credit link in the footer. */
export const DEV_URL = "https://btc-m.rashiiddsr.my.id";

/** Copyright line: "© <year> RS Awal Bros Botania | BTC-M Dev" (BTC-M Dev links to the developer site). */
export function AppFooter({ className, onDark }: { className?: string; onDark?: boolean }) {
  const year = new Date().getFullYear();
  return (
    <footer className={cx("text-[12px] leading-relaxed", onDark ? "text-white/70" : "text-faint", className)}>
      © {year} RS Awal Bros Botania
      <span aria-hidden className="mx-1.5 opacity-60">
        |
      </span>
      <a href={DEV_URL} target="_blank" rel="noopener" className={cx("font-medium underline-offset-2 hover:underline", onDark ? "text-white/85 hover:text-white" : "text-muted hover:text-brand")}>
        BTC-M Dev
      </a>
    </footer>
  );
}
