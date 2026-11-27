import { describe, expect, it } from "vitest";
import { landing } from "./data";
import { iterationScript, optimumScript, phaseAt, pointLabel, standardFormLines } from "./script";

const [s0, s1] = landing.solve.steps!;
const graph = landing.solve.graph!;
const cols = landing.solve.standard_form.columns.map((c) => c.name);

describe("iterationScript", () => {
  it("iteración 1: entra X₂, razón mínima 30, sale S₂, pivote 3", () => {
    const a = iterationScript(s0, cols);
    expect(a.entering).toBe("X₂");
    expect(a.enteringReason).toBe("Entra X2: su evaluador, −80, es el más negativo del renglón 0.");
    expect(a.ratios.map((r) => r.value)).toEqual(["100", "30", "40"]);
    expect(a.ratios.map((r) => r.isMin)).toEqual([false, true, false]);
    expect(a.ratios.map((r) => r.row)).toEqual(["S₁", "S₂", "S₃"]);
    expect([a.leaving, a.pivot]).toEqual(["S₂", "3"]);
    expect(a.leavingReason).toBe("Sale S2: tiene la menor razón, 90 ÷ 3 = 30.");
    expect(a.operations).toEqual(["F2 ← F2 / 3", "F1 ← F1 − (1)·F2", "F3 ← F3 − (1)·F2", "R0 ← R0 + (80)·F2"]);
  });
  it("iteración 2: S₃ no limita, pivote 5/3", () => {
    const b = iterationScript(s1, cols);
    expect(b.ratios.map((r) => r.value)).toEqual(["42", "90", null]);
    expect(b.ratios[2].note).toBe("coeficiente ≤ 0: no limita");
    expect(b.pivot).toBe("5/3");
    expect(b.entering).toBe("X₁");
  });
});

describe("pointLabel", () => {
  it("vértice y Z de cada paso", () => {
    expect(pointLabel(graph, 1)).toBe("(0, 30) · Z = 2400");
    expect(pointLabel(graph, 2)).toBe("(42, 16) · Z = 3380");
  });
});

describe("phaseAt", () => {
  it("al empezar no hay nada marcado", () => {
    expect(phaseAt(0, 4)).toEqual({ stage: 0, zoom: 0, move: 0, opsShown: 0, settled: false });
  });
  it("las marcas aparecen una por una", () => {
    expect(phaseAt(0.1, 4).stage).toBe(1);
    expect(phaseAt(0.2, 4).stage).toBe(2);
    expect(phaseAt(0.3, 4).stage).toBe(3);
    expect(phaseAt(0.4, 4)).toMatchObject({ stage: 4, zoom: 0 });
  });
  it("zoom, salto y operaciones", () => {
    expect(phaseAt(0.525, 4).zoom).toBeCloseTo(0.5);
    expect(phaseAt(0.725, 4)).toMatchObject({ zoom: 1, opsShown: 2 });
    expect(phaseAt(0.725, 4).move).toBeCloseTo(0.5);
    expect(phaseAt(0.85, 4)).toMatchObject({ move: 1, opsShown: 4, settled: true });
  });
  it("fuera de [0, 1] se recorta", () => {
    expect(phaseAt(1.7, 4)).toEqual(phaseAt(1, 4));
    expect(phaseAt(-0.3, 4)).toEqual(phaseAt(0, 4));
  });
});

describe("standardFormLines", () => {
  it("cada ≤ recibe su holgura", () => {
    expect(standardFormLines(landing.problem, landing.solve.standard_form)).toEqual([
      { left: "2X₁ + X₂", added: "+ S₁", rhs: "100" },
      { left: "X₁ + 3X₂", added: "+ S₂", rhs: "90" },
      { left: "X₂", added: "+ S₃", rhs: "40" },
    ]);
  });
});

describe("optimumScript", () => {
  it("solución, holgura no activa, redundante e interpretaciones", () => {
    const o = optimumScript(landing.solve);
    expect(o.message).toBe(landing.solve.message);
    expect(o.values).toBe("X₁ = 42 · X₂ = 16");
    expect(o.inactive).toEqual([{ name: "S₃", value: "24" }]);
    expect(o.redundant).toEqual(["R3"]);
    expect(o.interpretations).toHaveLength(3);
    expect(o.interpretations[0]).toContain("aumenta Z en 14");
    expect(o.z).toBe(3380);
  });
});
