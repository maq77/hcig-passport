import { useEffect, useState } from "react";
import { api, type Overview as Data } from "../lib/api";
import { FONT_BEBAS, errText, relTime, useToast } from "../ui";
import { IC, Icon } from "../components/Icon";

const card = { background: "#FFFFFF", border: "1px solid #ECE8E1", borderRadius: 16 } as const;
const sk = { background: "linear-gradient(110deg, #EFECE6 30%, #FBFAF8 50%, #EFECE6 70%)", backgroundSize: "200% 100%", animation: "tqShimmer 1.1s linear infinite" } as const;
const th = (pad: string) => ({ padding: pad, fontWeight: 700 }) as const;

const LABELS: [keyof Data["totals"], string, string][] = [
  ["wa", "WhatsApp scans", "#0F205C"], ["web", "Website scans", "#2CB5B7"], ["sofia", "Sofia cases", "#007AB5"],
  ["cases", "Recorded cases", "#009A9C"], ["treated", "Treated", "#17663F"],
];

function feedLook(f: Data["feed"][number]) {
  if (f.type === "case") return { icon: IC.msg, bg: "#E8F6F6", fg: "#00676A" };
  if (f.type === "stage") return { icon: IC.cases, bg: "#FFF6E5", fg: "#8A5A00" };
  if (f.way === "web") return { icon: IC.globe, bg: "#E8F0FA", fg: "#007AB5" };
  return { icon: IC.qr, bg: "#EEF1F8", fg: "#0F205C" };
}

