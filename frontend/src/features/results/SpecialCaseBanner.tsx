import type { SolveResponse } from "../../api/client";
import { subText } from "../../lib/format";

const TITLE: Record<SolveResponse["status"], string> = {
  optimal: "Solución óptima",
  infeasible: "Sin solución factible",
  unbounded: "Solución no acotada",
  iteration_limit: "Límite de iteraciones",
};

export function SpecialCaseBanner({ result }: { result: SolveResponse }) {
  const bad = result.status !== "optimal";
  const info = !bad && (result.multiple || result.degenerate);
  const tone = bad
    ? "border-red/50 bg-red/5 text-red"
    : info
      ? "border-blue/40 bg-blue/5 text-ink"
      : "border-frame bg-white text-ink";
  const title = result.multiple
    ? "Óptimos múltiples"
    : result.degenerate && !bad
      ? "Solución óptima degenerada"
      : TITLE[result.status];
  return (
    <div role="status" className={`rounded-lg border-[1.5px] px-4 py-3 ${tone}`}>
      <p className="font-semibold">{title}</p>
      <p className="mt-0.5 max-w-[80ch] leading-relaxed">{subText(result.message)}</p>
    </div>
  );
}
