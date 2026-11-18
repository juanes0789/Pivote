import { describe, expect, it } from "vitest";
import { fmtFrac, fmtM } from "./format";

describe("fmtFrac", () => {
  it("fracciones con signo tipográfico", () => {
    expect(fmtFrac("-2/5", "frac")).toBe("−2/5");
    expect(fmtFrac("3", "frac")).toBe("3");
  });
  it("decimales hasta 4 cifras sin ceros sobrantes", () => {
    expect(fmtFrac("1/3", "dec")).toBe("0.3333");
    expect(fmtFrac("5/2", "dec")).toBe("2.5");
    expect(fmtFrac("-17/5", "dec")).toBe("−3.4");
    expect(fmtFrac("42", "dec")).toBe("42");
  });
});

describe("fmtM", () => {
  it("M simbólica primero", () => {
    expect(fmtM({ a: "4", b: "-3" }, "frac")).toBe("−3M + 4");
    expect(fmtM({ a: "0", b: "1" }, "frac")).toBe("M");
    expect(fmtM({ a: "-80", b: "0" }, "frac")).toBe("−80");
    expect(fmtM({ a: "0", b: "0" }, "frac")).toBe("0");
    expect(fmtM({ a: "-1", b: "-1" }, "frac")).toBe("−M − 1");
    expect(fmtM({ a: "1/2", b: "7/2" }, "frac")).toBe("(7/2)M + 1/2");
    expect(fmtM({ a: "1/5", b: "-5/4" }, "frac")).toBe("−(5/4)M + 1/5");
  });
});

import { subName } from "./format";

describe("subName", () => {
  it("convierte el índice en subíndice", () => {
    expect(subName("X1")).toBe("X₁");
    expect(subName("R10")).toBe("R₁₀");
  });
});

import { subText } from "./format";

describe("subText", () => {
  it("pone subíndices a los nombres de variables dentro de un texto", () => {
    expect(subText("Entra X2: sale S10 y R3, no XS1a")).toBe("Entra X₂: sale S₁₀ y R₃, no XS1a");
    expect(subText("F2 ← F2 / 3")).toBe("F2 ← F2 / 3");
    expect(subText("R0 ← R0 − M·F1")).toBe("R0 ← R0 − M·F1");
    expect(subText("Max (−Z) = −4X1 − X2; X1 + 2X2 ≤ 4")).toBe("Max (−Z) = −4X₁ − X₂; X₁ + 2X₂ ≤ 4");
  });
});

import { fmtRange } from "./format";

describe("fmtRange", () => {
  it("intervalos con infinito", () => {
    expect(fmtRange({ low: "6", high: "18" }, "frac")).toBe("[6, 18]");
    expect(fmtRange({ low: "2", high: null }, "frac")).toBe("[2, ∞)");
    expect(fmtRange({ low: null, high: "-3/2" }, "frac")).toBe("(−∞, −3/2]");
  });
});
