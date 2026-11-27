import { Link } from "../../../lib/route";
import { MAX_CONSTRAINTS, MAX_VARIABLES } from "../../../store/problem";

/** Cierre: la pizarra limpia, lista para el problema de quien la visita. */
export function YourTurn() {
  return (
    <section data-scene="your-turn" className="relative overflow-hidden border-t border-dashed border-frame px-6 py-24 sm:px-12">
      <div aria-hidden className="board-grid pointer-events-none absolute inset-0 opacity-70" />
      <div className="relative">
        <h2 className="text-[clamp(2.2rem,5vw,3.8rem)] font-bold leading-[1.05] tracking-[-0.02em]">
          Tu problema, paso a paso.
        </h2>
        <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-soft">
          Hasta {MAX_VARIABLES} variables y {MAX_CONSTRAINTS} restricciones con ≤, ≥ o =. Pivote muestra cada
          iteración como la acabas de ver, con su gráfico cuando hay dos variables.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link
            href="/app"
            className="rounded-lg bg-blue px-6 py-3 text-lg font-semibold text-white shadow-[0_2px_0_#16399a] hover:bg-[#1a44b8]"
          >
            Abrir Pivote →
          </Link>
          <Link href="/app" className="font-hand text-xl text-blue underline decoration-2 underline-offset-4">
            o prueba los 7 problemas del enunciado
          </Link>
        </div>
      </div>
    </section>
  );
}
