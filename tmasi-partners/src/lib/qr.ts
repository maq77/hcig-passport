// QR engine (research R7): qrcode-generator grid, error correction H, our own drawing so every module can move.
// Corner eyes stay square: rounded eyes failed a strict reader (24/24 pass with square eyes, 2026-11-22).
import qrcode from "qrcode-generator";
import jsQR from "jsqr";

export type Ink = "navy" | "teal" | "black";
export type Shape = "rounded" | "dots" | "square";

export const INKS: Record<Ink, { label: string; dot: string; eye: string }> = {
  navy: { label: "Navy", dot: "#0F205C", eye: "#00797B" },
  teal: { label: "Teal", dot: "#00676A", eye: "#0F205C" },
  black: { label: "Black", dot: "#1C2229", eye: "#1C2229" },
};
export const SHAPES: { id: Shape; label: string }[] = [
  { id: "rounded", label: "Rounded" },
  { id: "dots", label: "Dots" },
  { id: "square", label: "Square" },
];

export interface QrModule { r: number; c: number; x: number; y: number; delay: number }
export interface QrEye { r: number; c: number; x: number; y: number; delay: number; delay2: number }
export interface QrAlign { r: number; c: number; x: number; y: number; delay: number }
export interface QrModel {
  text: string;
  aligns: QrAlign[];   // 5x5 alignment patterns, drawn solid like the eyes so every reader locks on
  n: number;           // modules per side
  ink: string;         // module colour
  eyeInk: string;      // eye centre colour
  shape: Shape;
  ds: number;          // module size in % of the code box
  rad: string;         // css border-radius of a module
  modules: QrModule[]; // x, y in % (top-left), delay in ms
  es: number;          // eye size in %
  eyes: QrEye[];
  clear: number;       // half-size of the cleared centre, in modules
  logoPos: number;     // logo box top-left in %
  logoSize: number;    // logo box size in %
}

/** Build the module model. `base` shifts every animation delay (ms). Timings copy canvas board B. */
export function buildQr(text: string, ink: Ink = "navy", shape: Shape = "rounded", base = 0): QrModel {
  const q = qrcode(0, "H");
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  const c = (n - 1) / 2;
  const k = Math.floor(n * 0.12);
  const u = 100 / n;
  const ds = shape === "square" ? u * 1.03 : u * 0.86;
  const off = (u - ds) / 2;
  const alignCentres = alignmentCentres(n);
  const inAlign = (r: number, col: number) => alignCentres.some(([ar, ac]) => Math.abs(r - ar) <= 2 && Math.abs(col - ac) <= 2);
  const modules: QrModule[] = [];
  for (let r = 0; r < n; r++) {
    for (let col = 0; col < n; col++) {
      if (!q.isDark(r, col) || inFinder(r, col, n) || inCentre(r, col, c, k) || inAlign(r, col)) continue;
      const d = Math.hypot(r - c, col - c);
      modules.push({ r, c: col, x: col * u + off, y: r * u + off, delay: Math.round(base + 120 + d * 26 + ((r * 7 + col * 13) % 9) * 8) });
    }
  }
  const far = (n - 7) * u;
  const pair = INKS[ink] ?? INKS.navy;
  const aligns: QrAlign[] = alignCentres
    .filter(([ar, ac]) => !inCentre(ar, ac, c, k + 2))
    .map(([ar, ac]) => ({ r: ar - 2, c: ac - 2, x: (ac - 2) * u, y: (ar - 2) * u, delay: Math.round(base + 120 + Math.hypot(ar - c, ac - c) * 26) }));
  return {
    text, aligns, n, ink: pair.dot, eyeInk: pair.eye, shape,
    ds, rad: shape === "dots" ? "50%" : shape === "square" ? "0" : "30%",
    modules,
    es: 7 * u,
    eyes: [
      { r: 0, c: 0, x: 0, y: 0, delay: base + 60, delay2: base + 440 },
      { r: 0, c: n - 7, x: far, y: 0, delay: base + 150, delay2: base + 520 },
      { r: n - 7, c: 0, x: 0, y: far, delay: base + 240, delay2: base + 600 },
    ],
    clear: k,
    logoPos: (c - k) * u,
    logoSize: (2 * k + 1) * u,
  };
}

