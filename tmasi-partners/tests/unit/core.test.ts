import { describe, expect, it } from "vitest";
import { buildQr, decodes, rasterize, qrSvg, type Ink, type Shape } from "../../src/lib/qr";
import { isValidCode, nextCode, normalizeCode, refInText, smartLink, smartUrl } from "../../src/lib/codes";
import { waText } from "../../src/lib/message";

describe("codes", () => {
  it("normalises what is typed", () => {
    expect(normalizeCode(" hotel_budva 01 ")).toBe("HOTELBUDVA01");
    expect(normalizeCode("p-001!")).toBe("P-001");
    expect(normalizeCode("x".repeat(30))).toHaveLength(20);
  });
  it("validates codes", () => {
    expect(isValidCode("P001")).toBe(true);
    expect(isValidCode("")).toBe(false);
    expect(isValidCode("p001")).toBe(false);
  });
  it("gives the next automatic code", () => {
    expect(nextCode([])).toBe("P001");
    expect(nextCode(["P001", "P002", "HOTEL-1"])).toBe("P003");
    expect(nextCode(["P999"])).toBe("P1000");
  });
  it("builds the smart link", () => {
    expect(smartLink("p001", "wa")).toBe("tmasi.net/p/P001");
    expect(smartUrl("P001", "web")).toBe("https://tmasi.net/p/P001/web");
  });
  it("finds REF in a pasted message", () => {
    expect(refInText("Hello\nREF: P001\nthanks")).toBe("P001");
    expect(refInText("ref#hotel-budva-01")).toBe("HOTEL-BUDVA-01");
    expect(refInText("no code here")).toBe("");
  });
});

describe("message", () => {
  it("is exactly the approved two lines", () => {
    expect(waText("p001")).toBe("TMASI MEDICAL ASSISTANCE REQUEST\nREF: P001");
  });
});

describe("qr", () => {
  const texts = ["https://tmasi.net/p/P001", "https://tmasi.net/p/P001/web", "https://tmasi.net/p/HOTEL-BUDVA-0001-AB/web"];
  const inks: Ink[] = ["navy", "teal", "black"];
  const shapes: Shape[] = ["rounded", "dots", "square"];
  for (const text of texts) {
    for (const ink of inks) {
      for (const shape of shapes) {
        it(`decodes ${text.slice(19)} ${ink} ${shape} at screen and print size`, () => {
          const m = buildQr(text, ink, shape);
          expect(decodes(rasterize(m, 4), text)).toBe(true);
          expect(decodes(rasterize(m, 12), text)).toBe(true);
        });
      }
    }
  }
  it("keeps corner eyes square and clears the centre for the logo", () => {
    const m = buildQr(texts[0]);
    expect(m.eyes).toHaveLength(3);
    const svg = qrSvg(m);
    expect(svg).toContain('width="7" height="7"');
    expect(m.modules.every((x) => Math.abs(x.r - (m.n - 1) / 2) > m.clear || Math.abs(x.c - (m.n - 1) / 2) > m.clear)).toBe(true);
  });
  it("animation delays follow the board (centre first)", () => {
    const m = buildQr(texts[0]);
    const mid = (m.n - 1) / 2;
    const near = m.modules.reduce((a, b) => (Math.hypot(a.r - mid, a.c - mid) < Math.hypot(b.r - mid, b.c - mid) ? a : b));
    const far = m.modules.reduce((a, b) => (Math.hypot(a.r - mid, a.c - mid) > Math.hypot(b.r - mid, b.c - mid) ? a : b));
    expect(near.delay).toBeLessThan(far.delay);
    expect(m.eyes.map((e) => e.delay)).toEqual([60, 150, 240]);
  });
});
