import { Link } from "../../lib/route";
import { Hero } from "./scenes/Hero";
import { Iteration } from "./scenes/Iteration";
import { YourTurn } from "./scenes/YourTurn";

/** Landing: el problema 1 del enunciado resuelto mientras se baja. */
export default function Landing() {
  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-8">
      <main className="overflow-hidden rounded-xl border-[7px] border-frame bg-board">
        <header className="flex items-center justify-between border-b border-dashed border-frame px-6 py-3 sm:px-12">
          <p className="text-lg font-bold">Pivote</p>
          <Link href="/app" className="rounded-md px-3 py-1.5 font-semibold text-blue hover:bg-blue/10">
            Abrir Pivote
          </Link>
        </header>
        <Hero />
        <Iteration index={0} />
        <YourTurn />
      </main>
    </div>
  );
}
