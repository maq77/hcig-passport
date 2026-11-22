export function Toast({ text }: { text: string }) {
  if (!text) return null;
  return (
    <div role="status" className="tq-noprint" style={{ position: "fixed", left: "50%", bottom: "var(--toast-bottom)", transform: "translateX(-50%)", padding: "12px 18px", borderRadius: 12, background: "#0F205C", color: "#FFFFFF", fontSize: 13, fontWeight: 700, boxShadow: "0 16px 30px -14px rgba(8,17,51,.6)", whiteSpace: "nowrap", animation: "tqToast 260ms cubic-bezier(.2,.8,.2,1) both", zIndex: 50, maxWidth: "calc(100vw - 24px)", overflow: "hidden", textOverflow: "ellipsis" }}>
      {text}
    </div>
  );
}
