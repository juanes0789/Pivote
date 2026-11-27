/**
 * Guion de la landing: todo lo que se ve se calcula aquí a partir de la respuesta del solver.
 * Son funciones puras (sin React ni animación) para poder probarlas y explicarlas.
 */
import type { ProblemIn, SolveResponse, StepOut } from "../../api/client";
import type { components } from "../../api/schema";
import { fmtFrac, subName } from "../../lib/format";
import { expr } from "../../lib/problemText";

type GraphOut = components["schemas"]["GraphOut"];
type StandardFormOut = components["schemas"]["StandardFormOut"];

const f = (s: string) => fmtFrac(s, "frac");

export type IterationScript = {
  entering: string;
  enteringReason: string;
  ratios: { row: string; value: string | null; isMin: boolean; note: string }[];
  leaving: string;
  leavingReason: string;
  pivot: string;
  operations: string[];
};

/** Textos de una iteración: quién entra, la prueba de la razón, quién sale, el pivote y las operaciones de fila. */
export function iterationScript(step: StepOut, columns: string[]): IterationScript {
  const enter = step.entering ?? 0;
  const leave = step.leaving_row ?? 0;
  return {
    entering: subName(columns[enter] ?? ""),
    enteringReason: step.entering_reason ?? "",
    ratios: (step.ratios ?? []).map((r) => ({
      row: subName(step.basis[r.row]),
      value: r.eligible && r.value !== null ? f(r.value) : null,
      isMin: r.row === leave,
      note: r.note,
    })),
    leaving: subName(step.basis[leave]),
    leavingReason: step.leaving_reason ?? "",
    pivot: step.pivot === null ? "" : f(step.pivot),
    operations: step.operations.map((o) => o.label),
  };
}

/** "(0, 30) · Z = 2400": el vértice al que llega el paso `step` y su valor de Z. */
export function pointLabel(graph: GraphOut, step: number): string {
  const p = graph.path.find((q) => q.step === step);
  if (!p) return "";
  const v = graph.vertices.find((q) => q.x === p.x && q.y === p.y);
  return `(${f(p.x)}, ${f(p.y)})${v ? ` · Z = ${f(v.z)}` : ""}`;
}

export type Phase = { stage: 0 | 1 | 2 | 3 | 4; zoom: number; move: number; opsShown: number; settled: boolean };

const clamp = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Qué se ve en una escena de iteración según cuánto se ha bajado dentro de ella (p entre 0 y 1):
 * - 0 a 0.38: las marcas aparecen una por una (entra, razones, sale, pivote); 0.38 a 0.45 pausa para leer.
 * - 0.45 a 0.60: zoom hacia el pivote.
 * - 0.60 a 0.85: el punto salta al nuevo vértice y se escriben las operaciones de fila.
 * - desde 0.85: tablero nuevo y gráfico lado a lado.
 */
export function phaseAt(p: number, nOps: number): Phase {
  const t = clamp(p);
  const stage = t < 0.08 ? 0 : t < 0.18 ? 1 : t < 0.28 ? 2 : t < 0.38 ? 3 : 4;
  const move = clamp((t - 0.6) / 0.25);
  return {
    stage,
    zoom: clamp((t - 0.45) / 0.15),
    move,
    opsShown: Math.min(nOps, Math.ceil(move * nOps)),
    settled: t >= 0.85,
  };
}

/** Cada restricción con la variable que la forma estándar le agrega ("+ S₁"). */
export function standardFormLines(
  problem: ProblemIn,
  sf: StandardFormOut,
): { left: string; added: string; rhs: string }[] {
  return problem.constraints.map((c, i) => ({
    left: expr(c.coefficients),
    added: sf.columns
      .filter((col) => col.constraint === i)
      .map((col) => `+ ${subName(col.name)}`)
      .join(" "),
    rhs: f(c.rhs),
  }));
}

/** Textos de la escena del óptimo. */
export function optimumScript(solve: SolveResponse): {
  message: string;
  values: string;
  inactive: { name: string; value: string }[];
  redundant: string[];
  interpretations: string[];
  z: number;
} {
  const z = solve.solution.z ?? "0";
  const [n, d] = z.split("/");
  return {
    message: solve.message,
    values: solve.solution.variables.map((v) => `${subName(v.name)} = ${f(v.value)}`).join(" · "),
    inactive: solve.solution.constraints
      .filter((c) => !c.active)
      .map((c) => ({ name: subName(c.variable ?? ""), value: f(c.value ?? "0") })),
    redundant: (solve.graph?.lines ?? []).filter((l) => l.redundant).map((l) => `R${l.index + 1}`),
    interpretations: (solve.sensitivity?.constraints ?? []).map((c) => c.interpretation),
    z: Number(n) / (d === undefined ? 1 : Number(d)),
  };
}
