import { expr, RELATION_SYMBOL, varName } from "../../../lib/problemText";
import { landing } from "../data";

/**
 * Portada: el titular y el problema escrito como en la pizarra.
 * Las capas con data-speed se mueven a distinta velocidad con el scroll (parallax, ver motion.ts).
 */
export function Hero() {
  const p = landing.problem;
  const vars = p.objective.map((_, j) => varName(j)).join(", ");
  return (
    <section data-scene="hero" className="relative overflow-hidden px-6 pb-24 pt-14 sm:px-12 sm:pb-32 sm:pt-20">
      <div data-speed="0.2" aria-hidden className="board-grid pointer-events-none absolute inset-[-20%]" />
      <div className="relative grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:items-end">
        <div>
          <h1 className="max-w-[13ch] text-[clamp(2.6rem,6.4vw,5.2rem)] font-bold leading-[1.02] tracking-[-0.025em]">
            Cada pivote es un salto a otro vértice.
          </h1>
          <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-soft">
            Pivote resuelve programación lineal con Gran M y simplex revisado, en fracciones exactas, y justifica
            cada decisión del método. Baja y míralo resolver el primer problema del enunciado.
          </p>
        </div>
        <div data-speed="0.5" className="relative font-hand text-[clamp(1.35rem,2.4vw,1.9rem)] leading-snug">
          <p>
            {p.sense === "max" ? "Max" : "Min"} Z = {expr(p.objective)}
          </p>
          <p className="mt-1 text-soft">sujeto a</p>
          {p.constraints.map((c, i) => (
            <p key={i}>
              {expr(c.coefficients)} {RELATION_SYMBOL[c.relation]} {c.rhs}
            </p>
          ))}
          <p>{vars} ≥ 0</p>
          <p data-speed="1" className="mt-8 text-xl text-blue">
            baja para pivotear ↓
          </p>
        </div>
      </div>
    </section>
  );
}
