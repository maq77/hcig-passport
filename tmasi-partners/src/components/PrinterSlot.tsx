export function PrinterSlot({ busy }: { busy: boolean }) {
  return (
    <div aria-hidden="true" style={{ position: "relative", height: 12, margin: "26px 8px 0", borderRadius: 999, background: "#1C2229", boxShadow: "inset 0 3px 6px rgba(0,0,0,.5)", overflow: "hidden" }}>
      {busy && <span style={{ position: "absolute", top: 4, width: "30%", height: 4, borderRadius: 4, background: "linear-gradient(90deg, rgba(0,154,156,0), #2CD3D5, rgba(0,154,156,0))", animation: "tqSlotGlow .9s linear infinite" }} />}
    </div>
  );
}
