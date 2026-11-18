/** Formato de los números exactos que envía el backend ("p" o "p/q", y a + bM). */

export type NumMode = "frac" | "dec";
export type MValue = { a: string; b: string };

const MINUS = "−";

function parse(s: string): [number, number] {
  const [n, d] = s.split("/");
  return [Number(n), d === undefined ? 1 : Number(d)];
}

function isZero(s: string): boolean {
  return parse(s)[0] === 0;
}

function isNegative(s: string): boolean {
  return s.trim().startsWith("-");
}

function abs(s: string): string {
  return isNegative(s) ? s.trim().slice(1) : s.trim();
}

export function fmtFrac(s: string, mode: NumMode): string {
  if (mode === "frac") return s.replace("-", MINUS);
  const [n, d] = parse(s);
  const text = (n / d).toFixed(4).replace(/\.?0+$/, "");
  return (text === "-0" ? "0" : text).replace("-", MINUS);
}

export function fmtM(v: MValue, mode: NumMode): string {
  if (isZero(v.b)) return fmtFrac(v.a, mode);
  const coef = abs(v.b);
  const [num, den] = parse(coef);
  const coefText = num === 1 && den === 1 ? "" : den !== 1 && mode === "frac" ? `(${coef})` : fmtFrac(coef, mode);
  const mPart = `${isNegative(v.b) ? MINUS : ""}${coefText}M`;
  if (isZero(v.a)) return mPart;
  return `${mPart} ${isNegative(v.a) ? MINUS : "+"} ${fmtFrac(abs(v.a), mode)}`;
}

const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉";

/** "X12" → "X₁₂", "S3" → "S₃". */
export function subName(name: string): string {
  return name.replace(/\d+$/, (d) =>
    d
      .split("")
      .map((c) => SUBSCRIPTS[Number(c)])
      .join(""),
  );
}

/** Subíndices para X/S/R numeradas dentro de un texto libre ("Entra X2" → "Entra X₂"). */
export function subText(text: string): string {
  return text.replace(/(?<![A-Za-z])([XSR])([1-9]\d*)\b/g, (_, letter: string, d: string) => subName(letter + d));
}

/** Intervalo con extremos exactos o infinitos: [6, 18], [2, ∞), (−∞, 7]. */
export function fmtRange(r: { low: string | null; high: string | null }, mode: NumMode): string {
  const lo = r.low === null ? "(−∞" : `[${fmtFrac(r.low, mode)}`;
  const hi = r.high === null ? "∞)" : `${fmtFrac(r.high, mode)}]`;
  return `${lo}, ${hi}`;
}
