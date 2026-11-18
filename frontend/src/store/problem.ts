import { create } from "zustand";
import type { ConstraintIn, FieldError, ProblemIn, SolveResponse } from "../api/client";
import type { NumMode } from "../lib/format";

export const MAX_VARIABLES = 10;
export const MAX_CONSTRAINTS = 10;

export type Mode = "direct" | "steps";
export type Method = "big_m" | "revised" | "both";
type Relation = ConstraintIn["relation"];

type State = {
  problem: ProblemIn;
  mode: Mode;
  method: Method;
  result: SolveResponse | null;
  /** Copia del problema y el modo que produjeron `result` (para no mezclar resultado viejo con problema nuevo). */
  solvedProblem: ProblemIn | null;
  solvedMode: Mode | null;
  solvedMethod: Method | null;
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
  setMethod: (m: Method) => void;
  setResult: (r: SolveResponse, solvedProblem: ProblemIn, solvedMode: Mode, solvedMethod: Method) => void;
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
  method: "big_m",
  result: null,
  solvedProblem: null,
  solvedMode: null,
  solvedMethod: null,
  fieldErrors: {},
  editorOpen: true,
  numMode: "frac",
});

export const errorKey = (path: (string | number)[]) => path.join(".");

/** El resultado ya no corresponde al problema, al método o al modo que se ve en pantalla. */
export function isStale(
  s: Pick<State, "result" | "problem" | "mode" | "method" | "solvedProblem" | "solvedMode" | "solvedMethod">,
): boolean {
  if (!s.result || !s.solvedProblem) return false;
  if (JSON.stringify(s.problem) !== JSON.stringify(s.solvedProblem)) return true;
  if (s.solvedMethod !== null && s.method !== s.solvedMethod) return true;
  return s.mode === "steps" && s.solvedMode === "direct";
}

export const useProblem = create<State & Actions>()((set) => {
  /** Toda edición del problema pasa por aquí y limpia los errores de los campos tocados. */
  const edit = (change: (p: ProblemIn) => ProblemIn, clearKeys: string[] | "all" = "all") =>
    set((s) => {
      let fieldErrors = s.fieldErrors;
      if (clearKeys === "all") fieldErrors = {};
      else if (clearKeys.length) {
        fieldErrors = { ...s.fieldErrors };
        clearKeys.forEach((k) => delete fieldErrors[k]);
      }
      return { problem: change(s.problem), fieldErrors };
    });

  const mapConstraint = (p: ProblemIn, i: number, f: (c: ConstraintIn) => ConstraintIn): ProblemIn => ({
    ...p,
    constraints: p.constraints.map((c, k) => (k === i ? f(c) : c)),
  });

  return {
    ...initialState(),
    setSense: (sense) => edit((p) => ({ ...p, sense }), []),
    setObjective: (j, v) =>
      edit(
        (p) => ({ ...p, objective: p.objective.map((x, k) => (k === j ? v : x)) }),
        [errorKey(["objective", j]), "objective"],
      ),
    setCoef: (i, j, v) =>
      edit(
        (p) => mapConstraint(p, i, (c) => ({ ...c, coefficients: c.coefficients.map((x, k) => (k === j ? v : x)) })),
        [errorKey(["constraints", i, "coefficients", j]), errorKey(["constraints", i, "coefficients"])],
      ),
    setRelation: (i, relation) => edit((p) => mapConstraint(p, i, (c) => ({ ...c, relation })), []),
    setRhs: (i, v) =>
      edit((p) => mapConstraint(p, i, (c) => ({ ...c, rhs: v })), [errorKey(["constraints", i, "rhs"])]),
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
      set({
        problem: structuredClone(problem),
        result: null,
        solvedProblem: null,
        solvedMode: null,
        solvedMethod: null,
        fieldErrors: {},
        editorOpen: true,
      }),
    setMode: (mode) => set({ mode }),
    setMethod: (method) => set({ method }),
    setResult: (result, solvedProblem, solvedMode, solvedMethod) =>
      set({
        result,
        solvedProblem: structuredClone(solvedProblem),
        solvedMode,
        solvedMethod,
        fieldErrors: {},
        editorOpen: false,
      }),
    setFieldErrors: (errors) =>
      set({ fieldErrors: Object.fromEntries(errors.map((e) => [errorKey(e.path), e.message])) }),
    openEditor: () => set({ editorOpen: true }),
    closeEditor: () => set({ editorOpen: false }),
    setNumMode: (numMode) => set({ numMode }),
  };
});
