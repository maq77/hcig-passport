import type { CSSProperties } from "react";
import type { QrModel } from "../lib/qr";
import { MARK } from "../ui";

const EASE = "cubic-bezier(.2,.8,.2,1)";
const POP = "cubic-bezier(.34,1.56,.64,1)";
const abs: CSSProperties = { position: "absolute" };

/** The QR drawn as the board does it: one div per module, so each can animate in. */
export function QrArt({ model: m, animate = true, inset, logoDelay = 900, scanDelay = 1080, label }: {
  model: QrModel; animate?: boolean; inset: string; logoDelay?: number; scanDelay?: number; label: string;
}) {
  const alignSize = (5 / m.n) * 100;
  return (
    <div role="img" aria-label={label} style={{ ...abs, inset }}>
      {m.modules.map((d) => (
        <div key={`${d.r}-${d.c}`} style={{ ...abs, left: `${d.x}%`, top: `${d.y}%`, width: `${m.ds}%`, height: `${m.ds}%`, borderRadius: m.rad, background: m.ink, animation: animate ? `tqDot 440ms ${EASE} ${d.delay}ms both` : undefined }} />
      ))}
      {m.aligns.map((a) => (
        <div key={`a${a.r}-${a.c}`} style={{ ...abs, left: `${a.x}%`, top: `${a.y}%`, width: `${alignSize}%`, height: `${alignSize}%`, animation: animate ? `tqDot 440ms ${EASE} ${a.delay}ms both` : undefined }}>
          <div style={{ ...abs, inset: 0, background: m.ink }} />
          <div style={{ ...abs, inset: "20%", background: "#FFFFFF" }} />
          <div style={{ ...abs, inset: "40%", background: m.ink }} />
        </div>
      ))}
      {m.eyes.map((e) => (
        <div key={`e${e.r}-${e.c}`} style={{ ...abs, left: `${e.x}%`, top: `${e.y}%`, width: `${m.es}%`, height: `${m.es}%`, animation: animate ? `tqEye 560ms ${EASE} ${e.delay}ms both` : undefined }}>
          <div style={{ ...abs, inset: 0, background: m.ink }} />
          <div style={{ ...abs, inset: "14.2857%", background: "#FFFFFF" }} />
          <div style={{ ...abs, inset: "28.5714%", background: m.eyeInk, animation: animate ? `tqEyeIn 420ms ${POP} ${e.delay2}ms both` : undefined }} />
        </div>
      ))}
      <div style={{ ...abs, left: `${m.logoPos}%`, top: `${m.logoPos}%`, width: `${m.logoSize}%`, height: `${m.logoSize}%`, boxSizing: "border-box", padding: "1.2%", background: "#FFFFFF", borderRadius: "24%", display: "flex", alignItems: "center", justifyContent: "center", animation: animate ? `tqLogo 600ms ${POP} ${logoDelay}ms both` : undefined }}>
        <img src={MARK} alt="" style={{ height: "86%", width: "auto" }} />
      </div>
      {animate && (
        <div aria-hidden="true" style={{ ...abs, left: "-6%", right: "-6%", height: "12%", pointerEvents: "none", background: "linear-gradient(180deg, rgba(0,154,156,0), rgba(0,154,156,.22) 70%, rgba(0,154,156,.85))", borderBottom: "2px solid #009A9C", animation: `tqScan 800ms ease-in-out ${scanDelay}ms both` }} />
      )}
    </div>
  );
}
