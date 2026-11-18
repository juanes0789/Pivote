import type { ConstraintIn, ProblemIn } from "../api/client";
import { MAX_CONSTRAINTS, MAX_VARIABLES } from "../store/problem";

/** Archivo de problema: { "version": 1, "problem": { sense, objective, constraints } }. */
export function serializeProblem(p: ProblemIn): string {
  return JSON.stringify({ version: 1, problem: p }, null, 2);
}

const RELATIONS = ["<=", ">=", "="];

function asText(v: unknown): string | null {
  if (typeof v === "string") return v;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function textList(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  const out = v.map(asText);
  return out.every((x) => x !== null) ? (out as string[]) : null;
}

/** Lee y valida un archivo de problema. Los números pueden venir como texto o como número JSON. */
export function parseProblemFile(text: string): { problem: ProblemIn } | { error: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: "El archivo no es un JSON válido." };
  }
  const raw = (data as { problem?: unknown })?.problem;
  if (!raw || typeof raw !== "object") return { error: "Falta el campo «problem» en el archivo." };
  const p = raw as Record<string, unknown>;

  if (p.sense !== "max" && p.sense !== "min") return { error: '«sense» debe ser "max" o "min".' };
  const objective = textList(p.objective);
  if (!objective) return { error: "Falta «objective» o no es una lista de números." };
  if (objective.length < 1 || objective.length > MAX_VARIABLES)
    return { error: `El problema debe tener entre 1 y ${MAX_VARIABLES} variables.` };
  if (!Array.isArray(p.constraints)) return { error: "Falta «constraints» o no es una lista." };
  if (p.constraints.length < 1 || p.constraints.length > MAX_CONSTRAINTS)
    return { error: `El problema debe tener entre 1 y ${MAX_CONSTRAINTS} restricciones.` };

  const constraints: ConstraintIn[] = [];
  for (const [i, c] of (p.constraints as Record<string, unknown>[]).entries()) {
    const coefficients = textList(c?.coefficients);
    const rhs = asText(c?.rhs);
    if (!coefficients || rhs === null)
      return { error: `La restricción ${i + 1} no tiene coeficientes o lado derecho válidos.` };
    if (coefficients.length !== objective.length)
      return {
        error: `La restricción ${i + 1} tiene ${coefficients.length} coeficientes, pero el problema tiene ${objective.length} variables.`,
      };
    if (typeof c.relation !== "string" || !RELATIONS.includes(c.relation))
      return { error: `La restricción ${i + 1} tiene una relación desconocida (use "<=", ">=" o "=").` };
    constraints.push({ coefficients, relation: c.relation as ConstraintIn["relation"], rhs });
  }
  return { problem: { sense: p.sense, objective, constraints } };
}
