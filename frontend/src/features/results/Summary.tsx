import type { SolveResponse } from "../../api/client";
import { fmtFrac, subName } from "../../lib/format";
import { constraintLine } from "../../lib/problemText";
import { useProblem } from "../../store/problem";

export function Summary({ result }: { result: SolveResponse }) {
  const mode = useProblem((s) => s.numMode);
  const problem = useProblem((s) => s.solvedProblem);
  const { solution } = result;
  const alt = solution.alternative;

  if (solution.z === null) {
    return <p className="text-soft">No hay valores óptimos que mostrar para este problema.</p>;
  }

  return (
    <div className="grid gap-8 md:grid-cols-[auto_1fr]">
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-sm text-soft">Valor óptimo</p>
          <p className="text-4xl font-bold tabular-nums">Z = {fmtFrac(solution.z, mode)}</p>
        </div>
        <table className="num w-full max-w-xs border-separate border-spacing-0">
          <thead>
            <tr className="text-sm text-soft">
              <th className="border-b-2 border-ink px-2 py-1.5 text-left font-semibold">Variable</th>
              <th className="border-b-2 border-ink px-2 py-1.5 text-right font-semibold">
                {alt ? "Solución 1" : "Valor"}
              </th>
              {alt && <th className="border-b-2 border-ink px-2 py-1.5 text-right font-semibold">Solución alterna</th>}
            </tr>
          </thead>
          <tbody>
            {solution.variables.map((v, j) => (
              <tr key={v.name}>
                <td className="border-b border-line px-2 py-1.5 font-semibold">{subName(v.name)}</td>
                <td className="border-b border-line px-2 py-1.5 text-right">{fmtFrac(v.value, mode)}</td>
                {alt && <td className="border-b border-line px-2 py-1.5 text-right">{fmtFrac(alt[j].value, mode)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-soft">Restricciones en la solución</h3>
        <table className="num w-full border-separate border-spacing-0">
          <thead>
            <tr className="text-sm text-soft">
              <th className="border-b-2 border-ink px-2 py-1.5 text-left font-semibold">Restricción</th>
              <th className="border-b-2 border-ink px-2 py-1.5 text-left font-semibold">Holgura / exceso</th>
              <th className="border-b-2 border-ink px-2 py-1.5 text-right font-semibold">Valor</th>
              <th className="border-b-2 border-ink px-2 py-1.5 text-left font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody>
            {solution.constraints.map((c) => (
              <tr key={c.index}>
                <td className="border-b border-line px-2 py-1.5">
                  <span className="mr-2 text-soft">{c.index + 1}.</span>
                  {problem?.constraints[c.index] ? constraintLine(problem.constraints[c.index]) : ""}
                </td>
                <td className="border-b border-line px-2 py-1.5">
                  {c.variable
                    ? `${c.kind === "holgura" ? "Holgura" : "Exceso"} ${subName(c.variable)}`
                    : "— (igualdad)"}
                </td>
                <td className="border-b border-line px-2 py-1.5 text-right">{fmtFrac(c.value, mode)}</td>
                <td className="border-b border-line px-2 py-1.5">
                  {c.active ? <b>Activa</b> : <span className="text-soft">No activa</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-sm text-soft">
          Una restricción es <b>activa</b> (de atadura) cuando se cumple con igualdad: su holgura o exceso vale 0.
        </p>
      </div>
    </div>
  );
}
