import { useCallback, useEffect, useRef, useState } from "react";
import { api, setAuthLostHandler, type Partner } from "./lib/api";
import type { Way } from "./lib/codes";
import { FONT_BEBAS, MARK, ToastCtx } from "./ui";
import { IC, Icon } from "./components/Icon";
import { Toast } from "./components/Toast";
import { Cases } from "./views/Cases";
import { Generate } from "./views/Generate";
import { Login } from "./views/Login";
import { Overview } from "./views/Overview";
import { PrintKit } from "./views/PrintKit";
import { Settings } from "./views/Settings";

type View = "generate" | "overview" | "cases" | "settings";
const TABS: [View, string][] = [["generate", "Generate"], ["overview", "Overview"], ["cases", "Cases"], ["settings", "Settings"]];

export default function App() {
  const [auth, setAuth] = useState<"checking" | "in" | "out">("checking");
  const [toastText, setToastText] = useState("");
  const toastTimer = useRef<number | undefined>(undefined);
  const toast = useCallback((t: string) => {
    setToastText(t);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastText(""), 1900);
  }, []);

  useEffect(() => {
    setAuthLostHandler(() => setAuth("out"));
    api.me().then(() => setAuth("in")).catch(() => setAuth("out"));
  }, []);

  return (
    <ToastCtx.Provider value={toast}>
      {auth === "checking" && <div style={{ minHeight: "100dvh", background: "#0F205C" }} aria-busy="true" />}
      {auth === "out" && <Login onDone={() => setAuth("in")} />}
      {auth === "in" && <Shell onLogout={() => setAuth("out")} />}
      <Toast text={toastText} />
    </ToastCtx.Provider>
  );
}

function Shell({ onLogout }: { onLogout: () => void }) {
  const [view, setView] = useState<View>("generate");
  const [partners, setPartners] = useState<Partner[]>([]);
  const [next, setNext] = useState("P001");
  const [kit, setKit] = useState<{ code: string; way: Way } | null>(null);

  const reload = useCallback(async () => {
    const r = await api.partners();
    setPartners(r.partners);
    setNext(r.next);
    return r.partners;
  }, []);
  useEffect(() => { void reload().catch(() => {}); }, [reload]);

  const go = (v: View) => { setKit(null); setView(v); };
  const logout = async () => { try { await api.logout(); } catch { /* session already gone */ } onLogout(); };

  const nav = (bottom: boolean) => (
    <nav aria-label="Main" className="tq-noprint" style={bottom
      ? { display: "var(--bottom-nav)", position: "sticky", bottom: 0, zIndex: 10, flexShrink: 0, gap: 4, margin: "0 12px 14px", padding: 5, borderRadius: 999, background: "#0F205C", boxShadow: "0 14px 30px -14px rgba(8,17,51,.7)" }
      : { display: "var(--top-nav)", gap: 4, padding: 4, margin: "0 auto", borderRadius: 999, background: "rgba(255,255,255,.08)" }}>
      {TABS.map(([id, label]) => (
        <button key={id} type="button" className="tqb-tab" onClick={() => go(id)} aria-current={view === id ? "page" : undefined}
          style={bottom
            ? { flex: 1, minHeight: 46, border: 0, borderRadius: 999, background: view === id ? "#FFFFFF" : "transparent", color: view === id ? "#0F205C" : "#C9D3EA", font: "700 12px Montserrat, sans-serif" }
            : { padding: "10px 20px", border: 0, borderRadius: 999, background: view === id ? "#FFFFFF" : "transparent", color: view === id ? "#0F205C" : "#C9D3EA", font: "700 13px Montserrat, sans-serif" }}>{label}</button>
      ))}
    </nav>
  );

  return (
    <div style={{ position: "relative", boxSizing: "border-box", width: "100%", minHeight: "100dvh", display: "flex", flexDirection: "column", background: "#F5F3EF", color: "#1C2229", fontFamily: "Montserrat, system-ui, sans-serif" }}>
      <header className="tq-noprint" style={{ display: "flex", alignItems: "center", gap: 20, padding: "var(--head-pad)", background: "#0F205C", color: "#FFFFFF", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
          <span style={{ width: 40, height: 40, borderRadius: 12, background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center" }}><img src={MARK} alt="TMASI" style={{ height: 30, width: "auto" }} /></span>
          <span style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}><span style={{ fontFamily: FONT_BEBAS, fontSize: 26, letterSpacing: ".05em" }}>TMASI</span><span style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".12em", color: "#9FD8D9" }}>PARTNER QR</span></span>
        </div>
        {nav(false)}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <span aria-hidden="true" style={{ width: 36, height: 36, borderRadius: "50%", background: "#009A9C", color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", font: "700 14px Montserrat, sans-serif" }}>M</span>
          <button type="button" className="tqb-btn" onClick={() => void logout()} aria-label="Log out" style={{ display: "flex", alignItems: "center", gap: 7, height: 38, padding: "0 12px", border: "1px solid rgba(255,255,255,.22)", borderRadius: 10, background: "transparent", color: "#FFFFFF", font: "600 13px Montserrat, sans-serif" }}>
            <Icon d={IC.logout} />
            <span style={{ display: "var(--logout-text)" as "inline" }}>Log out</span>
          </button>
        </div>
      </header>

      <main className="tq-main" style={{ flex: 1, boxSizing: "border-box", width: "100%", maxWidth: 1400, margin: "0 auto", padding: "var(--main-pad)" }}>
        <div hidden={view !== "generate" || !!kit}>
          <Generate partners={partners} next={next} setPartners={setPartners} reload={reload} onPrint={(code, way) => setKit({ code, way })} />
        </div>
        {kit && <PrintKit partners={partners} code={kit.code} way={kit.way} onBack={() => setKit(null)} />}
        {!kit && view === "overview" && <Overview onNew={() => go("generate")} />}
        {!kit && view === "cases" && <Cases partners={partners} />}
        {!kit && view === "settings" && <Settings />}
      </main>

      {nav(true)}
    </div>
  );
}
