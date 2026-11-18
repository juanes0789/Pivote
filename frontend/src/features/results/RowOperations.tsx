import type { components } from "../../api/schema";
import { fmtM, subName, subText } from "../../lib/format";
import { useProblem } from "../../store/problem";

type RowOp = components["schemas"]["RowOpOut"];

const cell = "px-2 py-1 text-right whitespace-nowrap";

/** Una operación de fila aplicada: la fila antes, lo que se le aplica y cómo queda. */
function RowOperation({ op, index, columns }: { op: RowOp; index: number; columns: string[] }) {
  const mode = useProblem((s) => s.numMode);
  const target = op.target === "R0" ? "R0" : op.target;
  return (
    <li className="rounded-md border border-line bg-white px-3 py-2.5">
      <p className="mb-1.5 text-sm">
        <span className="mr-2 text-soft">{index + 1}.</span>
        <b>{subText(op.label)}</b>
      </p>
      <div className="overflow-x-auto">
        <table className="num text-sm">
          <thead>
            <tr className="text-xs text-soft">
              <th className="px-2 py-0.5 text-left font-medium" />
              {columns.map((c) => (
                <th key={c} className="px-2 py-0.5 text-right font-medium">
                  {subName(c)}
                </th>
              ))}
              <th className="border-l border-line px-2 py-0.5 text-right font-medium">LD</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="px-2 py-1 text-left text-soft">{target}</td>
              {op.before.map((v, j) => (
                <td key={j} className={`${cell} ${j === op.before.length - 1 ? "border-l border-line" : ""}`}>
                  {fmtM(v, mode)}
                </td>
              ))}
            </tr>
            {op.operand ? (
              <tr className="text-soft">
                <td className="px-2 py-1 text-left whitespace-nowrap">{subText(op.operand_label)}</td>
                {op.operand.map((v, j) => (
                  <td key={j} className={`${cell} ${j === op.operand!.length - 1 ? "border-l border-line" : ""}`}>
                    {fmtM(v, mode)}
                  </td>
                ))}
              </tr>
            ) : (
              <tr className="text-soft">
                <td className="px-2 py-1 text-left whitespace-nowrap" colSpan={columns.length + 2}>
                  {op.operand_label} (cada número de la fila se divide entre el pivote)
                </td>
              </tr>
            )}
            <tr className="font-semibold">
              <td className="border-t-2 border-ink px-2 py-1 text-left whitespace-nowrap">= {target} nueva</td>
              {op.after.map((v, j) => (
                <td
                  key={j}
                  className={`${cell} border-t-2 border-ink ${j === op.after.length - 1 ? "border-l border-l-line" : ""}`}
                >
                  {fmtM(v, mode)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </li>
  );
}

export function RowOperations({ title, ops, columns }: { title: string; ops: RowOp[]; columns: string[] }) {
  if (!ops.length) return null;
  return (
    <div>
      <h4 className="mb-2 text-sm font-semibold text-soft">{title}</h4>
      <ol className="flex flex-col gap-2.5">
        {ops.map((op, i) => (
          <RowOperation key={op.label} op={op} index={i} columns={columns} />
        ))}
      </ol>
    </div>
  );
}
