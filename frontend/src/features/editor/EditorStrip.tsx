import { constraintLine, objectiveLine } from "../../lib/problemText";
import { useProblem } from "../../store/problem";

const METHOD_LABEL = { big_m: "Gran M", revised: "Simplex revisado", both: "Gran M y revisado" } as const;

/** El editor plegado: el problema en una línea, para dar todo el ancho a los resultados. */
export function EditorStrip() {
  const problem = useProblem((s) => s.solvedProblem ?? s.problem);
  const mode = useProblem((s) => s.solvedMode ?? s.mode);
  const method = useProblem((s) => s.solvedMethod ?? s.method);
  const openEditor = useProblem((s) => s.openEditor);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-[#F7F8FA] px-5 py-3 text-sm sm:px-7">
      <span className="font-semibold">{objectiveLine(problem)}</span>
      <span className="flex flex-wrap gap-x-4 text-soft">
        {problem.constraints.map((c, i) => (
          <span key={i}>{constraintLine(c)}</span>
        ))}
      </span>
      <span className="text-soft">
        {METHOD_LABEL[method]} · {mode === "steps" ? "paso a paso" : "solución directa"}
      </span>
      <button type="button" onClick={openEditor} className="ml-auto font-semibold text-blue hover:underline">
        Editar problema
      </button>
    </div>
  );
}
