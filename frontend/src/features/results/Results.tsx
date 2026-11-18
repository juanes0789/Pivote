import * as Tabs from "@radix-ui/react-tabs";
import { useState } from "react";
import { isStale, useProblem } from "../../store/problem";
import { Segmented } from "../../ui/Segmented";
import { useSolve } from "../editor/useSolve";
import { Comparison } from "./Comparison";
import { GraphPanel } from "./GraphPanel";
import { Sensitivity } from "./Sensitivity";
import { SpecialCaseBanner } from "./SpecialCaseBanner";
import { StepByStep } from "./StepByStep";
import { Summary } from "./Summary";

const tabClass =
  "px-1 py-2.5 text-sm text-soft data-[state=active]:font-semibold data-[state=active]:text-ink data-[state=active]:shadow-[inset_0_-2.5px_0_#1F4FD1]";

export function Results() {
  const result = useProblem((s) => s.result);
  const stale = useProblem(isStale);
  const numMode = useProblem((s) => s.numMode);
  const setNumMode = useProblem((s) => s.setNumMode);
  const { run, pending } = useSolve();
  const [engine, setEngine] = useState<"big_m" | "revised">("big_m");
  if (!result) return null;
  const hasSteps = result.steps !== null || result.revised_steps !== null;
  const shownEngine = result.method === "revised" ? "revised" : result.method === "both" ? engine : "big_m";

  return (
    <Tabs.Root defaultValue={hasSteps ? "steps" : "summary"} key={hasSteps ? "s" : "d"}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line px-5 sm:px-7">
        <Tabs.List aria-label="Resultados" className="flex gap-6">
          <Tabs.Trigger value="summary" className={tabClass}>
            Resumen
          </Tabs.Trigger>
          {hasSteps && (
            <Tabs.Trigger value="steps" className={tabClass}>
              Paso a paso
            </Tabs.Trigger>
          )}
          <Tabs.Trigger value="graph" className={tabClass}>
            Gráfico
          </Tabs.Trigger>
          <Tabs.Trigger value="sensitivity" className={tabClass}>
            Sensibilidad
          </Tabs.Trigger>
          {result.comparison && (
            <Tabs.Trigger value="compare" className={tabClass}>
              Comparar
            </Tabs.Trigger>
          )}
        </Tabs.List>
        <div className="ml-auto py-2">
          <Segmented
            label="Formato de los números"
            value={numMode}
            options={[
              { value: "frac", label: "Fracciones" },
              { value: "dec", label: "Decimales" },
            ]}
            onChange={(v) => setNumMode(v as "frac" | "dec")}
          />
        </div>
      </div>

      <div className="flex flex-col gap-5 p-5 sm:p-7">
        {stale && (
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-dashed border-blue/60 bg-blue/5 px-4 py-2.5 text-sm">
            Los resultados corresponden a la versión anterior del problema.
            <button type="button" onClick={run} disabled={pending} className="font-semibold text-blue hover:underline">
              {pending ? "Resolviendo…" : "Resolver de nuevo"}
            </button>
          </div>
        )}
        <SpecialCaseBanner result={result} />
        <Tabs.Content value="summary">
          <Summary result={result} />
        </Tabs.Content>
        <Tabs.Content value="sensitivity">
          <Sensitivity result={result} />
        </Tabs.Content>
        <Tabs.Content value="graph">
          {result.graph ? (
            <div className="max-w-2xl">
              <GraphPanel graph={result.graph} />
            </div>
          ) : (
            <p className="text-soft">{result.graph_notice}</p>
          )}
        </Tabs.Content>
        {result.comparison && (
          <Tabs.Content value="compare">
            <Comparison result={result} />
          </Tabs.Content>
        )}
        {hasSteps && (
          <Tabs.Content value="steps">
            {result.method === "both" && (
              <div className="mb-4">
                <Segmented
                  label="Método del paso a paso"
                  value={engine}
                  options={[
                    { value: "big_m", label: "Gran M (tablero)" },
                    { value: "revised", label: "Simplex revisado" },
                  ]}
                  onChange={(v) => setEngine(v as "big_m" | "revised")}
                />
              </div>
            )}
            <StepByStep key={shownEngine} result={result} engine={shownEngine} />
          </Tabs.Content>
        )}
      </div>
    </Tabs.Root>
  );
}
