// Partner codes: shown upper case (P001), stored lower case by the server (research R6).

export type Way = "wa" | "web";

/** What the code field keeps while typing: upper case letters, digits and dashes, max 20. */
export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20);
}

export function isValidCode(code: string): boolean {
  return /^[A-Z0-9-]{1,20}$/.test(code);
}

/** Next automatic code after the existing ones: P001, P002 ... (grows past P999). */
export function nextCode(existing: string[]): string {
  let max = 0;
  for (const c of existing) {
    const m = /^P(\d+)$/i.exec(c);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return "P" + String(max + 1).padStart(3, "0");
}

/** tmasi.net/p/P001 or tmasi.net/p/P001/web (what the QR holds, without the scheme). */
export function smartLink(code: string, way: Way): string {
  return `tmasi.net/p/${code.toUpperCase()}${way === "web" ? "/web" : ""}`;
}

export function smartUrl(code: string, way: Way): string {
  return `https://${smartLink(code, way)}`;
}

/** Find "REF: P001" in a pasted WhatsApp message (same rule as the server's tq_ref_in_text). */
export function refInText(text: string): string {
  const m = /REF[\s:#-]*([A-Za-z0-9-]{2,20})/i.exec(text);
  return m ? normalizeCode(m[1]) : "";
}