// Alignment pattern centre rows/columns per version (ISO/IEC 18004 table E.1), versions 1 to 20.
const ALIGN_TABLE: number[][] = [
  [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
  [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90],
];

function alignmentCentres(n: number): [number, number][] {
  const version = (n - 17) / 4;
  const pos = ALIGN_TABLE[version - 1] ?? [];
  const out: [number, number][] = [];
  const first = pos[0], last = pos[pos.length - 1];
  for (const r of pos) for (const c of pos) {
    if ((r === first && c === first) || (r === first && c === last) || (r === last && c === first)) continue;
    out.push([r, c]);
  }
  return out;
}

function inFinder(r: number, c: number, n: number): boolean {
  return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
}
function inCentre(r: number, c: number, mid: number, k: number): boolean {
  return Math.abs(r - mid) <= k && Math.abs(c - mid) <= k;
}

const QUIET = 4; // modules of white margin in files and rasters

/** SVG for download and print. `logoHref` is the TMASI mark as a data URL (embedded so the file stands alone). */
export function qrSvg(m: QrModel, logoHref?: string, logoAspect = 204 / 256): string {
  const size = m.n + QUIET * 2;
  const unit = m.ds / (100 / m.n); // module size in module units
  const off = (1 - unit) / 2;
  const rx = m.shape === "dots" ? unit / 2 : m.shape === "rounded" ? unit * 0.3 : 0;
  const parts: string[] = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="geometricPrecision">`);
  parts.push(`<rect width="${size}" height="${size}" fill="#FFFFFF"/>`);
  parts.push(`<g fill="${m.ink}">`);
  for (const mod of m.modules) {
    const x = QUIET + mod.c + off, y = QUIET + mod.r + off;
    parts.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(unit)}" height="${f(unit)}"${rx ? ` rx="${f(rx)}"` : ""}/>`);
  }
  parts.push(`</g>`);
  for (const e of m.eyes) {
    const x = QUIET + e.c, y = QUIET + e.r;
    parts.push(`<rect x="${x}" y="${y}" width="7" height="7" fill="${m.ink}"/>`);
    parts.push(`<rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#FFFFFF"/>`);
    parts.push(`<rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="${m.eyeInk}"/>`);
  }
  for (const a of m.aligns) {
    const x = QUIET + a.c, y = QUIET + a.r;
    parts.push(`<rect x="${x}" y="${y}" width="5" height="5" fill="${m.ink}"/>`);
    parts.push(`<rect x="${x + 1}" y="${y + 1}" width="3" height="3" fill="#FFFFFF"/>`);
    parts.push(`<rect x="${x + 2}" y="${y + 2}" width="1" height="1" fill="${m.ink}"/>`);
  }
  const mid = (m.n - 1) / 2;
  const lx = QUIET + mid - m.clear, ls = 2 * m.clear + 1;
  parts.push(`<rect x="${f(lx)}" y="${f(lx)}" width="${ls}" height="${ls}" rx="${f(ls * 0.24)}" fill="#FFFFFF"/>`);
  if (logoHref) {
    const h = ls * 0.86 * 0.97, w = h * logoAspect;
    parts.push(`<image href="${logoHref}" x="${f(lx + (ls - w) / 2)}" y="${f(lx + (ls - h) / 2)}" width="${f(w)}" height="${f(h)}" preserveAspectRatio="xMidYMid meet"/>`);
  }
  parts.push(`</svg>`);
  return parts.join("");
}

const f = (v: number) => Number(v.toFixed(4)).toString();

