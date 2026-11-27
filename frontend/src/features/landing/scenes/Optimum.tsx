import { useRef } from "react";
import { GraphPanel } from "../../results/GraphPanel";
import { landing } from "../data";
import { useIsWide, usePrefersReducedMotion, useScrollProgress } from "../motion";
import { optimumScript } from "../script";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const SWEEP_END = 0.7; // la recta de Z termina de barrer la región aquí; luego aparecen las conclusiones

/** El óptimo: la recta de isoutilidad barre la región hasta tocar el último vértice. */
export function Optimum() {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLElement>(null);
  // En pantallas angostas la escena es más alta que la ventana: se barre al pasar, sin fijarla.
  const wide = useIsWide();
  const progress = useScrollProgress(ref, { length: "150%", enabled: !reduced, pin: wide });
  const o = optimumScript(landing.solve);
  const sweep = clamp(progress / SWEEP_END);
  const eased = 1 - (1 - sweep) ** 2;
  const done = sweep >= 1;
  const reveal = (from: number) => ({ opacity: clamp((progress - from) / 0.08) });

  return (
    <section
      ref={ref}
      data-scene="optimum"
      className={`relative overflow-hidden border-t border-dashed border-frame bg-board px-6 py-10 sm:px-12 ${
        !reduced && wide ? "h-[100svh]" : ""
      }`}
    >
      <h2 className="text-3xl font-bold tracking-[-0.015em]">El óptimo</h2>
      <p className="mt-2 max-w-[60ch] text-lg text-soft">
        La recta de isoutilidad sube hasta el último punto de la región que todavía toca.
      </p>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:items-start">
        <GraphPanel
          graph={landing.solve.graph!}
          zLevel={done ? undefined : eased * o.z}
          showOptimum={done}
          compact
        />
        <div className="flex max-w-[48ch] flex-col gap-5">
          <p className="font-hand text-3xl text-red" style={reveal(SWEEP_END)}>
            {o.message}
          </p>
          <p className="text-xl font-semibold" style={reveal(SWEEP_END)}>
            {o.values}
          </p>
          <p style={reveal(0.76)}>En el renglón 0 ya no hay evaluadores negativos: la solución es óptima.</p>
          <ul className="flex flex-col gap-1 text-soft" style={reveal(0.8)}>
            {o.inactive.map((c) => (
              <li key={c.name}>
                {c.name} = {c.value}: le sobra holgura, así que su restricción no está activa.
              </li>
            ))}
            {o.redundant.map((r) => (
              <li key={r}>{r} es redundante: no toca la región factible.</li>
            ))}
          </ul>
          <div style={reveal(0.86)}>
            <h3 className="font-semibold">Sensibilidad</h3>
            <ul className="mt-2 flex flex-col gap-2 font-hand text-lg leading-snug text-blue">
              {o.interpretations.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
