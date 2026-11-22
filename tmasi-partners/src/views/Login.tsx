import { useState, type FormEvent } from "react";
import { ApiError, api } from "../lib/api";
import { FONT_BEBAS, MARK } from "../ui";
import { IC, Icon } from "../components/Icon";

export function Login({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [locked, setLocked] = useState(false);
  const [shake, setShake] = useState(0);

  const bad = !!msg;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (locked || busy || !pw) return;
    setBusy(true); setMsg("");
    try {
      await api.login(pw);
      onDone();
    } catch (er) {
      setPw("");
      setShake((n) => n + 1);
      if (er instanceof ApiError && er.status === 429) { setLocked(true); setMsg("Too many tries. Try again in 15 minutes."); }
      else if (er instanceof ApiError && er.status === 401) setMsg("Wrong password");
      else setMsg(er instanceof Error ? er.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ position: "relative", boxSizing: "border-box", width: "100%", minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: "var(--login-pad)", overflow: "hidden", background: "#0F205C", fontFamily: "Montserrat, system-ui, sans-serif", color: "#1C2229" }}>
      <span aria-hidden="true" style={{ position: "absolute", right: -140, top: -140, width: 460, height: 460, borderRadius: "50%", border: "64px solid rgba(255,255,255,.04)", animation: "tqlFloat 9s ease-in-out infinite" }} />
      <span aria-hidden="true" style={{ position: "absolute", left: -120, bottom: -160, width: 400, height: 400, borderRadius: "50%", border: "54px solid rgba(44,211,213,.06)", animation: "tqlFloat 11s ease-in-out 1s infinite" }} />
      <main style={{ position: "relative", width: "100%", maxWidth: 420, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, animation: "tqlIn 600ms cubic-bezier(.2,.8,.2,1) both" }}>
          <span style={{ width: 52, height: 52, borderRadius: 16, background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center" }}><img src={MARK} alt="TMASI" style={{ height: 38, width: "auto" }} /></span>
          <span style={{ display: "flex", flexDirection: "column", lineHeight: 1, color: "#FFFFFF" }}><span style={{ fontFamily: FONT_BEBAS, fontSize: 34, letterSpacing: ".05em" }}>TMASI</span><span style={{ fontSize: 12, fontWeight: 600, letterSpacing: ".14em", color: "#9FD8D9" }}>PARTNER QR</span></span>
        </div>
        <form onSubmit={submit} style={{ boxSizing: "border-box", width: "100%", padding: "var(--login-card-pad)", borderRadius: 26, background: "#FFFFFF", boxShadow: "0 40px 80px -40px rgba(0,0,0,.6)", display: "flex", flexDirection: "column", gap: 14, animation: shake ? `${shake % 2 ? "tqlShake" : "tqlShake2"} 420ms ease both` : "tqlIn 600ms cubic-bezier(.2,.8,.2,1) 120ms both" }}>
          <label htmlFor="tql-pw" style={{ fontSize: 13, fontWeight: 700, color: "#0F205C" }}>Password</label>
          <div style={{ position: "relative" }}>
            <input id="tql-pw" className="tql-in" type={show ? "text" : "password"} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} disabled={locked} aria-invalid={bad} aria-describedby="tql-msg" style={{ boxSizing: "border-box", width: "100%", height: 54, padding: "0 52px 0 16px", border: `1.5px solid ${bad ? "#D92D20" : "#E2E8F0"}`, borderRadius: 14, font: "600 16px Montserrat, sans-serif", letterSpacing: ".04em", color: "#0F205C", background: "#FBFAF8" }} />
            <button type="button" className="tql-btn" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} style={{ position: "absolute", right: 6, top: 6, width: 42, height: 42, border: 0, borderRadius: 10, background: "transparent", color: "#54606E", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
              <Icon d={show ? IC.eyeOff : IC.eye} size={20} />
            </button>
          </div>
          <p id="tql-msg" role={bad ? "alert" : "note"} style={{ margin: 0, minHeight: 18, fontSize: 13, fontWeight: 600, color: bad ? "#B42318" : "#54606E" }}>{msg}</p>
          <button type="submit" className="tql-btn" disabled={locked || busy || !pw} style={{ height: 54, border: 0, borderRadius: 14, background: "#008486", color: "#FFFFFF", font: "700 15px Montserrat, sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, boxShadow: "0 14px 26px -14px rgba(0,132,134,.9)" }}>
            {busy && <span aria-hidden="true" style={{ width: 18, height: 18, borderRadius: "50%", border: "2.5px solid rgba(255,255,255,.35)", borderTopColor: "#FFFFFF", animation: "tqSpin .8s linear infinite" }} />}
            Log in
          </button>
        </form>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "#9FAED6" }}>tmasi.net/qr</p>
      </main>
    </div>
  );
}