/** Pure raster of the code (no logo; the logo area is white). Used by unit tests and as a fallback check. */
export function rasterize(m: QrModel, px = 8): { data: Uint8ClampedArray; width: number; height: number } {
  const size = (m.n + QUIET * 2) * px;
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  const unit = (m.ds / (100 / m.n)) * px;
  const off = (px - unit) / 2;
  const rad = m.shape === "dots" ? unit / 2 : m.shape === "rounded" ? unit * 0.3 : 0;
  const ink = hex(m.ink), eye = hex(m.eyeInk), white: [number, number, number] = [255, 255, 255];
  const paint = (x0: number, y0: number, w: number, h: number, r: number, rgb: [number, number, number]) => {
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(size, Math.ceil(y0 + h)); y++) {
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(size, Math.ceil(x0 + w)); x++) {
        const cx = x + 0.5, cy = y + 0.5;
        if (cx < x0 || cx > x0 + w || cy < y0 || cy > y0 + h) continue;
        if (r > 0) {
          const dx = Math.max(x0 + r - cx, 0, cx - (x0 + w - r));
          const dy = Math.max(y0 + r - cy, 0, cy - (y0 + h - r));
          if (dx * dx + dy * dy > r * r) continue;
        }
        const i = (y * size + x) * 4;
        data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; data[i + 3] = 255;
      }
    }
  };
  for (const mod of m.modules) paint((QUIET + mod.c) * px + off, (QUIET + mod.r) * px + off, unit, unit, rad, ink);
  for (const e of m.eyes) {
    const x = (QUIET + e.c) * px, y = (QUIET + e.r) * px;
    paint(x, y, 7 * px, 7 * px, 0, ink);
    paint(x + px, y + px, 5 * px, 5 * px, 0, white);
    paint(x + 2 * px, y + 2 * px, 3 * px, 3 * px, 0, eye);
  }
  for (const a of m.aligns) {
    const x = (QUIET + a.c) * px, y = (QUIET + a.r) * px;
    paint(x, y, 5 * px, 5 * px, 0, ink);
    paint(x + px, y + px, 3 * px, 3 * px, 0, white);
    paint(x + 2 * px, y + 2 * px, px, px, 0, ink);
  }
  return { data, width: size, height: size };
}

function hex(h: string): [number, number, number] {
  const v = parseInt(h.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

/** True when the raster decodes back to exactly the model's text. */
export function decodes(img: { data: Uint8ClampedArray; width: number; height: number }, text: string): boolean {
  const r = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
  return !!r && r.data === text;
}

/* ---- Browser only: real raster of the real file, checked before any download (spec FR-005). ---- */

let markData: Promise<string> | null = null;
/** The TMASI mark as a data URL, fetched once from /qr/tmasi-mark.png. */
export function markDataUrl(): Promise<string> {
  markData ??= fetch(`${import.meta.env.BASE_URL}tmasi-mark.png`)
    .then((r) => r.blob())
    .then((b) => new Promise<string>((ok, bad) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = bad; fr.readAsDataURL(b); }));
  return markData;
}

export async function svgToCanvas(svg: string, size: number): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    const cv = document.createElement("canvas");
    cv.width = size; cv.height = size;
    const ctx = cv.getContext("2d")!;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, 0, 0, size, size);
    return cv;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Build the final SVG with the logo, raster it, decode it. Downloads stay disabled until this resolves true. */
export async function verifyQr(m: QrModel): Promise<{ ok: boolean; svg: string }> {
  const svg = qrSvg(m, await markDataUrl());
  for (const size of [512, 1024]) {
    const cv = await svgToCanvas(svg, size);
    const d = cv.getContext("2d")!.getImageData(0, 0, size, size);
    if (!decodes({ data: d.data, width: size, height: size }, m.text)) return { ok: false, svg };
  }
  return { ok: true, svg };
}

function save(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function downloadSvg(svg: string, fileBase: string) {
  save(new Blob([svg], { type: "image/svg+xml" }), `${fileBase}.svg`);
}

export async function downloadPng(svg: string, fileBase: string, size = 2048) {
  const cv = await svgToCanvas(svg, size);
  const blob = await new Promise<Blob>((ok, bad) => cv.toBlob((b) => (b ? ok(b) : bad(new Error("png"))), "image/png"));
  save(blob, `${fileBase}.png`);
}
