import { Fragment } from "react";
import type { SolveResponse } from "../../api/client";
import { fmtFrac, fmtRange, subName } from "../../lib/format";
import { constraintLine } from "../../lib/problemText";
import { useProblem } from "../../store/problem";

const th = "border-b-2 border-ink px-2 py-1.5 font-semibold";
const td = "px-2 pt-2 align-top";

/** Análisis de sensibilidad: precios sombra, costos reducidos e intervalos, con interpretación. */
export function Sensitivity({ result }: { result: SolveResponse }) {
  const mode = useProblem((s) => s.numMode);
  const problem = useProblem((s) => s.solvedProblem);
  const s = result.sensitivity;
  if (!s) return <p className="text-soft">El análisis de sensibilidad requiere una solución óptima.</p>;
  const f = (x: string) => fmtFrac(x, mode);
  const isMin = problem?.sense === "min";

  return (
    <div className="flex flex-col gap-8">
      {s.notes.map((n) => (
        <p key={n} className="rounded-md border border-blue/40 bg-blue/5 px-3 py-2 text-sm">
          {n}
        </p>
      ))}

      <section>
        <h3 className="mb-1 font-semibold">
          Recursos o requerimientos (lados derechos b<sub>i</sub>)
        </h3>
        <p className="mb-3 max-w-[75ch] text-sm text-soft">
          El <b>precio sombra</b> es cuánto cambia Z por cada unidad adicional del lado derecho. Solo es válido dentro
          del <b>intervalo para permanecer factible</b>: ahí la base óptima no cambia.
        </p>
        <div className="overflow-x-auto">
          <table className="num w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr className="text-soft">
                <th className={`${th} text-left`}>Restricción</th>
                <th className={`${th} text-left`}>Estado</th>
                <th className={`${th} text-right`}>Precio sombra</th>
                <th className={`${th} text-right`}>
                  b<sub>i</sub> actual
                </th>
                <th className={`${th} text-right`}>Intervalo para permanecer factible</th>
              </tr>
            </thead>
            <tbody>
              {s.constraints.map((c) => (
                <Fragment key={c.index}>
                  <tr key={`r${c.index}`}>
                    <td className={td}>
                      <span className="mr-2 text-soft">{c.index + 1}.</span>
                      {problem?.constraints[c.index] ? constraintLine(problem.constraints[c.index]) : ""}
                    </td>
                    <td className={td}>{c.active ? <b>Activa</b> : <span className="text-soft">No activa</span>}</td>
                    <td className={`${td} text-right font-semibold`}>{f(c.shadow_price)}</td>
                    <td className={`${td} text-right`}>{f(c.rhs)}</td>
                    <td className={`${td} text-right`}>{fmtRange(c.rhs_range, mode)}</td>
                  </tr>
                  <tr key={`i${c.index}`}>
                    <td
                      colSpan={5}
                      className="border-b border-line px-2 pb-2.5 pt-0.5 text-[13px] leading-snug text-soft"
                    >
                      {c.interpretation.replace(/-/g, "−")}
                    </td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="mb-1 font-semibold">
          Coeficientes de la función objetivo (c<sub>j</sub>)
        </h3>
        <p className="mb-3 max-w-[75ch] text-sm text-soft">
          El <b>costo reducido</b> (z<sub>j</sub> − c<sub>j</sub>) indica cuánto debe{" "}
          {isMin ? "bajar el costo" : "aumentar la utilidad"} de una variable no básica para que convenga incluirla. El{" "}
          <b>intervalo para permanecer óptima</b> es el rango del coeficiente en el que la solución no cambia.
        </p>
        <div className="overflow-x-auto">
          <table className="num w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr className="text-soft">
                <th className={`${th} text-left`}>Variable</th>
                <th className={`${th} text-right`}>Valor</th>
                <th className={`${th} text-left`}>VB / VNB</th>
                <th className={`${th} text-right`}>Costo reducido</th>
                <th className={`${th} text-right`}>
                  c<sub>j</sub> actual
                </th>
                <th className={`${th} text-right`}>Intervalo para permanecer óptima</th>
              </tr>
            </thead>
            <tbody>
              {s.variables.map((v) => (
                <Fragment key={v.name}>
                  <tr key={`v${v.name}`}>
                    <td className={`${td} font-semibold`}>{subName(v.name)}</td>
                    <td className={`${td} text-right`}>{f(v.value)}</td>
                    <td className={td}>{v.basic ? "Básica" : "No básica"}</td>
                    <td className={`${td} text-right`}>{v.reduced_cost === null ? "—" : f(v.reduced_cost)}</td>
                    <td className={`${td} text-right`}>{f(v.cost)}</td>
                    <td className={`${td} text-right`}>{fmtRange(v.cost_range, mode)}</td>
                  </tr>
                  <tr key={`vi${v.name}`}>
                    <td
                      colSpan={6}
                      className="border-b border-line px-2 pb-2.5 pt-0.5 text-[13px] leading-snug text-soft"
                    >
                      {v.interpretation.replace(/-/g, "−").replace(/X(\d+)/g, (_, d) => subName(`X${d}`))}
                    </td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-semibold">Síntesis: efecto de cada cambio (dentro de su intervalo)</h3>
        <table className="border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-soft">
              <th className={`${th} text-left`}>Cambio en</th>
              <th className={`${th} text-left`}>Base (VB)</th>
              <th className={`${th} text-left`}>Solución (X*)</th>
              <th className={`${th} text-left`}>FO (Z*)</th>
            </tr>
          </thead>
          <tbody>
            {[
              [
                <>
                  c<sub>j</sub> de una VNB
                </>,
                "Permanece",
                "Permanece",
                "Permanece",
              ],
              [
                <>
                  c<sub>j</sub> de una VB
                </>,
                "Permanece",
                "Permanece",
                "Cambia",
              ],
              [
                <>
                  b<sub>i</sub>: recurso o requerimiento
                </>,
                "Permanece",
                "Cambia",
                "Cambia",
              ],
            ].map((row, r) => (
              <tr key={r}>
                {row.map((cell, k) => (
                  <td
                    key={k}
                    className={`border-b border-line px-2 py-1.5 ${k === 0 ? "font-semibold" : cell === "Cambia" ? "text-red" : ""}`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
