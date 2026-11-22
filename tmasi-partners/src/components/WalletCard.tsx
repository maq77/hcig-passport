import { useEffect, useMemo } from "react";
import type { Partner } from "../lib/api";
import { smartLink, smartUrl, type Way } from "../lib/codes";
import { buildQr, downloadPng, downloadSvg } from "../lib/qr";
import { FONT_BEBAS, MARK, fileBase, useToast, useVerify } from "../ui";
import { Icon, IC } from "./Icon";
import { QrArt } from "./QrArt";

const small = { padding: "9px 2px", border: "1px solid #E2E8F0", borderRadius: 10, background: "#FFFFFF", color: "#0F205C", font: "700 11px Montserrat, sans-serif" } as const;
const face = { position: "absolute", inset: 0, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" } as const;

export function WalletCard({ p, way, flipped, entering, onFlip, onUnflip, onToggle, onWay, onPrint }: {
  p: Partner; way: Way; flipped: boolean; entering: boolean;
  onFlip: () => void; onUnflip: () => void; onToggle: () => void; onWay: (w: Way) => void; onPrint: () => void;
}) {
  const toast = useToast();
  const path = smartLink(p.code, way);
  const model = useMemo(() => (flipped ? buildQr(smartUrl(p.code, way), p.ink, p.shape, 300) : null), [flipped, p.code, way, p.ink, p.shape]);
  const check = useVerify(model);
  useEffect(() => { if (check.failed) toast("Scan check failed"); }, [check.failed]); // eslint-disable-line react-hooks/exhaustive-deps
  const scans = p.wa + p.web;
  const mini = (on: boolean) => ({ flex: 1, padding: "7px 8px", border: 0, borderRadius: 999, background: on ? "#FFFFFF" : "transparent", color: on ? "#0F205C" : "#54606E", font: "700 12px Montserrat, sans-serif" }) as const;

  const copy = () => {
    try { void navigator.clipboard?.writeText(smartUrl(p.code, way)); } catch { /* clipboard blocked */ }
    toast(`Copied · ${path}`);
  };
  const png = () => { if (check.ok) { void downloadPng(check.svg, fileBase(p.code, way)); toast(`PNG downloaded · ${path}`); } };
  const svg = () => { if (check.ok) { downloadSvg(check.svg, fileBase(p.code, way)); toast(`SVG downloaded · ${path}`); } };

  return (
    <div className="tqb-card" style={{ perspective: 1400, height: "var(--card-h)", animation: entering ? "tqSlot 700ms cubic-bezier(.2,.8,.2,1) both" : "none" }}>
      <div className="tqb-flip" style={{ position: "relative", width: "100%", height: "100%", transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}>
        <button type="button" className="tqb-face" onClick={onFlip} aria-label={`Show QR for ${p.name}`} {...(flipped ? { inert: true } : {})}
          style={{ ...face, border: 0, borderRadius: 24, padding: 22, boxSizing: "border-box", background: p.active ? "#0F205C" : "#3B4654", color: "#FFFFFF", textAlign: "left", display: "flex", flexDirection: "column", cursor: "pointer", overflow: "hidden", fontFamily: "Montserrat, sans-serif", boxShadow: "0 24px 44px -28px rgba(8,17,51,.8)" }}>
          <span aria-hidden="true" style={{ position: "absolute", right: -60, top: -60, width: 200, height: 200, borderRadius: "50%", border: "28px solid rgba(255,255,255,.05)" }} />
          <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
            <span style={{ width: 44, height: 44, borderRadius: 14, background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center" }}><img src={MARK} alt="" style={{ height: 32, width: "auto" }} /></span>
            <span style={{ padding: "5px 11px", borderRadius: 999, background: p.active ? "rgba(44,211,213,.18)" : "rgba(255,255,255,.14)", color: p.active ? "#9FF0F1" : "#E2E8F0", fontSize: 11, fontWeight: 800, letterSpacing: ".06em" }}>{p.active ? "ACTIVE" : "PAUSED"}</span>
          </span>
          <span style={{ marginTop: 26, fontSize: 19, fontWeight: 700, lineHeight: 1.25 }}>{p.name}</span>
          <span style={{ marginTop: 18, fontSize: 11, fontWeight: 700, letterSpacing: ".14em", color: "#9FD8D9" }}>PARTNER CODE</span>
          <span style={{ fontFamily: FONT_BEBAS, fontSize: 72, lineHeight: 0.95, letterSpacing: ".04em" }}>{p.code}</span>
          <span style={{ marginTop: "auto", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,.14)", width: "100%" }}>
            <span><span style={{ display: "block", fontSize: 20, fontWeight: 800 }}>{scans}</span><span style={{ fontSize: 11, color: "#C9D3EA" }}>Scans</span></span>
            <span><span style={{ display: "block", fontSize: 20, fontWeight: 800 }}>{p.cases}</span><span style={{ fontSize: 11, color: "#C9D3EA" }}>Cases</span></span>
            <span><span style={{ display: "block", fontSize: 20, fontWeight: 800 }}>{p.treated}</span><span style={{ fontSize: 11, color: "#C9D3EA" }}>Treated</span></span>
          </span>
          <span style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 700, color: "#9FD8D9" }}><Icon d={IC.qr} sw={1.9} />QR</span>
        </button>

        <div {...(flipped ? {} : { inert: true })} style={{ ...face, transform: "rotateY(180deg)", borderRadius: 24, background: "#FFFFFF", boxShadow: "0 24px 44px -28px rgba(8,17,51,.6)", padding: 16, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ padding: "4px 10px", borderRadius: 999, background: "#E8F6F6", color: "#00676A", fontSize: 12, fontWeight: 800, letterSpacing: ".06em" }}>{p.code}</span>
            <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 700, color: "#0F205C", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</span>
            <button type="button" className="tqb-btn" onClick={onToggle} style={{ height: 34, padding: "0 10px", border: "1px solid #E2E8F0", borderRadius: 10, background: "#FFFFFF", color: "#54606E", font: "600 12px Montserrat, sans-serif" }}>{p.active ? "Pause" : "Resume"}</button>
            <button type="button" className="tqb-btn tq-sq" onClick={onUnflip} aria-label="Back to card" style={{ width: 34, height: 34, border: "1px solid #E2E8F0", borderRadius: 10, background: "#FFFFFF", color: "#54606E", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}><Icon d={IC.x} sw={2} /></button>
          </div>
          <div role="group" aria-label="Opens" style={{ display: "flex", padding: 3, background: "#F1F4F7", borderRadius: 999 }}>
            <button type="button" className="tqb-btn" aria-pressed={way === "wa"} onClick={() => onWay("wa")} style={mini(way === "wa")}>WhatsApp</button>
            <button type="button" className="tqb-btn" aria-pressed={way === "web"} onClick={() => onWay("web")} style={mini(way === "web")}>Website</button>
          </div>
          <div style={{ position: "relative", width: "100%", maxWidth: 236, aspectRatio: "1 / 1", alignSelf: "center" }}>
            {model && <QrArt key={`${model.text}|${model.ink}|${model.shape}`} model={model} inset="6%" logoDelay={1100} scanDelay={1280} label={`QR code for ${path}`} />}
          </div>
          <p style={{ margin: 0, textAlign: "center", fontSize: 13, fontWeight: 700, color: "#0F205C", animation: "tqRise 400ms ease 1500ms both" }}>{path} <span style={{ color: p.active ? "#17663F" : "#8A5A00" }}>· {p.active ? "Ready 🎉" : "Paused"}</span></p>
          <div style={{ marginTop: "auto", display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6, animation: "tqRise 400ms ease 1600ms both" }}>
            <button type="button" className="tqb-btn" onClick={copy} style={{ ...small, border: 0, background: "#0F205C", color: "#FFFFFF" }}>Copy link</button>
            <button type="button" className="tqb-btn" onClick={png} disabled={!check.ok} style={small}>PNG</button>
            <button type="button" className="tqb-btn" onClick={svg} disabled={!check.ok} style={small}>SVG</button>
            <button type="button" className="tqb-btn" onClick={onPrint} style={small}>Print card</button>
          </div>
        </div>
      </div>
    </div>
  );
}
