import { useEffect, useMemo, useRef, useState } from "react";
import { ApiError, api, type Partner } from "../lib/api";
import { normalizeCode, smartLink, smartUrl, type Way } from "../lib/codes";
import { INKS, SHAPES, buildQr, downloadPng, downloadSvg, type Ink, type Shape } from "../lib/qr";
import { FONT_BEBAS, MARK, errText, fileBase, useToast, useVerify } from "../ui";
import { IC, Icon } from "../components/Icon";
import { PhonePreview, type PhoneMode } from "../components/PhonePreview";
import { PrinterSlot } from "../components/PrinterSlot";
import { QrArt } from "../components/QrArt";
import { WalletCard } from "../components/WalletCard";

type Phase = "idle" | "loading" | "ready";
const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const INK_ORDER: Ink[] = ["navy", "teal", "black"];
const lbl = { display: "block", fontSize: 12, fontWeight: 700, color: "#0F205C", marginBottom: 7 } as const;

export function Generate({ partners, next, setPartners, reload, onPrint }: {
  partners: Partner[]; next: string;
  setPartners: (fn: (p: Partner[]) => Partner[]) => void;
  reload: () => Promise<Partner[]>;
  onPrint: (code: string, way: Way) => void;
}) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [way, setWayState] = useState<Way>("wa");
  const [ink, setInk] = useState<Ink>("navy");
  const [shape, setShape] = useState<Shape>("rounded");
  const [phase, setPhase] = useState<Phase>("idle");
  const [cur, setCur] = useState("");
  const [flip, setFlip] = useState("");
  const [added, setAdded] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const [q, setQ] = useState("");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  const typed = normalizeCode(code);
  const web = way === "web";
  const nm = name.trim().toLowerCase();
  const byName = nm ? partners.find((p) => p.name.toLowerCase() === nm) ?? null : null;
  const usedBy = typed ? partners.find((p) => p.code === typed) ?? null : null;
  const clash = !!(usedBy && (!byName || byName.code !== usedBy.code) && cur !== typed);
  const curP = partners.find((p) => p.code === cur) ?? null;
  const busy = phase === "loading";
  const ready = phase === "ready" && !!curP;

  const model = useMemo(() => (ready && curP ? buildQr(smartUrl(curP.code, way), ink, shape, 0) : null), [ready, curP?.code, way, ink, shape]); // eslint-disable-line react-hooks/exhaustive-deps
  const check = useVerify(model);
  useEffect(() => { if (check.failed) toast("Scan check failed"); }, [check.failed]); // eslint-disable-line react-hooks/exhaustive-deps

  const path = curP ? smartLink(curP.code, way) : "";
  const rebuild = () => { setPhase("loading"); setCopied(false); later(() => setPhase("ready"), 520); };
  const reflip = () => { if (!flip) return; const f = flip; setFlip(""); later(() => setFlip(f), 420); };
  const flipTo = (c: string) => { setFlip(""); later(() => setFlip(c), 260); };

  const setWay = (w: Way) => {
    if (way === w) return;
    setWayState(w);
    if (phase === "ready") rebuild();
    reflip();
  };
  const setLook = (patch: { ink?: Ink; shape?: Shape }) => {
    const ni = patch.ink ?? ink, ns = patch.shape ?? shape;
    if (patch.ink) setInk(ni);
    if (patch.shape) setShape(ns);
    if (!cur) return;
    setPartners((ps) => ps.map((p) => (p.code === cur ? { ...p, ink: ni, shape: ns } : p)));
    api.setStyle(cur, ni, ns).catch((e) => toast(errText(e)));
    if (phase === "ready") rebuild();
    if (flip && flip === cur) reflip();
  };

  const generate = async () => {
    if (busy) return;
    const n = name.trim();
    if (!n) { setErr("Write the partner name."); return; }
    if (!(byName && (!typed || typed === byName.code)) && usedBy) { setErr(`${usedBy.code} is already used by ${usedBy.name}.`); return; }
    setErr(""); setAdded(""); setCopied(false);
    const before: Phase = phase;
    setPhase("loading");
    try {
      const [r] = await Promise.all([api.savePartner({ name: n, code: typed || undefined, ink, shape }), delay(900)]);
      await reload();
      setCur(r.partner.code); setCode(r.partner.code);
      setPhase("ready");
      setAdded(r.existed ? "" : r.partner.code);
    } catch (e) {
      setPhase(before === "ready" && cur ? "ready" : "idle");
      setErr(e instanceof ApiError && e.status === 400 ? "Write the partner name." : errText(e));
    }
  };

  const copy = () => {
    if (!curP) return;
    try { void navigator.clipboard?.writeText(smartUrl(curP.code, way)); } catch { /* clipboard blocked */ }
    setCopied(true);
    later(() => setCopied(false), 1800);
  };
  const png = () => { if (curP && check.ok) { void downloadPng(check.svg, fileBase(curP.code, way)); toast(`PNG downloaded · ${path}`); } };
  const svg = () => { if (curP && check.ok) { downloadSvg(check.svg, fileBase(curP.code, way)); toast(`SVG downloaded · ${path}`); } };

  const toggle = async (p: Partner) => {
    try {
      const r = await api.setActive(p.code, !p.active);
      setPartners((ps) => ps.map((x) => (x.code === p.code ? { ...x, active: r.partner.active } : x)));
      toast(`${p.code} ${p.active ? "paused" : "resumed"}`);
    } catch (e) { toast(errText(e)); }
  };

  let hint = `Leave empty for the next code (${next})`, hintColor = "#54606E", hintRole: "note" | "alert" = "note";
  if (byName) { hint = `Already a partner: ${byName.code}`; hintColor = "#007A7C"; }
  if (clash && usedBy) { hint = `${typed} is already used by ${usedBy.name}.`; hintColor = "#B42318"; hintRole = "alert"; }
  if (err) { hint = err; hintColor = "#B42318"; hintRole = "alert"; }

  const query = q.trim().toLowerCase();
  const shown = partners.filter((p) => !query || p.name.toLowerCase().includes(query) || p.code.toLowerCase().includes(query));
  const codeShown = curP && phase !== "idle" ? curP.code + (web ? "/web" : "") : typed || next;
  const phoneMode: PhoneMode = phase === "idle" ? "idle" : busy ? "loading" : ready ? (web ? "web" : "wa") : "idle";
  const seeLine = web ? `Scan, counted, tmasi.net opens. Sofia remembers ${curP ? curP.code : "the code"} for 90 days.` : "Scan, counted, WhatsApp opens with the code ready to send.";
  const wayStyle = (on: boolean) => ({ background: on ? "#FFFFFF" : "transparent", color: on ? "#0F205C" : "#6B7683", boxShadow: on ? "0 1px 3px rgba(15,32,92,.18)" : "none" });
  const dlBtn = { padding: "9px 2px", border: "1px solid #E8E4DC", borderRadius: 10, background: "#FFFFFF", color: "#0F205C", font: "700 12px Montserrat, sans-serif" } as const;

  return (
    <>
      <section aria-labelledby="tqb-new" style={{ background: "#FFFFFF", borderRadius: 26, padding: "var(--card-pad)", boxShadow: "0 1px 2px rgba(15,32,92,.05), 0 18px 40px -28px rgba(15,32,92,.35)", display: "grid", gridTemplateColumns: "var(--creator-cols)", gap: "var(--creator-gap)", alignItems: "start" }}>
        <div style={{ minWidth: 0 }}>
          <h1 id="tqb-new" style={{ margin: "0 0 4px", fontFamily: FONT_BEBAS, fontWeight: 400, fontSize: 34, letterSpacing: ".02em", color: "#0F205C", lineHeight: 1 }}>New partner</h1>
          <p style={{ margin: "0 0 18px", fontSize: 13, color: "#54606E" }}>tmasi.net/p/{codeShown}</p>
          <div style={{ display: "grid", gridTemplateColumns: "var(--field-cols)", gap: 14 }}>
            <div>
              <label htmlFor="tqb-name" style={lbl}>Partner name</label>
              <input id="tqb-name" className="tqb-in" type="text" autoComplete="off" value={name} onChange={(e) => { setName(e.target.value); setErr(""); }} style={{ boxSizing: "border-box", width: "100%", height: 50, padding: "0 14px", border: `1.5px solid ${err && !name.trim() ? "#D92D20" : "#E2E8F0"}`, borderRadius: 14, font: "500 15px Montserrat, sans-serif", background: "#FBFAF8" }} />
            </div>
            <div>
              <label htmlFor="tqb-code" style={lbl}>Partner code</label>
              <input id="tqb-code" className="tqb-in" type="text" autoComplete="off" value={code} placeholder={next} onChange={(e) => { setCode(normalizeCode(e.target.value)); setErr(""); }} style={{ boxSizing: "border-box", width: "100%", height: 50, padding: "0 14px", border: `1.5px solid ${clash ? "#D92D20" : "#E2E8F0"}`, borderRadius: 14, font: "700 15px Montserrat, sans-serif", letterSpacing: ".06em", color: "#0F205C", background: "#FBFAF8", textTransform: "uppercase" }} />
            </div>
          </div>
          <p role={hintRole === "alert" ? "alert" : undefined} style={{ margin: "8px 0 0", fontSize: 12, fontWeight: 600, color: hintColor }}>{hint}</p>

          <fieldset style={{ border: 0, padding: 0, margin: "16px 0 0", minWidth: 0 }}>
            <legend style={{ padding: 0, fontSize: 12, fontWeight: 700, color: "#0F205C", marginBottom: 7 }}>Opens</legend>
            <div style={{ display: "grid", gridTemplateColumns: "var(--way-cols)", gap: 6, padding: 4, background: "#F1EEE8", borderRadius: 14 }}>
              {([["wa", IC.msg, "TMASI Balkan WhatsApp"], ["web", IC.globe, "tmasi.net website"]] as const).map(([w, d, label]) => (
                <label key={w} className="tqb-way" style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, minHeight: 44, padding: "0 10px", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", textAlign: "center", ...wayStyle(way === w) }}>
                  <input type="radio" name="tqb-way" checked={way === w} onChange={() => setWay(w)} style={{ position: "absolute", opacity: 0, width: 1, height: 1 }} />
                  <Icon d={d} sw={1.9} />{label}
                </label>
              ))}
            </div>
          </fieldset>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 20, marginTop: 16 }}>
            <div>
              <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: "#0F205C" }}>Colour</p>
              <div style={{ display: "flex", gap: 8 }}>
                {INK_ORDER.map((k) => (
                  <button key={k} type="button" className="tqb-btn tq-sw" aria-label={INKS[k].label} aria-pressed={ink === k} onClick={() => setLook({ ink: k })} style={{ width: 36, height: 36, borderRadius: "50%", border: `3px solid ${ink === k ? "#9BD3D4" : "#FFFFFF"}`, background: INKS[k].dot, padding: 0, boxShadow: "0 0 0 1px #E2DED6" }} />
                ))}
              </div>
            </div>
            <div>
              <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: "#0F205C" }}>Shape</p>
              <div style={{ display: "flex", padding: 3, background: "#F1EEE8", borderRadius: 12 }}>
                {SHAPES.map((h) => (
                  <button key={h.id} type="button" className="tqb-btn" aria-pressed={shape === h.id} onClick={() => setLook({ shape: h.id })} style={{ minHeight: 36, padding: "0 13px", border: 0, borderRadius: 9, background: shape === h.id ? "#FFFFFF" : "transparent", color: shape === h.id ? "#0F205C" : "#6B7683", font: "700 12px Montserrat, sans-serif", boxShadow: shape === h.id ? "0 1px 3px rgba(15,32,92,.15)" : "none" }}>{h.label}</button>
                ))}
              </div>
            </div>
          </div>

          <button type="button" className="tqb-btn" onClick={generate} disabled={busy} style={{ marginTop: 22, width: "100%", height: 54, border: 0, borderRadius: 14, background: "#008486", color: "#FFFFFF", font: "700 15px Montserrat, sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, boxShadow: "0 12px 24px -14px rgba(0,132,134,.9)" }}>
            {busy ? <span aria-hidden="true" style={{ width: 17, height: 17, borderRadius: "50%", border: "2.5px solid rgba(255,255,255,.35)", borderTopColor: "#FFFFFF", animation: "tqSpin .8s linear infinite" }} /> : <Icon d={IC.qr} size={18} sw={2} />}
            Generate QR / link
          </button>
        </div>

        <div aria-label="QR" role="region" style={{ minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: 18, borderRadius: 22, background: "#FBFAF8", border: "1px solid #EFEBE4" }}>
          <div style={{ alignSelf: "stretch", display: "flex", alignItems: "center", gap: 8, minHeight: 30 }}>
            <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 700, color: "#0F205C", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{curP ? curP.name : "Preview"}</span>
            {curP && <span style={{ padding: "4px 10px", borderRadius: 999, background: "#E8F6F6", color: "#00676A", fontSize: 12, fontWeight: 800, letterSpacing: ".06em" }}>{curP.code}</span>}
          </div>
          <div style={{ position: "relative", width: "100%", maxWidth: "var(--qr-max)", aspectRatio: "1 / 1" }}>
            {phase === "idle" && (
              <div style={{ position: "absolute", inset: 0, border: "2px dashed #DCD6CC", borderRadius: 24, background: "repeating-linear-gradient(45deg, #FFFFFF 0 12px, #F8F6F2 12px 24px)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, textAlign: "center", padding: 20, boxSizing: "border-box" }}>
                <img src={MARK} alt="" style={{ width: 56, height: "auto", opacity: 0.9 }} />
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#54606E", maxWidth: 210 }}>Your partner&apos;s QR appears here 🚀</p>
              </div>
            )}
            {busy && (
              <div style={{ position: "absolute", inset: 0, borderRadius: 24, overflow: "hidden", background: "linear-gradient(110deg, #EFECE6 30%, #FBFAF8 50%, #EFECE6 70%)", backgroundSize: "200% 100%", animation: "tqShimmer 1.1s linear infinite" }}>
                <div style={{ position: "absolute", left: "10%", top: "10%", width: "22%", height: "22%", border: "9px solid #E4DFD6", boxSizing: "border-box" }} />
                <div style={{ position: "absolute", right: "10%", top: "10%", width: "22%", height: "22%", border: "9px solid #E4DFD6", boxSizing: "border-box" }} />
                <div style={{ position: "absolute", left: "10%", bottom: "10%", width: "22%", height: "22%", border: "9px solid #E4DFD6", boxSizing: "border-box" }} />
                <div aria-hidden="true" style={{ position: "absolute", left: "6%", right: "6%", height: 3, borderRadius: 3, background: "#009A9C", boxShadow: "0 0 18px 4px rgba(0,154,156,.45)", animation: "tqGhostScan 1.4s ease-in-out infinite" }} />
                <p role="status" style={{ position: "absolute", left: 0, right: 0, bottom: "6%", margin: 0, textAlign: "center", fontSize: 13, fontWeight: 700, color: "#00676A" }}>Building your QR</p>
              </div>
            )}
            {ready && model && (
              <div style={{ position: "absolute", inset: 0, background: "#FFFFFF", borderRadius: 24, boxShadow: "inset 0 0 0 1px #E8E4DC, 0 26px 50px -32px rgba(15,32,92,.45)" }}>
                <QrArt key={`${model.text}|${model.ink}|${model.shape}`} model={model} inset="9%" label={`QR code for ${path}`} />
                <span style={{ position: "absolute", top: 12, right: 12, padding: "5px 11px", borderRadius: 999, background: "#0F205C", color: "#FFFFFF", fontSize: 12, fontWeight: 700, animation: "tqRise 420ms cubic-bezier(.2,.8,.2,1) 1500ms both" }}>Ready 🎉</span>
              </div>
            )}
          </div>
          {ready && curP && (
            <div style={{ alignSelf: "stretch", display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 6px 6px 12px", border: "1px solid #E8E4DC", borderRadius: 12, background: "#FFFFFF", animation: "tqRise 420ms cubic-bezier(.2,.8,.2,1) 1560ms both" }}>
                <span data-testid="link-path" style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 700, color: "#0F205C", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{path}</span>
                <button type="button" className="tqb-btn" onClick={copy} style={{ padding: "8px 12px", border: 0, borderRadius: 9, background: copied ? "#17663F" : "#0F205C", color: "#FFFFFF", font: "700 12px Montserrat, sans-serif", flexShrink: 0 }}>{copied ? "Copied" : "Copy link"}</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6, animation: "tqRise 420ms cubic-bezier(.2,.8,.2,1) 1640ms both" }}>
                <button type="button" className="tqb-btn" onClick={png} disabled={!check.ok} style={dlBtn}>PNG</button>
                <button type="button" className="tqb-btn" onClick={svg} disabled={!check.ok} style={dlBtn}>SVG</button>
                <button type="button" className="tqb-btn" onClick={() => onPrint(curP.code, way)} style={dlBtn}>Print card</button>
              </div>
            </div>
          )}
        </div>

        <div aria-label="What the client sees" role="region" style={{ minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <PhonePreview key={`${phoneMode}|${curP?.code ?? ""}`} mode={phoneMode} code={curP?.code ?? ""} />
          <div style={{ textAlign: "center", maxWidth: 260 }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "#0F205C" }}>What the client sees</p>
            <p style={{ margin: "4px 0 0", fontSize: 12, lineHeight: 1.5, color: "#54606E" }}>{seeLine}</p>
          </div>
        </div>
      </section>

      <PrinterSlot busy={busy} />

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, margin: "22px 4px 14px" }}>
        <h2 style={{ margin: 0, fontFamily: FONT_BEBAS, fontWeight: 400, fontSize: 26, color: "#0F205C" }}>Partners · {partners.length}</h2>
        <label htmlFor="tqb-q" className="tqb-search" style={{ position: "relative", display: "flex", alignItems: "center", marginLeft: "auto", flex: "0 1 300px", minWidth: 200 }}>
          <span className="tq-sr">Search partners</span>
          <span style={{ position: "absolute", left: 13, display: "flex" }}><Icon d={IC.search} stroke="#6B7683" sw={2} /></span>
          <input id="tqb-q" className="tqb-in" type="search" value={q} onChange={(e) => setQ(e.target.value)} style={{ boxSizing: "border-box", width: "100%", height: 42, padding: "0 12px 0 38px", border: "1.5px solid #E2DED6", borderRadius: 999, font: "500 14px Montserrat, sans-serif", background: "#FFFFFF" }} />
        </label>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "var(--card-cols)", gap: 18 }}>
        {shown.map((p) => (
          <WalletCard key={p.code} p={p} way={way} flipped={flip === p.code} entering={added === p.code}
            onFlip={() => flipTo(p.code)} onUnflip={() => setFlip("")} onToggle={() => void toggle(p)} onWay={setWay} onPrint={() => onPrint(p.code, way)} />
        ))}
      </div>
    </>
  );
}
