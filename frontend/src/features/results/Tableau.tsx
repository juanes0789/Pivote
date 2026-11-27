import type { StepOut } from "../../api/client";
import { fmtFrac, fmtM, subName } from "../../lib/format";
import { useProblem } from "../../store/problem";

const G = "#138A4A";
const R = "#D23A2E";
const W = "2.5px";

/**
 * Tablero simplex en el formato del curso (Ec # | VB | Z | variables | Lado derecho),
 * con la columna que entra y la fila que sale encerradas con "marcador".
 */
export function Tableau({
  step,
  columns,
  marks = true,
  minimize = false,
  stage = 4,
  ratioNotes = false,
}: {
  step: StepOut;
  columns: string[];
  marks?: boolean;
  /** En Min se maximiza −Z: el renglón 0 es el de −Z. */
  minimize?: boolean;
  /**
   * Cuántas marcas se ven (la landing las revela una a una): 0 ninguna, 1 columna que entra,
   * 2 + razones, 3 + fila que sale, 4 + pivote encerrado.
   */
  stage?: 0 | 1 | 2 | 3 | 4;
  /** Muestra como texto, y no solo al pasar el mouse, por qué una fila no entra en la razón. */
  ratioNotes?: boolean;
}) {
  const zLabel = minimize ? "−Z" : "Z";
  const mode = useProblem((s) => s.numMode);
  const shown = marks ? stage : 0;
  const enter = shown >= 1 ? step.entering : null;
  const showRatios = shown >= 2 && step.ratios !== null;
  const leave = shown >= 3 ? step.leaving_row : null;
  const showPivot = shown >= 4;
  const lastRow = step.rows.length - 1;
  const minRatio = step.ratios?.find((r) => r.row === step.leaving_row)?.value ?? null;

  // Bordes de "marcador" para una celda de la columna entrante (−1 = encabezado, −2 = renglón 0).
  const colStyle = (row: number): React.CSSProperties =>
    enter === null
      ? {}
      : {
          borderLeft: `${W} solid ${G}`,
          borderRight: `${W} solid ${G}`,
          ...(row === -1 ? { borderTop: `${W} solid ${G}`, borderTopLeftRadius: 12, borderTopRightRadius: 12 } : {}),
          ...(row === lastRow
            ? { borderBottom: `${W} solid ${G}`, borderBottomLeftRadius: 12, borderBottomRightRadius: 12 }
            : {}),
        };

  const rowStyle = (i: number, position: "first" | "middle" | "last"): React.CSSProperties =>
    leave !== i
      ? {}
      : {
          borderTop: `${W} solid ${R}`,
          borderBottom: `${W} solid ${R}`,
          ...(position === "first"
            ? { borderLeft: `${W} solid ${R}`, borderTopLeftRadius: 12, borderBottomLeftRadius: 12 }
            : {}),
          ...(position === "last"
            ? { borderRight: `${W} solid ${R}`, borderTopRightRadius: 12, borderBottomRightRadius: 12 }
            : {}),
        };

  const merge = (...styles: React.CSSProperties[]) => Object.assign({}, ...styles);
  const cell = "px-2.5 py-1.5 text-right";

  return (
    <div className="overflow-x-auto">
      <table className="num border-separate border-spacing-0 text-[15px]">
        <thead>
          {enter !== null && (
            <tr>
              <th colSpan={3} />
              {columns.map((_, j) => (
                <th key={j} className="pb-0.5 text-center font-hand text-base font-normal" style={{ color: G }}>
                  {j === enter ? "entra" : ""}
                </th>
              ))}
              <th colSpan={3} />
            </tr>
          )}
          <tr className="text-sm text-soft">
            <th className={`${cell} border-b-2 border-ink text-left font-semibold`}>Ec #</th>
            <th className={`${cell} border-b-2 border-ink text-left font-semibold`}>VB</th>
            <th className={`${cell} border-b-2 border-ink font-semibold`}>{zLabel}</th>
            {columns.map((c, j) => (
              <th
                key={c}
                className={`${cell} border-b-2 border-ink font-semibold ${j === enter ? "text-green" : ""}`}
                style={j === enter ? colStyle(-1) : undefined}
              >
                {subName(c)}
              </th>
            ))}
            <th className={`${cell} border-b-2 border-ink font-semibold`}>Lado derecho</th>
            {showRatios && <th className={`${cell} border-b-2 border-ink font-semibold`}>Razón</th>}
            {showRatios && <th />}
          </tr>
        </thead>
        <tbody>
          <tr className="font-semibold">
            <td className={`${cell} border-b border-line text-left`}>(0)</td>
            <td className={`${cell} border-b border-line text-left`}>{zLabel}</td>
            <td className={`${cell} border-b border-line`}>1</td>
            {step.z_row.map((z, j) => (
              <td
                key={j}
                className={`${cell} border-b border-line whitespace-nowrap`}
                style={j === enter ? colStyle(-2) : undefined}
              >
                {fmtM(z, mode)}
              </td>
            ))}
            <td className={`${cell} border-b border-line whitespace-nowrap`}>{fmtM(step.z_value, mode)}</td>
            {showRatios && <td className={`${cell} border-b border-line`} />}
            {showRatios && <td />}
          </tr>
          {step.rows.map((row, i) => {
            const ratio = step.ratios?.[i];
            const isLeave = leave === i;
            return (
              <tr key={i} className={isLeave ? "text-red" : ""}>
                <td className={`${cell} border-b border-line text-left`} style={rowStyle(i, "first")}>
                  ({i + 1})
                </td>
                <td className={`${cell} border-b border-line text-left font-semibold`} style={rowStyle(i, "middle")}>
                  {subName(step.basis[i])}
                </td>
                <td className={`${cell} border-b border-line`} style={rowStyle(i, "middle")}>
                  0
                </td>
                {row.map((v, j) => {
                  // data-pivot deja ubicar la celda del pivote (la landing hace zoom hacia ella).
                  const isPivotCell = i === step.leaving_row && j === step.entering;
                  const isPivot = isPivotCell && showPivot;
                  return (
                    <td
                      key={j}
                      data-pivot={isPivotCell ? "" : undefined}
                      className={`${cell} border-b border-line`}
                      style={merge(rowStyle(i, "middle"), j === enter ? colStyle(i) : {})}
                    >
                      {isPivot ? (
                        <span className="inline-block -rotate-[8deg] rounded-[50%] border-[2.5px] border-ink px-2 font-bold text-ink">
                          {fmtFrac(v, mode)}
                        </span>
                      ) : (
                        fmtFrac(v, mode)
                      )}
                    </td>
                  );
                })}
                <td className={`${cell} border-b border-line`} style={rowStyle(i, showRatios ? "middle" : "last")}>
                  {fmtFrac(step.rhs[i], mode)}
                </td>
                {showRatios && (
                  <td
                    className={`${cell} border-b border-line ${ratio?.value === minRatio && ratio?.eligible ? "font-bold" : ""}`}
                    style={rowStyle(i, "last")}
                    title={ratio?.eligible ? undefined : ratio?.note}
                  >
                    {ratio?.eligible && ratio.value !== null ? fmtFrac(ratio.value, mode) : "—"}
                    {ratioNotes && ratio && !ratio.eligible && ratio.note && (
                      <span className="block font-hand text-sm font-normal text-soft">{ratio.note}</span>
                    )}
                  </td>
                )}
                {showRatios && (
                  <td className="pl-2 text-left font-hand text-base" style={{ color: R }}>
                    {isLeave ? "sale" : ""}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
