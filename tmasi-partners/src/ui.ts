import { createContext, useContext, useEffect, useState } from "react";
import { verifyQr, type QrModel } from "./lib/qr";
import type { Way } from "./lib/codes";

export const ToastCtx = createContext<(text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export const BASE = import.meta.env.BASE_URL;
export const MARK = `${BASE}tmasi-mark.png`;
export const LOGO = `${BASE}tmasi-logo.png`;
export const SOFIA = `${BASE}sofia-avatar.webp`;
export const FONT_BEBAS = "'Bebas Neue', Montserrat, sans-serif";

export const wayName = (w: Way) => (w === "web" ? "website" : "whatsapp");
export const fileBase = (code: string, w: Way) => `TMASI-${code.toUpperCase()}-${wayName(w)}`;

export function errText(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong";
}

export function parseTs(ts: string): number {
  const iso = /Z|[+-]\d\d:?\d\d$/.test(ts) ? ts : ts.replace(" ", "T") + "Z";
  return new Date(iso).getTime();
}

/** "10 min ago", "2 h ago", "3 days ago". */
export function relTime(ts: string, now = Date.now()): string {
  const t = parseTs(ts);
  if (Number.isNaN(t)) return "";
  const m = Math.max(1, Math.round((now - t) / 60000));
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

export function shortDate(ts: string): string {
  const t = parseTs(ts);
  if (Number.isNaN(t)) return "";
  return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** Scan check before any download (FR-005): downloads stay off until this returns ok. */
export function useVerify(model: QrModel | null) {
  const key = model ? `${model.text}|${model.ink}|${model.shape}` : "";
  const [res, setRes] = useState<{ key: string; ok: boolean; svg: string } | null>(null);
  useEffect(() => {
    if (!model) return;
    let live = true;
    verifyQr(model)
      .then((r) => { if (live) setRes({ key, ok: r.ok, svg: r.svg }); })
      .catch(() => { if (live) setRes({ key, ok: false, svg: "" }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const done = res && res.key === key ? res : null;
  return { ok: !!done?.ok, failed: !!done && !done.ok, svg: done?.svg ?? "" };
}
