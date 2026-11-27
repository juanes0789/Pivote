import { useRef } from "react";
import { Link } from "../../lib/route";
import { useParallax, usePrefersReducedMotion } from "./motion";
import { Capabilities } from "./scenes/Capabilities";
import { Hero } from "./scenes/Hero";
import { Iteration } from "./scenes/Iteration";
import { Optimum } from "./scenes/Optimum";
import { StandardForm } from "./scenes/StandardForm";
import { YourTurn } from "./scenes/YourTurn";

/** Landing: el problema 1 del enunciado resuelto mientras se baja. */
export default function Landing() {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLElement>(null);
  useParallax(ref, !reduced);
  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-8">
      <main ref={ref} className="overflow-hidden rounded-xl border-[7px] border-frame bg-board">
        <header className="flex items-center justify-between border-b border-dashed border-frame px-6 py-3 sm:px-12">
          <p className="text-lg font-bold">Pivote</p>
          <Link href="/app" className="rounded-md px-3 py-1.5 font-semibold text-blue hover:bg-blue/10">
            Abrir Pivote
          </Link>
        </header>
        <Hero />
        <StandardForm />
        <Iteration index={0} length="250%" />
        <Iteration index={1} length="120%" />
        <Optimum />
        <Capabilities />
        <YourTurn />
      </main>
    </div>
  );
}
