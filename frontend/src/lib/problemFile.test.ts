import { describe, expect, it } from "vitest";
import { parseProblemFile, serializeProblem } from "./problemFile";

const P = {
  sense: "min" as const,
  objective: ["4", "1"],
  constraints: [{ coefficients: ["3", "1"], relation: "=" as const, rhs: "3" }],
};

const err = (text: string) => {
  const r = parseProblemFile(text);
  return "error" in r ? r.error : null;
};

describe("problemFile", () => {
  it("ida y vuelta conserva el problema", () => {
    const text = serializeProblem(P);
    expect(JSON.parse(text).version).toBe(1);
    expect(parseProblemFile(text)).toEqual({ problem: P });
  });

  it("acepta números JSON y los convierte en texto", () => {
    const text = JSON.stringify({
      version: 1,
      problem: { sense: "max", objective: [3, 0.5], constraints: [{ coefficients: [1, 2], relation: "<=", rhs: 4 }] },
    });
    expect(parseProblemFile(text)).toEqual({
      problem: { sense: "max", objective: ["3", "0.5"], constraints: [{ coefficients: ["1", "2"], relation: "<=", rhs: "4" }] },
    });
  });

  it("rechaza archivos inválidos con mensajes claros", () => {
    expect(err("{no es json")).toBe("El archivo no es un JSON válido.");
    expect(err(JSON.stringify({ version: 1, problem: { sense: "max", constraints: [] } }))).toMatch(/objective/);
    expect(
      err(JSON.stringify({ problem: { ...P, constraints: [{ coefficients: ["1", "1"], relation: "<", rhs: "1" }] } })),
    ).toMatch(/relación/);
    expect(err(JSON.stringify({ problem: { ...P, objective: Array(11).fill("1") } }))).toMatch(/10 variables/);
    expect(
      err(JSON.stringify({ problem: { ...P, constraints: Array(11).fill(P.constraints[0]) } })),
    ).toMatch(/10 restricciones/);
    expect(
      err(JSON.stringify({ problem: { ...P, constraints: [{ coefficients: ["1"], relation: "=", rhs: "3" }] } })),
    ).toMatch(/coeficientes/);
    expect(err(JSON.stringify({ problem: { ...P, sense: "maximo" } }))).toMatch(/max/);
  });
});