export function Overview({ onNew }: { onNew: () => void }) {
  const toast = useToast();
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => {
    let live = true;
    api.overview(30).then((d) => { if (live) setData(d); }).catch((e) => toast(errText(e)));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totals = data?.totals;
  const series = data?.series ?? [];
  const tot = series.map((s) => s.wa + s.web);
  const mx = Math.max(1, ...tot);
  const bars = series.map((s, i) => {
    const t = tot[i];
    return { day: s.day, h: Math.round((t / mx) * 100), wa: t ? Math.round((s.wa / t) * 100) : 0, web: t ? Math.max(0, Math.round((s.web / t) * 100) - 3) : 0, delay: 200 + i * 18 };
  });
  const now = Date.now();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
        <h1 style={{ margin: 0, flex: 1, fontFamily: FONT_BEBAS, fontWeight: 400, fontSize: 38, color: "#0F205C", lineHeight: 1 }}>Overview</h1>
        <span style={{ padding: "9px 14px", border: "1px solid #E2DED6", borderRadius: 999, background: "#FFFFFF", fontSize: 12, fontWeight: 700, color: "#54606E" }}>Last 30 days</span>
        <button type="button" className="tqb-btn" onClick={onNew} style={{ display: "flex", alignItems: "center", gap: 8, height: 42, padding: "0 16px", border: 0, borderRadius: 12, background: "#008486", color: "#FFFFFF", font: "700 13px Montserrat, sans-serif" }}>
          <Icon d={IC.plus} sw={2.2} />New QR
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "var(--kpi-cols)", gap: 14 }}>
        {LABELS.map(([k, label, dot], i) => (
          <div key={k} style={{ ...card, padding: "16px 18px", animation: `tqRise 420ms cubic-bezier(.2,.8,.2,1) ${i * 70}ms both` }}>
            <p style={{ margin: 0, display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 700, color: "#54606E" }}><span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 2, background: dot }} />{label}</p>
            {totals ? <p style={{ margin: "8px 0 0", fontFamily: FONT_BEBAS, fontSize: 42, lineHeight: 1, color: "#0F205C" }}>{totals[k]}</p> : <div style={{ ...sk, height: 42, width: 64, borderRadius: 8, marginTop: 8 }} />}
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "var(--ov-cols)", gap: 16 }}>
        <div style={{ ...card, padding: "18px 20px", minWidth: 0 }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14, marginBottom: 16 }}>
            <p style={{ margin: 0, flex: 1, fontSize: 14, fontWeight: 700, color: "#0F205C" }}>Scans per day</p>
            <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, color: "#54606E" }}><span style={{ width: 10, height: 10, borderRadius: 3, background: "#0F205C" }} />WhatsApp</span>
            <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, color: "#54606E" }}><span style={{ width: 10, height: 10, borderRadius: 3, background: "#2CB5B7" }} />Website</span>
          </div>
          {data ? (
            <div role="img" aria-label="Scans per day, WhatsApp and website, last 30 days" style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 200 }}>
              {bars.map((b) => (
                <div key={b.day} style={{ flex: 1, height: `${b.h}%`, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 2, transformOrigin: "bottom", animation: `tqGrow 520ms cubic-bezier(.2,.8,.2,1) ${b.delay}ms both` }}>
                  <span style={{ display: "block", height: `${b.web}%`, borderRadius: "3px 3px 1px 1px", background: "#2CB5B7" }} />
                  <span style={{ display: "block", height: `${b.wa}%`, borderRadius: 1, background: "#0F205C" }} />
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 200 }}>
              {Array.from({ length: 30 }, (_, i) => <div key={i} style={{ ...sk, flex: 1, height: `${30 + ((i * 37) % 60)}%`, borderRadius: 3 }} />)}
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 11, fontWeight: 600, color: "#6B7683" }}><span>30 days ago</span><span>Today</span></div>
        </div>

        <div style={{ ...card, padding: "18px 20px", minWidth: 0 }}>
          <p style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#0F205C" }}>Latest activity</p>
          {data ? data.feed.map((f, i) => {
            const l = feedLook(f);
            return (
              <div key={i} style={{ display: "flex", gap: 12, padding: "10px 0", borderTop: "1px solid #F3F0EA" }}>
                <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: 10, background: l.bg, color: l.fg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon d={l.icon} sw={1.9} /></span>
                <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#0F205C" }}>{f.title}</span><span style={{ fontSize: 12, color: "#6B7683" }}>{f.sub} · {relTime(f.ts, now)}</span></span>
              </div>
            );
          }) : Array.from({ length: 5 }, (_, i) => (
            <div key={i} style={{ display: "flex", gap: 12, padding: "10px 0", borderTop: "1px solid #F3F0EA" }}>
              <div style={{ ...sk, width: 32, height: 32, borderRadius: 10, flexShrink: 0 }} />
              <div style={{ flex: 1 }}><div style={{ ...sk, height: 13, width: "60%", borderRadius: 4 }} /><div style={{ ...sk, height: 12, width: "40%", borderRadius: 4, marginTop: 6 }} /></div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ ...card, overflowX: "auto" }}>
        <p style={{ margin: 0, padding: "16px 20px 6px", fontSize: 14, fontWeight: 700, color: "#0F205C" }}>Partner ranking</p>
        <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr style={{ textAlign: "left", color: "#54606E", fontSize: 12 }}><th style={th("10px 20px")}>#</th><th style={th("10px 8px")}>Partner</th><th style={th("10px 8px")}>WhatsApp scans</th><th style={th("10px 8px")}>Website scans</th><th style={th("10px 8px")}>Cases</th><th style={th("10px 8px")}>Treated</th><th style={th("10px 20px")}>Scan to case</th></tr></thead>
          <tbody>
            {data ? data.ranking.map((r, i) => (
              <tr key={r.code} style={{ borderTop: "1px solid #F0EDE7" }}>
                <td style={{ padding: "12px 20px", fontWeight: 800, color: "#9AA4B2" }}>{i + 1}</td>
                <td style={{ padding: "12px 8px" }}><span style={{ fontWeight: 700, color: "#0F205C" }}>{r.name}</span> <span style={{ marginLeft: 6, padding: "2px 8px", borderRadius: 999, background: "#E8F6F6", color: "#00676A", fontSize: 11, fontWeight: 800 }}>{r.code}</span></td>
                <td style={{ padding: "12px 8px", fontWeight: 600 }}>{r.wa}</td>
                <td style={{ padding: "12px 8px", fontWeight: 600 }}>{r.web}</td>
                <td style={{ padding: "12px 8px", fontWeight: 800, color: "#0F205C" }}>{r.cases}</td>
                <td style={{ padding: "12px 8px", fontWeight: 600 }}>{r.treated}</td>
                <td style={{ padding: "12px 20px" }}><span style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ flex: "0 0 90px", height: 6, borderRadius: 6, background: "#F1EEE8", overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${Math.min(100, r.conv * 8)}%`, background: "#009A9C" }} /></span><span style={{ fontWeight: 700, color: "#54606E" }}>{r.conv}%</span></span></td>
              </tr>
            )) : Array.from({ length: 3 }, (_, i) => (
              <tr key={i} style={{ borderTop: "1px solid #F0EDE7" }}><td colSpan={7} style={{ padding: "12px 20px" }}><div style={{ ...sk, height: 18, borderRadius: 4 }} /></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
