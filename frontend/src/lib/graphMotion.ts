/** Geometría para animar el método gráfico: la recta de Z a cualquier nivel y el recorrido a medias. */

type Pt = [number, number];
const EPS = 1e-9;

/** "5/3" → 1.666… */
export function toNumber(s: string): number {
  const [n, d] = s.split("/");
  return Number(n) / (d === undefined ? 1 : Number(d));
}

/**
 * Segmento de la recta c₁x + c₂y = z dentro de la caja [0, xmax] × [0, ymax], ordenado por x.
 * null si la recta toca la caja en un solo punto (una esquina) o no la toca.
 */
export function isoLine(c: [number, number], z: number, xmax: number, ymax: number): [Pt, Pt] | null {
  const [c1, c2] = c;
  const candidates: Pt[] = [];
  if (Math.abs(c2) > EPS) {
    candidates.push([0, z / c2], [xmax, (z - c1 * xmax) / c2]);
  }
  if (Math.abs(c1) > EPS) {
    candidates.push([z / c1, 0], [(z - c2 * ymax) / c1, ymax]);
  }
  const inside = candidates.filter(([x, y]) => x >= -EPS && x <= xmax + EPS && y >= -EPS && y <= ymax + EPS);
  const distinct: Pt[] = [];
  for (const p of inside) {
    if (!distinct.some((q) => Math.abs(q[0] - p[0]) < 1e-7 && Math.abs(q[1] - p[1]) < 1e-7)) distinct.push(p);
  }
  if (distinct.length < 2) return null;
  distinct.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  return [distinct[0], distinct[distinct.length - 1]];
}

/**
 * Recorrido del simplex hasta el paso `upToStep`, con el último salto hecho en una fracción `t` (0..1):
 * los vértices de los pasos anteriores y un punto entre el paso upToStep − 1 y upToStep.
 */
export function partialPath<T extends { step: number; x: string; y: string }>(
  path: T[],
  upToStep: number,
  t: number,
): { x: number; y: number }[] {
  const pts = path.filter((p) => p.step < upToStep).map((p) => ({ x: toNumber(p.x), y: toNumber(p.y) }));
  const from = path.find((p) => p.step === upToStep - 1);
  const to = path.find((p) => p.step === upToStep);
  if (!from || !to) return path.filter((p) => p.step <= upToStep).map((p) => ({ x: toNumber(p.x), y: toNumber(p.y) }));
  const k = Math.min(1, Math.max(0, t));
  const [fx, fy, tx, ty] = [toNumber(from.x), toNumber(from.y), toNumber(to.x), toNumber(to.y)];
  pts.push({ x: fx + (tx - fx) * k, y: fy + (ty - fy) * k });
  return pts;
}
