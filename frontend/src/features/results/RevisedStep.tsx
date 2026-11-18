import type { components } from "../../api/schema";
import { fmtFrac, fmtM, subName, type MValue } from "../../lib/format";
import { useProblem } from "../../store/problem";

type RevisedStepOut = components["schemas"]["RevisedStepOut"];

/** Matriz o vector entre corchetes, con encabezados opcionales de columna o fila. */
function Matrix({
  label,
  rows,
  colHeaders,
  rowHeaders,
}: {
  label: React.ReactNode;
  rows: string[][];
  colHeaders?: string[];
  rowHeaders?: string[];
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="whitespace-nowrap text-sm font-semibold">{label} =</span>
      <table className="num text-sm">
        {colHeaders && (
          <thead>
            <tr className="text-xs text-soft">
              {rowHeaders && <th />}
              {colHeaders.map((h, j) => (
                <th key={j} className="px-2 text-right font-medium">
                  {subName(h)}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {rowHeaders && <td className="pr-2 text-xs text-soft">{subName(rowHeaders[i])}</td>}
              {row.map((v, j) => (
                <td
                  key={j}
                  className={`whitespace-nowrap px-2 py-0.5 text-right ${j === 0 ? "border-l-2 border-ink" : ""} ${
                    j === row.length - 1 ? "border-r-2 border-ink" : ""
                  }`}
                >
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Cálculos del simplex revisado en una iteración (presentación de la Clase 11_1). */
export function RevisedDetails({
  step,
  columns,
  nextBInv,
}: {
  step: RevisedStepOut;
  columns: string[];
  nextBInv?: string[][];
}) {
  const mode = useProblem((s) => s.numMode);
  const f = (x: string) => fmtFrac(x, mode);
  const m = (v: MValue) => fmtM(v, mode);
  const basisNames = step.basis;
  const entering = step.tableau.entering;

  return (
    <div className="flex flex-col gap-4 rounded-md border border-line bg-white p-4">
      <p className="text-sm">
        <b>Variables básicas (VB):</b> {basisNames.map(subName).join(", ")}
      </p>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <Matrix label="B" rows={step.B.map((r) => r.map(f))} colHeaders={basisNames} />
        <Matrix label={<>B⁻¹</>} rows={step.B_inv.map((r) => r.map(f))} />
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <Matrix
          label={
            <>
              C<sub>B</sub>
            </>
          }
          rows={[step.c_B.map(m)]}
          colHeaders={basisNames}
        />
        <Matrix
          label={
            <>
              X<sub>B</sub> = B⁻¹b
            </>
          }
          rows={step.x_B.map((v) => [f(v)])}
          rowHeaders={basisNames}
        />
        <p className="text-sm">
          <b>
            Z = C<sub>B</sub>B⁻¹b = {m(step.z)}
          </b>
        </p>
      </div>
      <Matrix
        label={
          <>
            c<sub>B</sub>B⁻¹
          </>
        }
        rows={[step.y.map(m)]}
      />
      <Matrix
        label={
          <>
            c<sub>B</sub>B⁻¹A − c
          </>
        }
        rows={[step.evaluators.map(m)]}
        colHeaders={columns}
      />
      {step.column && entering !== null && (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <Matrix
            label={<>B⁻¹a de {subName(columns[entering])}</>}
            rows={step.column.map((v) => [f(v)])}
            rowHeaders={basisNames}
          />
          {step.E && <Matrix label="E" rows={step.E.map((r) => r.map(f))} />}
          {nextBInv && <Matrix label={<>B⁻¹ nueva = E·B⁻¹</>} rows={nextBInv.map((r) => r.map(f))} />}
        </div>
      )}
      <p className="text-sm text-soft">
        Con estos valores se arma el tablero revisado:{" "}
        <span className="text-ink">
          [ c<sub>B</sub>B⁻¹A − c | c<sub>B</sub>B⁻¹ | c<sub>B</sub>B⁻¹b ] sobre [ B⁻¹A | B⁻¹ | B⁻¹b ]
        </span>
        .
      </p>
    </div>
  );
}
