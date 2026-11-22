import { useState, type FormEvent } from "react";
import { ApiError, api } from "../lib/api";
import { WA_NUMBER_DISPLAY, MSG_LINE1, refLine } from "../lib/message";
import { FONT_BEBAS, useToast } from "../ui";

const box = { boxSizing: "border-box", width: "100%", height: 46, padding: "0 14px", border: "1.5px solid #E2E8F0", borderRadius: 12, font: "600 14px Montserrat, sans-serif", background: "#FBFAF8" } as const;
const lbl = { display: "block", fontSize: 13, fontWeight: 700, color: "#0F205C", marginBottom: 8 } as const;

export function Settings() {
  const toast = useToast();
  const [csv, setCsv] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const savePw = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setMsg("");
    try {
      await api.changePassword(cur, next);
      setCur(""); setNext(""); setPwOpen(false);
      toast("Password saved");
    } catch (er) {
      setMsg(er instanceof ApiError && er.status === 401 ? "Wrong password" : er instanceof Error ? er.message : "Something went wrong");
    } finally { setBusy(false); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 640 }}>
      <h1 style={{ margin: 0, fontFamily: FONT_BEBAS, fontWeight: 400, fontSize: 38, color: "#0F205C", lineHeight: 1 }}>Settings</h1>
      <div style={{ background: "#FFFFFF", borderRadius: 20, padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
        <div><label htmlFor="tqb-num" style={lbl}>TMASI Balkan WhatsApp</label><input id="tqb-num" className="tqb-in" type="tel" value={WA_NUMBER_DISPLAY} readOnly style={box} /></div>
        <div>
          <p style={{ margin: "0 0 8px", fontSize: 13, fontWeight: 700, color: "#0F205C" }}>WhatsApp message</p>
          <div style={{ padding: "12px 14px", borderRadius: 12, background: "#FBFAF8", border: "1.5px solid #E2E8F0", fontSize: 13, fontWeight: 600, lineHeight: 1.6 }}>{MSG_LINE1}<br />{refLine("P001")}</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button type="button" className="tqb-btn" aria-expanded={csv} onClick={() => setCsv((v) => !v)} style={{ padding: "11px 16px", border: 0, borderRadius: 12, background: "#0F205C", color: "#FFFFFF", font: "700 13px Montserrat, sans-serif" }}>Export CSV</button>
          <button type="button" className="tqb-btn" aria-expanded={pwOpen} onClick={() => setPwOpen((v) => !v)} style={{ padding: "11px 16px", border: "1px solid #E2E8F0", borderRadius: 12, background: "#FFFFFF", color: "#0F205C", font: "700 13px Montserrat, sans-serif" }}>Change password</button>
        </div>
        {csv && (
          <p style={{ margin: 0, display: "flex", flexWrap: "wrap", gap: 8, fontSize: 13, fontWeight: 700 }}>
            {(["partners", "scans", "cases"] as const).map((t, i) => (
              <span key={t}>{i > 0 && <span style={{ color: "#6B7683" }}>· </span>}<a href={api.exportUrl(t)} download>{t.charAt(0).toUpperCase() + t.slice(1)}</a></span>
            ))}
          </p>
        )}
        {pwOpen && (
          <form onSubmit={savePw} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div><label htmlFor="tqb-pw1" style={lbl}>Password</label><input id="tqb-pw1" className="tqb-in" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} style={box} /></div>
            <div><label htmlFor="tqb-pw2" style={lbl}>New password</label><input id="tqb-pw2" className="tqb-in" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} style={box} /></div>
            {msg && <p role="alert" style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#B42318" }}>{msg}</p>}
            <button type="submit" className="tqb-btn" disabled={busy || !cur || !next} style={{ alignSelf: "flex-start", padding: "11px 16px", border: 0, borderRadius: 12, background: "#008486", color: "#FFFFFF", font: "700 13px Montserrat, sans-serif" }}>Change password</button>
          </form>
        )}
      </div>
    </div>
  );
}
