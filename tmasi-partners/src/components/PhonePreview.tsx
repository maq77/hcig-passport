import { MSG_LINE1, WA_NUMBER_DISPLAY, refLine } from "../lib/message";
import { LOGO, MARK, SOFIA, FONT_BEBAS } from "../ui";

export type PhoneMode = "idle" | "loading" | "wa" | "web";

const fill = { position: "absolute", inset: 0, borderRadius: 31 } as const;

export function PhonePreview({ mode, code }: { mode: PhoneMode; code: string }) {
  const ref = refLine(code);
  return (
    <div style={{ width: "var(--phone-w)", height: "var(--phone-h)", boxSizing: "border-box", borderRadius: 40, border: "9px solid #0E1525", background: "#0E1525", boxShadow: "0 28px 56px -30px rgba(8,17,51,.6)", overflow: "hidden", position: "relative" }}>
      {mode === "idle" && (
        <div style={{ ...fill, background: "linear-gradient(180deg, #F5F3EF, #EAE6DE)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <img src={MARK} alt="" style={{ width: 42, opacity: 0.35 }} />
        </div>
      )}
      {mode === "loading" && <div style={{ ...fill, background: "linear-gradient(110deg, #EFECE6 30%, #FBFAF8 50%, #EFECE6 70%)", backgroundSize: "200% 100%", animation: "tqShimmer 1.1s linear infinite" }} />}
      {mode === "wa" && (
        <div style={{ ...fill, overflow: "hidden", display: "flex", flexDirection: "column", background: "#EFEAE2" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "30px 11px 9px", background: "#008069", color: "#FFFFFF" }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            <span style={{ width: 32, height: 32, borderRadius: "50%", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}><img src={MARK} alt="" style={{ height: 24, width: "auto" }} /></span>
            <span style={{ display: "flex", flexDirection: "column", gap: 1 }}><span style={{ fontSize: 13, fontWeight: 700 }}>{WA_NUMBER_DISPLAY}</span><span style={{ fontSize: 10, opacity: 0.85 }}>WhatsApp</span></span>
          </div>
          <div style={{ flex: 1, display: "flex", justifyContent: "center", padding: 12 }}><span style={{ alignSelf: "flex-start", padding: "4px 10px", borderRadius: 8, background: "#FFFFFF", color: "#54606E", fontSize: 10, fontWeight: 600, boxShadow: "0 1px 1px rgba(0,0,0,.08)" }}>Today</span></div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 7, padding: "8px 7px 16px" }}>
            <div style={{ flex: 1, background: "#FFFFFF", borderRadius: 18, padding: "9px 12px", fontSize: 12, lineHeight: 1.45, color: "#111B21", boxShadow: "0 1px 1px rgba(0,0,0,.08)", animation: "tqRise 360ms ease 1200ms both" }}>
              <span style={{ display: "block", fontWeight: 600, animation: `tqType 900ms steps(${MSG_LINE1.length}, end) 1450ms both` }}>{MSG_LINE1}</span>
              <span style={{ display: "block", fontWeight: 600, animation: `tqType 420ms steps(${ref.length}, end) 2400ms both` }}>{ref}</span>
            </div>
            <span aria-hidden="true" style={{ width: 38, height: 38, borderRadius: "50%", background: "#00A884", color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, animation: "tqPulse 1.4s ease-out 2800ms 2" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M3 20l18-8L3 4v6l12 2-12 2z" /></svg>
            </span>
          </div>
        </div>
      )}
      {mode === "web" && (
        <div style={{ ...fill, overflow: "hidden", display: "flex", flexDirection: "column", background: "#FFFFFF" }}>
          <div style={{ padding: "30px 10px 7px", background: "#F1F4F7" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 11px", borderRadius: 9, background: "#FFFFFF", fontSize: 11, fontWeight: 600, color: "#1C2229" }}>
              <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#54606E" strokeWidth="2"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>tmasi.net
            </div>
          </div>
          <div style={{ padding: "10px 12px", borderBottom: "1px solid #E2E8F0" }}><img src={LOGO} alt="TMASI" style={{ height: 22, width: "auto", display: "block" }} /></div>
          <div style={{ flex: 1, padding: "18px 14px", background: "linear-gradient(180deg, #FFFFFF, #EEF7F7)", animation: "tqRise 420ms ease 1200ms both" }}>
            <p style={{ margin: 0, fontFamily: FONT_BEBAS, fontSize: 26, lineHeight: 1.02, color: "#0F205C" }}>Your <span style={{ color: "#009A9C" }}>Trusted</span> Partner in Global Medical, Travel, and Tourism Assistance.</p>
          </div>
          <div style={{ position: "absolute", right: 10, bottom: 16, display: "flex", alignItems: "flex-end", gap: 7, animation: "tqRise 420ms ease 1800ms both" }}>
            <span style={{ maxWidth: 130, padding: "8px 10px", borderRadius: "13px 13px 4px 13px", background: "#FFFFFF", fontSize: 10, fontWeight: 600, color: "#0F205C", boxShadow: "0 8px 20px -10px rgba(15,32,92,.45)" }}>I’m Sofia. I can help you right now.</span>
            <img src={SOFIA} alt="" style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", border: "2px solid #FFFFFF", boxShadow: "0 6px 14px -6px rgba(15,32,92,.5)" }} />
          </div>
        </div>
      )}
    </div>
  );
}
