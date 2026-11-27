import { GraphPanel } from "../../results/GraphPanel";
import { Tableau } from "../../results/Tableau";
import { landing } from "../data";
import { iterationScript, pointLabel } from "../script";

const columns = landing.solve.standard_form.columns.map((c) => c.name);

/**
 * Una iteración del simplex: tablero marcado con sus justificaciones, operaciones de fila
 * y el resultado (tablero nuevo junto al gráfico en el nuevo vértice).
 */
export function Iteration({ index }: { index: 0 | 1 }) {
  const steps = landing.solve.steps!;
  const step = steps[index];
  const next = steps[index + 1];
  const s = iterationScript(step, columns);
  const graph = landing.solve.graph!;

  return (
    <section data-scene={`iter-${index + 1}`} className="border-t border-dashed border-frame px-6 py-20 sm:px-12">
      <h2 className="text-3xl font-bold tracking-[-0.015em]">Iteración {index + 1}</h2>
      <p className="mt-2 max-w-[60ch] text-lg text-soft">
        Entra {s.entering}, sale {s.leaving} y el pivote es {s.pivot}.
      </p>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[auto_minmax(16rem,1fr)] xl:items-start">
        <Tableau step={step} columns={columns} ratioNotes />
        <ul className="flex max-w-[38ch] flex-col gap-4 font-hand text-xl leading-snug">
          <li className="text-green">{s.enteringReason}</li>
          <li className="text-ink">
            Razón mínima:{" "}
            {s.ratios.map((r, i) => (
              <span key={i} className={r.isMin ? "font-bold text-red" : "text-soft"}>
                {i > 0 ? ", " : ""}
                {r.value ?? "—"}
              </span>
            ))}
          </li>
          <li className="text-red">{s.leavingReason}</li>
        </ul>
      </div>

      <div className="mt-12">
        <h3 className="text-lg font-semibold">Operaciones de fila</h3>
        <ol className="mt-3 flex flex-wrap gap-x-8 gap-y-2 font-hand text-xl text-blue">
          {s.operations.map((op) => (
            <li key={op}>{op}</li>
          ))}
        </ol>
      </div>

      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[auto_minmax(0,30rem)] lg:items-start">
        <div>
          <h3 className="mb-3 text-lg font-semibold">Tablero nuevo</h3>
          <Tableau step={next} columns={columns} marks={false} />
        </div>
        <div>
          <p className="mb-2 font-hand text-2xl text-green">{pointLabel(graph, index + 1)}</p>
          <GraphPanel graph={graph} upToStep={index + 1} showOptimum={false} compact />
        </div>
      </div>
    </section>
  );
}
