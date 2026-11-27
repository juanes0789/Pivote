import { useRef } from "react";
import { RELATION_SYMBOL } from "../../../lib/problemText";
import { landing } from "../data";
import { usePrefersReducedMotion, useScrollProgress } from "../motion";
import { standardFormLines } from "../script";

const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** Forma estándar: al bajar, cada desigualdad se vuelve igualdad y aparece su holgura. */
export function StandardForm() {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const progress = useScrollProgress(ref, { enabled: !reduced, pin: false });
  const lines = standardFormLines(landing.problem, landing.solve.standard_form);
  const n = lines.length;

  return (
    <section
      ref={ref}
      data-scene="standard-form"
      className="relative overflow-hidden border-t border-dashed border-frame px-6 py-20 sm:px-12"
    >
      <div data-speed="0.2" aria-hidden className="board-grid pointer-events-none absolute inset-[-20%] opacity-60" />
      <div className="relative grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <div>
          <h2 className="text-3xl font-bold tracking-[-0.015em]">Forma estándar</h2>
          <p className="mt-2 max-w-[52ch] text-lg text-soft">
            El simplex trabaja con igualdades: cada restricción recibe la variable que le falta.
          </p>
          <div className="mt-8 flex flex-col gap-2 font-hand text-[clamp(1.4rem,2.6vw,2rem)]">
            {lines.map((l, i) => {
              // Cada renglón cambia en su propio tramo del scroll, uno detrás de otro.
              const t = clamp(progress * n - i);
              const rel = landing.problem.constraints[i].relation;
              return (
                <p key={i} className="whitespace-nowrap">
                  {l.left}{" "}
                  <span
                    className="inline-block text-blue transition-opacity duration-300"
                    style={{ opacity: t, transform: `translateY(${(1 - t) * 8}px)` }}
                  >
                    {l.added}
                  </span>{" "}
                  {t >= 0.5 ? "=" : RELATION_SYMBOL[rel]} {l.rhs}
                </p>
              );
            })}
          </div>
        </div>
        <ul data-speed="1" className="flex flex-col gap-3 font-hand text-xl leading-snug text-blue lg:pt-24">
          {landing.solve.standard_form.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
          <li className="mt-3 text-ink">
            Pivote también hace Min → Max(−Z), excesos, artificiales y lados derechos negativos.
          </li>
        </ul>
      </div>
    </section>
  );
}
