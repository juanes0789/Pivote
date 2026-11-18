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
    expect(fmtM({ a: "1/2", b: "7/2" }, "frac")).toBe("7/2M + 1/2");
  });
});
