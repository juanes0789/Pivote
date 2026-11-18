import { useEffect, useMemo, useState } from "react";
import type { SolveResponse, StepOut } from "../../api/client";
import { subName, subText } from "../../lib/format";
import { GraphPanel } from "./GraphPanel";
import { RevisedDetails } from "./RevisedStep";
import { RowOperations } from "./RowOperations";
import { Tableau } from "./Tableau";

type Stop =
  | { kind: "standard"; label: string }
  | { kind: "iteration"; label: string; step: StepOut }
  | { kind: "final"; label: string; step: StepOut }
  | { kind: "alternative"; label: string; step: StepOut; last: boolean };

function buildStops(result: SolveResponse, steps: StepOut[], withAlternative: boolean): Stop[] {
  const stops: Stop[] = [{ kind: "standard", label: "Forma estándar" }];
  let k = 0;
  for (const step of steps) {
    if (step.entering !== null) {
      k += 1;
      stops.push({ kind: "iteration", label: `Iteración ${k}`, step });
    } else {
      stops.push({ kind: "final", label: result.status === "optimal" ? "Óptimo" : "Tablero final", step });
    }
  }
  const alt = withAlternative ? (result.alternative_steps ?? []) : [];
  alt.forEach((step, i) =>
    stops.push({
      kind: "alternative",
      label: i === 0 ? "Hacia la solución alterna" : "Solución alterna",
      step,
      last: i === alt.length - 1,
    }),
  );
  return stops;
}

function Reasons({ step }: { step: StepOut }) {
  return (
    <div className="flex max-w-[68ch] flex-col gap-1.5 leading-relaxed">
      {step.entering_reason && (
        <p>
          <span aria-hidden className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-green" />
          {subText(step.entering_reason)}
        </p>
      )}
      {step.leaving_reason && (
        <p>
          <span aria-hidden className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-red" />
          {subText(step.leaving_reason)}
        </p>
      )}
      {step.pivot && (
        <p>
          El pivote es <b>{step.pivot.replace("-", "−")}</b>: el cruce de la columna que entra con la fila que sale.
        </p>
      )}
      {step.degenerate && step.entering !== null && (
        <p className="text-blue">Ojo: esta iteración es degenerada (empate o razón 0); Z no cambiará en este pivote.</p>
      )}
    </div>
  );
}

