import { useCallback, useEffect, useState } from "react";
import { api, STAGES, stageLabel, type CaseRow, type Partner, type Scan, type Stage } from "../lib/api";
import { refInText } from "../lib/codes";
import { FONT_BEBAS, errText, relTime, shortDate, useToast } from "../ui";

const field = { boxSizing: "border-box", width: "100%", border: "1.5px solid #E2E8F0", borderRadius: 12, font: "500 13px Montserrat, sans-serif", background: "#FBFAF8" } as const;
const lbl = { display: "block", fontSize: 12, fontWeight: 700, color: "#0F205C", marginBottom: 7 } as const;

export function Cases({ partners }: { partners: Partner[] }) {
  const toast = useToast();
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [recent, setRecent] = useState<Scan[]>([]);
  const [paste, setPaste] = useState("");
  const [cName, setCName] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [pick, setPick] = useState(-1);

  const loadCases = useCallback(() => api.cases().then((r) => setCases(r.cases)).catch((e) => toast(errText(e))), [toast]);
  useEffect(() => {
    void loadCases();
    api.recentScans(6).then((r) => setRecent(r.scans)).catch(() => setRecent([]));
  }, [loadCases]);

  const refCode = refInText(paste);
  const refP = refCode ? partners.find((p) => p.code === refCode) ?? null : null;
  const noRef = !!paste.trim() && !refP;
  const now = Date.now();

  const save = async () => {
    if (!cName.trim()) { toast("Write the client name."); return; }
    const partner = refP ? refP.code : pick >= 0 && recent[pick] ? recent[pick].code.toUpperCase() : "";
    try {
      const r = await api.saveCase({ name: cName.trim(), phone: cPhone.trim(), partner, paste });
      setPaste(""); setCName(""); setCPhone(""); setPick(-1);
      toast(`Case ${r.case.case_no} saved`);
      await loadCases();
    } catch (e) { toast(errText(e)); }
  };

  const move = async (c: CaseRow, stage: Stage) => {
    try {
      const r = await api.setStage(c.case_no, stage);
      setCases((cs) => cs.map((x) => (x.case_no === c.case_no ? r.case : x)));
      toast(`${c.case_no} moved to ${stageLabel(stage)}`);
    } catch (e) { toast(errText(e)); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <h1 style={{ margin: 0, fontFamily: FONT_BEBAS, fontWeight: 400, fontSize: 38, color: "#0F205C", lineHeight: 1 }}>Cases</h1>
      <div style={{ background: "#FFFFFF", borderRadius: 20, padding: 18, display: "grid", gridTemplateColumns: "var(--paste-cols)", gap: 12, alignItems: "end" }}>
        <div>
          <label htmlFor="tqb-paste" style={lbl}>Paste a WhatsApp message</label>
          <textarea id="tqb-paste" className="tqb-in" rows={2} value={paste} onChange={(e) => { setPaste(e.target.value); setPick(-1); }} style={{ ...field, padding: "10px 12px", font: "500 13px/1.5 Montserrat, sans-serif", resize: "vertical" }} />
        </div>
        <div><label htmlFor="tqb-cn" style={lbl}>Client name</label><input id="tqb-cn" className="tqb-in" type="text" value={cName} onChange={(e) => setCName(e.target.value)} style={{ ...field, height: 46, padding: "0 12px" }} /></div>
        <div><label htmlFor="tqb-cp" style={lbl}>Phone</label><input id="tqb-cp" className="tqb-in" type="tel" value={cPhone} onChange={(e) => setCPhone(e.target.value)} style={{ ...field, height: 46, padding: "0 12px" }} /></div>
        <button type="button" className="tqb-btn" onClick={() => void save()} style={{ height: 46, padding: "0 20px", border: 0, borderRadius: 12, background: "#008486", color: "#FFFFFF", font: "700 13px Montserrat, sans-serif", whiteSpace: "nowrap" }}>Save case</button>
      </div>
      {refP && <p style={{ margin: "-6px 0 0", fontSize: 13, fontWeight: 700, color: "#17663F" }}>Partner found: {refP.code} · {refP.name}</p>}
      {noRef && (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: -6 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#8A5A00" }}>No REF code: pick from recent scans</span>
          {recent.map((r, i) => (
            <button key={`${r.ts}-${i}`} type="button" className="tqb-btn" aria-pressed={pick === i} onClick={() => setPick(i)} style={{ padding: "7px 12px", border: `1.5px solid ${pick === i ? "#009A9C" : "#E2E8F0"}`, borderRadius: 999, background: pick === i ? "#F2FAFA" : "#FFFFFF", font: "600 12px Montserrat, sans-serif", color: "#1C2229" }}>
              {r.code.toUpperCase()} · {r.device} · {relTime(r.ts, now)}
            </button>
          ))}
        </div>
      )}
      <div style={{ position: "relative", display: "flex", gap: 12, overflowX: "auto", paddingBottom: 8 }}>
        {STAGES.map((st) => {
          const items = cases.filter((c) => c.stage === st);
          return (
            <div key={st} style={{ flex: "0 0 var(--col-w)", background: "#EDEAE4", borderRadius: 18, padding: 10, boxSizing: "border-box" }}>
              <p style={{ margin: "4px 6px 10px", display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 800, color: "#0F205C", letterSpacing: ".04em" }}><span>{stageLabel(st)}</span><span style={{ color: "#6B7683" }}>{items.length}</span></p>
              {items.map((c) => (
                <div key={c.case_no} style={{ background: "#FFFFFF", borderRadius: 14, padding: 12, marginBottom: 8, boxShadow: "0 1px 2px rgba(15,32,92,.06)" }}>
                  <p style={{ margin: 0, display: "flex", justifyContent: "space-between", gap: 6, fontSize: 11, fontWeight: 800, color: "#6B7683" }}><span>{c.case_no}</span><span style={{ color: c.partner ? "#00676A" : "#6B7683" }}>{c.partner ? c.partner.toUpperCase() : "Direct"}</span></p>
                  <p style={{ margin: "6px 0 2px", fontSize: 13, fontWeight: 700, color: "#0F205C" }}>{c.name}</p>
                  <p style={{ margin: "0 0 8px", fontSize: 11, color: "#6B7683" }}>{c.source === "sofia" ? "Sofia" : "WhatsApp"} · {shortDate(c.created_at)}</p>
                  <label className="tq-sr" htmlFor={`tqb-st-${c.case_no}`}>Stage</label>
                  <select id={`tqb-st-${c.case_no}`} className="tqb-in" value={c.stage} onChange={(e) => void move(c, e.target.value as Stage)} style={{ width: "100%", height: 32, padding: "0 6px", border: "1.5px solid #E2E8F0", borderRadius: 8, font: "700 11px Montserrat, sans-serif", color: "#0F205C", background: "#FBFAF8" }}>
                    {STAGES.map((s) => <option key={s} value={s}>{stageLabel(s)}</option>)}
                  </select>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
