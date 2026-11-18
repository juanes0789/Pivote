import { describe, expect, it } from "vitest";
import { constraintLine, objectiveLine, validateNumber } from "./problemText";

describe("problemText", () => {
  it("objetivo en una línea", () => {
    expect(objectiveLine({ sense: "max", objective: ["50", "80"], constraints: [] })).toBe("Max Z = 50X₁ + 80X₂");
    expect(objectiveLine({ sense: "min", objective: ["4", "-1"], constraints: [] })).toBe("Min Z = 4X₁ − X₂");
  });
  it("restricción en una línea, omitiendo ceros", () => {
    expect(constraintLine({ coefficients: ["0", "1"], relation: "<=", rhs: "40" })).toBe("X₂ ≤ 40");
    expect(constraintLine({ coefficients: ["-1", "-2"], relation: ">=", rhs: "-4" })).toBe("−X₁ − 2X₂ ≥ −4");
    expect(constraintLine({ coefficients: ["1/2", "3"], relation: "=", rhs: "3" })).toBe("(1/2)X₁ + 3X₂ = 3");
  });
  it("valida números como el backend", () => {
    expect(validateNumber("3")).toBeNull();
    expect(validateNumber("-2/5")).toBeNull();
    expect(validateNumber("0.5")).toBeNull();
    expect(validateNumber("")).toMatch(/vacío/);
    expect(validateNumber("0,5")).toMatch(/punto decimal/);
    expect(validateNumber("abc")).toMatch(/no es un número/);
    expect(validateNumber("1/0")).toMatch(/cero/);
    expect(validateNumber("9".repeat(31))).toMatch(/demasiado largo/);
  });
});