export function StepByStep({ result, engine = "big_m" }: { result: SolveResponse; engine?: "big_m" | "revised" }) {
  const revised = engine === "revised" ? (result.revised_steps ?? []) : null;
  const tableauSteps = useMemo(
    () => (revised ? revised.map((r) => r.tableau) : (result.steps ?? [])),
    [result, revised],
  );
  const stops = useMemo(() => buildStops(result, tableauSteps, !revised), [result, tableauSteps, revised]);
  const [i, setI] = useState(0);
  const columns = result.standard_form.columns.map((c) => c.name);
  const minimize = result.standard_form.minimize;
  const first = tableauSteps[0];

  useEffect(() => setI(0), [result]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") setI((x) => Math.min(x + 1, stops.length - 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(x - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stops.length]);

  const stop = stops[i];

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Pasos" className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-label="Paso anterior"
          disabled={i === 0}
          onClick={() => setI(i - 1)}
          className="rounded-md border-[1.5px] border-ink px-2.5 py-0.5 disabled:opacity-30"
        >
          ◀
        </button>
        {stops.map((s, k) => (
          <button
            key={k}
            type="button"
            aria-current={k === i ? "step" : undefined}
            onClick={() => setI(k)}
            className={`rounded px-2 py-1 text-sm ${
              k === i
                ? "font-semibold text-ink underline decoration-blue decoration-[2.5px] underline-offset-[6px]"
                : "text-soft hover:text-ink"
            }`}
          >
            {s.label}
          </button>
        ))}
        <button
          type="button"
          aria-label="Paso siguiente"
          disabled={i === stops.length - 1}
          onClick={() => setI(i + 1)}
          className="rounded-md border-[1.5px] border-ink px-2.5 py-0.5 disabled:opacity-30"
        >
          ▶
        </button>
        <span className="ml-auto hidden text-xs text-soft md:inline">También con las flechas ← → del teclado</span>
      </nav>

      <div className={result.graph ? "grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]" : ""}>
        <div className="flex min-w-0 flex-col gap-5">
          {stop.kind === "standard" && first && (
            <section className="flex flex-col gap-4">
              <h3 className="text-base font-semibold">Forma estándar</h3>
              <ul className="flex max-w-[72ch] list-disc flex-col gap-1 pl-5 leading-relaxed">
                {result.standard_form.notes.map((n) => (
                  <li key={n}>{subText(n)}</li>
                ))}
              </ul>
              <p className="text-sm text-soft">
                Variables: {result.standard_form.columns.map((c) => subName(c.name)).join(", ")} — todas ≥ 0. Base
                inicial: {first.basis.map(subName).join(", ")}.
              </p>
              <RowOperations
                title="El renglón 0 se escribe en términos de las no básicas (se anulan las M de las artificiales):"
                ops={first.prep_operations}
                columns={columns}
              />
              {revised && (
                <p className="text-sm">
                  En el simplex revisado la base inicial (holguras y artificiales) forma la matriz identidad, así que{" "}
                  <b>B = I</b> y <b>B⁻¹ = I</b>. En cada iteración se recalcula todo desde la matriz A original.
                </p>
              )}
              <Tableau step={first} columns={columns} marks={false} minimize={minimize} />
            </section>
          )}

          {(stop.kind === "iteration" || stop.kind === "alternative") && (
            <section className="flex flex-col gap-4">
              <h3 className="text-base font-semibold">{stop.label}</h3>
              {revised && revised[stop.step.index] && (
                <RevisedDetails
                  step={revised[stop.step.index]}
                  columns={columns}
                  nextBInv={revised[stop.step.index + 1]?.B_inv}
                />
              )}
              {revised && <h4 className="text-sm font-semibold text-soft">Tablero simplex revisado</h4>}
              <Tableau step={stop.step} columns={columns} marks={stop.step.entering !== null} minimize={minimize} />
              <Reasons step={stop.step} />
              <RowOperations
                title="Operaciones de fila para obtener el siguiente tablero, una por una:"
                ops={stop.step.operations}
                columns={columns}
              />
              {stop.kind === "alternative" && stop.last && <p className="text-blue">{subText(result.message)}</p>}
            </section>
          )}

          {stop.kind === "final" && (
            <section className="flex flex-col gap-4">
              <h3 className="text-base font-semibold">{stop.label}</h3>
              {revised && revised[stop.step.index] && (
                <RevisedDetails step={revised[stop.step.index]} columns={columns} />
              )}
              <Tableau step={stop.step} columns={columns} marks={false} minimize={minimize} />
              <p className="max-w-[68ch] leading-relaxed">
                {result.status === "optimal"
                  ? "Todos los evaluadores del renglón 0 son ≥ 0: ninguna variable mejora Z al entrar, así que la solución es óptima."
                  : subText(result.message)}
                {result.status === "optimal" && minimize && result.solution.z !== null && (
                  <>
                    {" "}
                    Como se maximizó −Z, el lado derecho del renglón 0 es −Z; por lo tanto Z ={" "}
                    {result.solution.z.replace("-", "−")}.
                  </>
                )}
              </p>
            </section>
          )}

          {stop.kind === "iteration" && stop.step.leaving_row === null && (
            <p className="font-semibold text-red">{subText(result.message)}</p>
          )}
        </div>
        {result.graph && (
          <aside className="self-start xl:sticky xl:top-4">
            <h4 className="mb-2 text-sm font-semibold text-soft">Método gráfico: dónde está el simplex en este paso</h4>
            <GraphPanel
              graph={result.graph}
              compact
              upToStep={
                stop.kind === "standard"
                  ? (first?.index ?? 0)
                  : stop.kind === "alternative"
                    ? undefined
                    : stop.step.index
              }
            />
          </aside>
        )}
      </div>
    </div>
  );
}
