import { useMemo, useState } from "react";
import type { Partner } from "../lib/api";
import { smartLink, smartUrl, type Way } from "../lib/codes";
import { WA_NUMBER_DISPLAY, refLine } from "../lib/message";
import { buildQr } from "../lib/qr";
import { FONT_BEBAS, LOGO } from "../ui";
import { IC, Icon } from "../components/Icon";
import { QrArt } from "../components/QrArt";

const tone = (on: boolean) => ({ background: on ? "#0F205C" : "transparent", color: on ? "#FFFFFF" : "#54606E" });
const seg = { padding: "8px 14px", border: 0, borderRadius: 999, font: "700 12px Montserrat, sans-serif" } as const;
const cap = { margin: 0, fontSize: 12, fontWeight: 700, color: "#54606E" } as const;
const item = (d: number) => ({ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, animation: `tqpIn 500ms cubic-bezier(.2,.8,.2,1) ${d}ms both` }) as const;

export function PrintKit({ partners, code: start, way: startWay, onBack }: { partners: Partner[]; code: string; way: Way; onBack: () => void }) {
  const [code, setCode] = useState(start);
  const [way, setWay] = useState<Way>(startWay);
  const p = partners.find((x) => x.code === code) ?? partners[0];
  const model = useMemo(() => (p ? buildQr(smartUrl(p.code, way), p.ink, p.shape, 0) : null), [p, way]);
  if (!p || !model) return null;
  const path = smartLink(p.code, way);
  const label = `QR code for ${path}`;
  const qr = (inset: string) => <QrArt model={model} animate={false} inset={inset} label={label} />;

  return (
    <div className="tqp-page" style={{ boxSizing: "border-box", minHeight: "100%", padding: "28px 36px", background: "#E9ECEF", fontFamily: "Montserrat, system-ui, sans-serif", color: "#1C2229", borderRadius: 20 }}>
      <div className="tq-noprint" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <button type="button" className="tqp-btn tq-sq" onClick={onBack} aria-label="Back to card" style={{ width: 42, height: 42, border: 0, borderRadius: 12, background: "#FFFFFF", color: "#0F205C", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}><Icon d={IC.back} size={18} sw={2} /></button>
        <div role="group" aria-label="Partner" style={{ display: "flex", flexWrap: "wrap", padding: 4, background: "#FFFFFF", borderRadius: 999 }}>
          {partners.map((x) => (
            <button key={x.code} type="button" className="tqp-btn" aria-pressed={x.code === p.code} onClick={() => setCode(x.code)} style={{ ...seg, ...tone(x.code === p.code) }}>{x.code} · {x.name}</button>
          ))}
        </div>
        <div role="group" aria-label="Opens" style={{ display: "flex", padding: 4, background: "#FFFFFF", borderRadius: 999 }}>
          <button type="button" className="tqp-btn" aria-pressed={way === "wa"} onClick={() => setWay("wa")} style={{ ...seg, ...tone(way === "wa") }}>WhatsApp</button>
          <button type="button" className="tqp-btn" aria-pressed={way === "web"} onClick={() => setWay("web")} style={{ ...seg, ...tone(way === "web") }}>Website</button>
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, color: "#54606E" }}>{path}</span>
        <button type="button" className="tqp-btn" onClick={() => window.print()} style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, height: 42, padding: "0 18px", border: 0, borderRadius: 12, background: "#0F205C", color: "#FFFFFF", font: "700 13px Montserrat, sans-serif" }}>
          <Icon d={IC.print} size={17} />Print PDF
        </button>
      </div>

      <div className="tqp-wrap">
        <div className="tqp-items" style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "center", gap: 48, marginTop: 30 }}>
          <div className="tqp-item" style={item(0)}>
            <div className="tqp-a6" style={{ boxSizing: "border-box", background: "#FFFFFF", borderRadius: 10, boxShadow: "0 30px 50px -30px rgba(8,17,51,.5)", display: "flex", flexDirection: "column", alignItems: "center", overflow: "hidden" }}>
              <img src={LOGO} alt="TMASI" style={{ height: 64, width: "auto", marginTop: 30 }} />
              {/* The approved line speaks about WhatsApp, so it shows only on the WhatsApp card (no new words for the website card). */}
              <p style={{ margin: "22px 24px 0", minHeight: 66, fontFamily: FONT_BEBAS, fontSize: 32, lineHeight: 1.02, letterSpacing: ".02em", color: "#0F205C", textAlign: "center" }}>{way === "wa" ? "Scan to message TMASI on WhatsApp" : ""}</p>
              <div style={{ position: "relative", width: 228, height: 228, marginTop: 26 }}>{qr("0")}</div>
              <p style={{ margin: "14px 0 0", fontSize: 13, fontWeight: 800, letterSpacing: ".1em", color: "#00676A" }}>{refLine(p.code)}</p>
              <p style={{ margin: "2px 0 0", fontSize: 12, fontWeight: 600, color: "#54606E" }}>{p.name}</p>
              <div style={{ marginTop: "auto", alignSelf: "stretch", padding: 14, background: "#0F205C", color: "#FFFFFF", textAlign: "center", fontSize: 15, fontWeight: 700, letterSpacing: ".04em" }}>{WA_NUMBER_DISPLAY}</div>
            </div>
            <p className="tq-noprint" style={cap}>Table card · A6</p>
          </div>

          <div className="tqp-col" style={{ display: "flex", flexDirection: "column", gap: 48 }}>
            <div className="tqp-item tqp-sticker" style={item(120)}>
              <div style={{ width: 250, height: 250, borderRadius: "50%", background: "#FFFFFF", boxShadow: "0 24px 40px -26px rgba(8,17,51,.5), inset 0 0 0 8px #0F205C", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <div style={{ position: "relative", width: 138, height: 138 }}>{qr("0")}</div>
                <span style={{ fontFamily: FONT_BEBAS, fontSize: 24, letterSpacing: ".08em", color: "#0F205C", lineHeight: 1 }}>TMASI · {p.code}</span>
              </div>
              <p className="tq-noprint" style={cap}>Sticker · 60 mm</p>
            </div>

            <div className="tqp-item" style={item(240)}>
              <div className="tqp-card" style={{ boxSizing: "border-box", borderRadius: 12, background: "#FFFFFF", boxShadow: "0 24px 40px -26px rgba(8,17,51,.5)", display: "flex", overflow: "hidden" }}>
                <div style={{ flex: 1, padding: 24, display: "flex", flexDirection: "column" }}>
                  <img src={LOGO} alt="TMASI" style={{ height: 46, width: "auto", alignSelf: "flex-start" }} />
                  <span aria-hidden="true" style={{ width: 36, height: 4, marginTop: 14, borderRadius: 4, background: "#009A9C" }} />
                  <p style={{ margin: "auto 0 0", fontSize: 14, fontWeight: 700, color: "#0F205C" }}>{p.name}</p>
                  <p style={{ margin: "4px 0 0", fontSize: 12, fontWeight: 800, letterSpacing: ".1em", color: "#00676A" }}>{refLine(p.code)}</p>
                  <p style={{ margin: "10px 0 0", fontSize: 12, fontWeight: 600, color: "#54606E" }}>{WA_NUMBER_DISPLAY}</p>
                </div>
                <div style={{ width: 200, display: "flex", alignItems: "center", justifyContent: "center", background: "#F4F7FA" }}>
                  <div style={{ position: "relative", width: 148, height: 148, padding: 12, background: "#FFFFFF", borderRadius: 14, boxSizing: "content-box" }}>{qr("12px")}</div>
                </div>
              </div>
              <p className="tq-noprint" style={cap}>Business card · 85 x 55 mm</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
