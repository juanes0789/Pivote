import { create } from "zustand";
import type { ConstraintIn, FieldError, ProblemIn, SolveResponse } from "../api/client";
import type { NumMode } from "../lib/format";

export const MAX_VARIABLES = 10;
export const MAX_CONSTRAINTS = 10;

export type Mode = "direct" | "steps";
type Relation = ConstraintIn["relation"];

type State = {
  problem: ProblemIn;
  mode: Mode;
  result: SolveResponse | null;
  /** El problema cambió después de resolver: el resultado ya no le corresponde. */
  stale: boolean;
  /** Errores por campo; la clave es la ruta unida por puntos, ej. "constraints.1.rhs". */
  fieldErrors: Record<string, string>;
  editorOpen: boolean;
  numMode: NumMode;
};

type Actions = {
  setSense: (s: ProblemIn["sense"]) => void;
  setObjective: (j: number, v: string) => void;
  setCoef: (i: number, j: number, v: string) => void;
  setRelation: (i: number, r: Relation) => void;
  setRhs: (i: number, v: string) => void;
  addVariable: () => void;
  removeVariable: (j: number) => void;
  addConstraint: () => void;
  removeConstraint: (i: number) => void;
  loadProblem: (p: ProblemIn) => void;
  setMode: (m: Mode) => void;
  setResult: (r: SolveResponse) => void;
  setFieldErrors: (errors: FieldError[]) => void;
  openEditor: () => void;
  closeEditor: () => void;
  setNumMode: (m: NumMode) => void;
};

const emptyConstraint = (n: number): ConstraintIn => ({
  coefficients: Array(n).fill(""),
  relation: "<=",
  rhs: "",
});

export const initialState = (): State => ({
  problem: { sense: "max", objective: ["", ""], constraints: [emptyConstraint(2), emptyConstraint(2)] },
  mode: "steps",
  result: null,
  stale: false,
  fieldErrors: {},
  editorOpen: true,
  numMode: "frac",
});

export const errorKey = (path: (string | number)[]) => path.join(".");

export const useProblem = create<State & Actions>()((set) => {
  /** Toda edición del problema pasa por aquí: marca el resultado como desactualizado y limpia errores. */
  const edit = (change: (p: ProblemIn) => ProblemIn, clearKeys: string[] | "all" = "all") =>
    set((s) => {
      let fieldErrors = s.fieldErrors;
      if (clearKeys === "all") fieldErrors = {};
      else if (clearKeys.length) {
        fieldErrors = { ...s.fieldErrors };
        clearKeys.forEach((k) => delete fieldErrors[k]);
      }
      return { problem: change(s.problem), stale: s.result !== null, fieldErrors };
    });

  const mapConstraint = (p: ProblemIn, i: number, f: (c: ConstraintIn) => ConstraintIn): ProblemIn => ({
    ...p,
    constraints: p.constraints.map((c, k) => (k === i ? f(c) : c)),
  });

  return {
    ...initialState(),
    setSense: (sense) => edit((p) => ({ ...p, sense }), []),
    setObjective: (j, v) =>
      edit((p) => ({ ...p, objective: p.objective.map((x, k) => (k === j ? v : x)) }), [
        errorKey(["objective", j]),
        "objective",
      ]),
    setCoef: (i, j, v) =>
      edit(
        (p) =>
          mapConstraint(p, i, (c) => ({ ...c, coefficients: c.coefficients.map((x, k) => (k === j ? v : x)) })),
        [errorKey(["constraints", i, "coefficients", j]), errorKey(["constraints", i, "coefficients"])],
      ),
    setRelation: (i, relation) => edit((p) => mapConstraint(p, i, (c) => ({ ...c, relation })), []),
    setRhs: (i, v) => edit((p) => mapConstraint(p, i, (c) => ({ ...c, rhs: v })), [errorKey(["constraints", i, "rhs"])]),
    addVariable: () =>
      edit((p) =>
        p.objective.length >= MAX_VARIABLES
          ? p
          : {
              ...p,
              objective: [...p.objective, ""],
              constraints: p.constraints.map((c) => ({ ...c, coefficients: [...c.coefficients, ""] })),
            },
      ),
    removeVariable: (j) =>
      edit((p) =>
        p.objective.length <= 1
          ? p
          : {
              ...p,
              objective: p.objective.filter((_, k) => k !== j),
              constraints: p.constraints.map((c) => ({
                ...c,
                coefficients: c.coefficients.filter((_, k) => k !== j),
              })),
            },
      ),
    addConstraint: () =>
      edit((p) =>
        p.constraints.length >= MAX_CONSTRAINTS
          ? p
          : { ...p, constraints: [...p.constraints, emptyConstraint(p.objective.length)] },
      ),
    removeConstraint: (i) =>
      edit((p) => (p.constraints.length <= 1 ? p : { ...p, constraints: p.constraints.filter((_, k) => k !== i) })),
    loadProblem: (problem) =>
      set({ problem: structuredClone(problem), result: null, stale: false, fieldErrors: {}, editorOpen: true }),
    setMode: (mode) => set((s) => ({ mode, stale: s.result !== null && s.result.steps === null && mode === "steps" ? true : s.stale })),
    setResult: (result) => set({ result, stale: false, fieldErrors: {}, editorOpen: false }),
    setFieldErrors: (errors) =>
      set({ fieldErrors: Object.fromEntries(errors.map((e) => [errorKey(e.path), e.message])) }),
    openEditor: () => set({ editorOpen: true }),
    closeEditor: () => set({ editorOpen: false }),
    setNumMode: (numMode) => set({ numMode }),
  };
});
