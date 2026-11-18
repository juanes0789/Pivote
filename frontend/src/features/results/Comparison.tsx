import type { SolveResponse } from "../../api/client";
import { fmtM, subName } from "../../lib/format";
import { useProblem } from "../../store/problem";

const th = "border-b-2 border-ink px-2 py-1.5 font-semibold";
const td = "border-b border-line px-2 py-1.5";

/** Gran M vs. simplex revisado: mismas bases, distinto trabajo por iteración. */
export function Comparison({ result }: { result: SolveResponse }) {
  const mode = useProblem((s) => s.numMode);
  const c = result.comparison;
  if (!c) return null;
  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-[80ch] leading-relaxed">{c.summary}</p>
      <div className="flex flex-wrap gap-4">
        <div className="rounded-md border border-line bg-white px-4 py-3">
          <p className="text-sm text-soft">Gran M (tablero)</p>
          <p className="text-2xl font-bold">{c.iterations_big_m} iteraciones</p>
          <p className="text-sm text-soft">{c.entries_per_iteration_big_m} números por iteración</p>
        </div>
        <div className="rounded-md border border-line bg-white px-4 py-3">
          <p className="text-sm text-soft">Simplex revisado</p>
          <p className="text-2xl font-bold">{c.iterations_revised} iteraciones</p>
          <p className="text-sm text-soft">{c.entries_per_iteration_revised} números por iteración</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="num w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-soft">
              <th className={`${th} text-left`}>Iteración</th>
              <th className={`${th} text-left`}>Base (Gran M)</th>
              <th className={`${th} text-left`}>Base (revisado)</th>
              <th className={`${th} text-left`}>Entra</th>
              <th className={`${th} text-left`}>Sale</th>
              <th className={`${th} text-right`}>Z (Gran M)</th>
              <th className={`${th} text-right`}>Z (revisado)</th>
            </tr>
          </thead>
          <tbody>
            {c.rows.map((r) => (
              <tr key={r.iteration}>
                <td className={td}>{r.iteration}</td>
                <td className={td}>{r.basis_big_m.map(subName).join(", ")}</td>
                <td className={td}>{r.basis_revised.map(subName).join(", ")}</td>
                <td className={`${td} text-green`}>{subName(r.entering)}</td>
                <td className={`${td} text-red`}>{subName(r.leaving)}</td>
                <td className={`${td} text-right`}>{fmtM(r.z_big_m, mode)}</td>
                <td className={`${td} text-right`}>{fmtM(r.z_revised, mode)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-soft">
        Z de cada fila es el valor antes del pivote de esa iteración (en la forma Max interna). Si el problema es Min,
        corresponde a −Z.
      </p>
    </div>
  );
}
