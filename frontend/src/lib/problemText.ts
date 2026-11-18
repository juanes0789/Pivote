import type { ConstraintIn, ProblemIn } from "../api/client";

const MINUS = "−";
const SUB = "₀₁₂₃₄₅₆₇₈₉";
export const RELATION_SYMBOL: Record<ConstraintIn["relation"], string> = { "<=": "≤", ">=": "≥", "=": "=" };

export const varName = (j: number) =>
  "X" +
  String(j + 1)
    .split("")
    .map((d) => SUB[Number(d)])
    .join("");

const NUMBER_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)(\/[+-]?\d+)?$/;

/** Mismas reglas que parse_number del backend. Devuelve el mensaje de error o null. */
export function validateNumber(text: string): string | null {
  const t = text.trim();
  if (!t) return "El campo está vacío. Escribe un número.";
  if (t.length > 30) return "El número es demasiado largo (máximo 30 caracteres).";
  if (t.includes(",")) return `«${t}» no es un número válido. Use punto decimal o fracción (ej. 0.5 o 1/2).`;
  if (!NUMBER_RE.test(t))
    return `«${t}» no es un número válido. Use enteros, punto decimal o fracción (ej. 3, 0.5 o 1/2).`;
  const den = t.split("/")[1];
  if (den !== undefined && Number(den) === 0) return `«${t}» divide entre cero.`;
  return null;
}

export function expr(coefs: string[]): string {
  const parts: string[] = [];
  coefs.forEach((raw, j) => {
    const c = raw.trim();
    if (!c || Number(c.split("/")[0]) === 0) return;
    const negative = c.startsWith("-");
    const abs = c.replace(/^[+-]/, "");
    const term = abs === "1" ? varName(j) : abs.includes("/") ? `(${abs})${varName(j)}` : `${abs}${varName(j)}`;
    if (!parts.length) parts.push(negative ? `${MINUS}${term}` : term);
    else parts.push(negative ? ` ${MINUS} ${term}` : ` + ${term}`);
  });
  return parts.length ? parts.join("") : "0";
}

export function objectiveLine(p: ProblemIn): string {
  return `${p.sense === "max" ? "Max" : "Min"} Z = ${expr(p.objective)}`;
}

export function constraintLine(c: ConstraintIn): string {
  return `${expr(c.coefficients)} ${RELATION_SYMBOL[c.relation]} ${c.rhs.trim().replace("-", MINUS)}`;
}
