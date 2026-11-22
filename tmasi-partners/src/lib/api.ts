// Client for the admin API (specs/018-tmasi-partner-qr/contracts/admin-api.md).
import type { Ink, Shape } from "./qr";

export type Stage = "enquiry" | "contacted" | "quoted" | "booked" | "arrived" | "treated" | "closed";
export const STAGES: Stage[] = ["enquiry", "contacted", "quoted", "booked", "arrived", "treated", "closed"];
export const stageLabel = (s: Stage) => s.charAt(0).toUpperCase() + s.slice(1);

export interface Partner { code: string; name: string; active: boolean; ink: Ink; shape: Shape; created_at: string; wa: number; web: number; cases: number; treated: number }
export interface CaseRow { case_no: string; name: string; phone: string; partner: string; partner_name: string; source: "sofia" | "whatsapp"; stage: Stage; location: string; assistance: string; touched: string[]; created_at: string; updated_at: string }
export interface Scan { code: string; name: string; way: "wa" | "web"; device: string; os: string; ts: string }
export interface Overview {
  days: number;
  totals: { wa: number; web: number; sofia: number; cases: number; treated: number };
  series: { day: string; wa: number; web: number }[];
  feed: { type: "scan" | "case" | "stage"; title: string; sub: string; way?: "wa" | "web"; ts: string }[];
  ranking: { code: string; name: string; active: boolean; wa: number; web: number; cases: number; treated: number; conv: number }[];
}

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public data: Record<string, unknown> = {}) { super(message); }
}

const BASE = `${import.meta.env.BASE_URL}api.php`;
let csrf = "";
let onAuthLost: () => void = () => {};
export function setAuthLostHandler(fn: () => void) { onAuthLost = fn; }

async function call<T>(a: string, init: { method?: "GET" | "POST"; body?: unknown; query?: Record<string, string | number> } = {}): Promise<T> {
  const q = new URLSearchParams({ a, ...Object.fromEntries(Object.entries(init.query ?? {}).map(([k, v]) => [k, String(v)])) });
  const method = init.method ?? "GET";
  const res = await fetch(`${BASE}?${q}`, {
    method,
    credentials: "same-origin",
    headers: method === "POST" ? { "Content-Type": "application/json", "X-CSRF": csrf } : {},
    body: method === "POST" ? JSON.stringify(init.body ?? {}) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    if (res.status === 401 && a !== "login") onAuthLost();
    throw new ApiError(res.status, String(data.error ?? "error"), String(data.message ?? "Something went wrong"), data);
  }
  return data as T;
}

export const api = {
  async me() { const r = await call<{ csrf: string }>("me"); csrf = r.csrf; return true; },
  async login(password: string) { const r = await call<{ csrf: string }>("login", { method: "POST", body: { password } }); csrf = r.csrf; },
  logout: () => call<{ ok: true }>("logout", { method: "POST" }),
  partners: (q = "") => call<{ partners: Partner[]; next: string }>("partners", { query: q ? { q } : {} }),
  savePartner: (b: { name: string; code?: string; ink: Ink; shape: Shape }) => call<{ partner: Partner; existed: boolean; next: string }>("partner_save", { method: "POST", body: b }),
  setStyle: (code: string, ink: Ink, shape: Shape) => call<{ partner: Partner }>("partner_style", { method: "POST", body: { code, ink, shape } }),
  setActive: (code: string, active: boolean) => call<{ partner: Partner }>("partner_active", { method: "POST", body: { code, active } }),
  overview: (days = 30) => call<Overview>("overview", { query: { days } }),
  recentScans: (hours = 6) => call<{ scans: Scan[] }>("recent_scans", { query: { hours } }),
  cases: () => call<{ cases: CaseRow[] }>("cases"),
  saveCase: (b: { name: string; phone?: string; partner?: string; paste?: string }) => call<{ case: CaseRow }>("case_save", { method: "POST", body: b }),
  setStage: (case_no: string, stage: Stage) => call<{ case: CaseRow }>("case_stage", { method: "POST", body: { case_no, stage } }),
  exportUrl: (type: "partners" | "scans" | "cases") => `${BASE}?a=export&type=${type}`,
  changePassword: (current: string, next: string) => call<{ ok: true }>("password", { method: "POST", body: { current, next } }),
};
