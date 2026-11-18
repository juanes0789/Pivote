import { beforeEach, describe, expect, it } from "vitest";
import type { SolveResponse } from "../api/client";
import { MAX_CONSTRAINTS, MAX_VARIABLES, initialState, useProblem } from "./problem";

const s = () => useProblem.getState();
const fakeResult = { status: "optimal" } as SolveResponse;

beforeEach(() => useProblem.setState(initialState()));

describe("useProblem", () => {
  it("addVariable agrega una columna vacía al objetivo y a cada restricción", () => {
    s().addVariable();
    expect(s().problem.objective).toEqual(["", "", ""]);
    s().problem.constraints.forEach((c) => expect(c.coefficients).toHaveLength(3));
  });

  it("removeVariable quita la columna en todas partes", () => {
    s().setObjective(0, "5");
    s().setObjective(1, "7");
    s().setCoef(0, 1, "9");
    s().removeVariable(0);
    expect(s().problem.objective).toEqual(["7"]);
    expect(s().problem.constraints[0].coefficients).toEqual(["9"]);
  });

  it("respeta los límites de 1 a 10", () => {
    for (let i = 0; i < 20; i++) s().addVariable();
    expect(s().problem.objective).toHaveLength(MAX_VARIABLES);
    for (let i = 0; i < 20; i++) s().addConstraint();
    expect(s().problem.constraints).toHaveLength(MAX_CONSTRAINTS);
    for (let i = 0; i < 20; i++) s().removeVariable(0);
    expect(s().problem.objective).toHaveLength(1);
    for (let i = 0; i < 20; i++) s().removeConstraint(0);
    expect(s().problem.constraints).toHaveLength(1);
  });

  it("editar después de resolver marca el resultado como desactualizado", () => {
    s().setResult(fakeResult);
    expect(s().stale).toBe(false);
    s().setRhs(0, "4");
    expect(s().stale).toBe(true);
  });

  it("editar un campo limpia su error", () => {
    s().setFieldErrors([{ path: ["constraints", 0, "rhs"], message: "mal" }]);
    expect(s().fieldErrors["constraints.0.rhs"]).toBe("mal");
    s().setRhs(0, "4");
    expect(s().fieldErrors["constraints.0.rhs"]).toBeUndefined();
  });

  it("loadProblem limpia resultado, desactualización y errores", () => {
    s().setResult(fakeResult);
    s().setRhs(0, "1");
    s().setFieldErrors([{ path: ["objective", 0], message: "x" }]);
    s().loadProblem({ sense: "min", objective: ["1"], constraints: [{ coefficients: ["1"], relation: ">=", rhs: "3" }] });
    expect(s().result).toBeNull();
    expect(s().stale).toBe(false);
    expect(s().fieldErrors).toEqual({});
    expect(s().editorOpen).toBe(true);
  });
});
