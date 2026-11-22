// Partner code on tmasi.net (spec 018, contracts/sofia-hook.md).
// The smart link tmasi.net/p/P001 sets the cookies on the server; a partner's website link (?ref=P001 or
// ?utm_source=p001&utm_medium=partner) sets them here. Same names and attributes as the server: tm_ref = latest
// partner, tm_refs = up to 5 "code.yyyymmdd". Partner code only, no personal data.

const CODE = /^[a-z0-9-]{1,20}$/;
const DAYS = 90;

function cookie(name: string): string {
  if (typeof document === "undefined") return "";
  const m = document.cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
  if (!m) return "";
  try { return decodeURIComponent(m[1]); } catch { return ""; }
}

/** The partner code remembered on this browser (lower case), or "" when there is none. */
export function readRef(): string {
  const v = cookie("tm_ref").toLowerCase();
  return CODE.test(v) ? v : "";
}

function ymd(): string {
  const d = new Date();
  return d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, "0") + String(d.getUTCDate()).padStart(2, "0");
}

/** Remember a partner code that arrived in the address (website links shared by a partner). */
export function captureRef(): void {
  if (typeof window === "undefined") return;
  const p = new URLSearchParams(window.location.search);
  let code = (p.get("ref") || "").toLowerCase();
  if (!code && (p.get("utm_medium") || "").toLowerCase() === "partner") code = (p.get("utm_source") || "").toLowerCase();
  code = code.replace(/[^a-z0-9-]/g, "").slice(0, 20);
  if (!CODE.test(code)) return;

  const refs = cookie("tm_refs")
    .split(",")
    .map((x) => x.trim().split("."))
    .filter((x) => x.length === 2 && CODE.test(x[0]) && /^\d{8}$/.test(x[1]) && x[0] !== code);
  refs.push([code, ymd()]);
  const host = window.location.hostname;
  const attrs = `; max-age=${DAYS * 86400}; path=/` + (host === "tmasi.net" || host.endsWith(".tmasi.net") ? "; domain=tmasi.net" : "") + (window.location.protocol === "https:" ? "; secure" : "") + "; samesite=lax";
  document.cookie = `tm_ref=${code}${attrs}`;
  document.cookie = `tm_refs=${encodeURIComponent(refs.slice(-5).map((x) => x.join(".")).join(","))}${attrs}`;
}
