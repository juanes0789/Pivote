import { useQuery } from "@tanstack/react-query";
import type { ConstraintIn } from "../../api/client";
import { getExamples } from "../../api/client";
import { varName } from "../../lib/problemText";
import { MAX_CONSTRAINTS, MAX_VARIABLES, errorKey, useProblem, type Method, type Mode } from "../../store/problem";
import { Segmented } from "../../ui/Segmented";
import { useSolve } from "./useSolve";

function NumberInput({
  value,
  onChange,
  errorPath,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  errorPath: (string | number)[];
  label: string;
}) {
  const error = useProblem((s) => s.fieldErrors[errorKey(errorPath)]);
  const id = `in-${errorKey(errorPath)}`;
  return (
    <div className="flex flex-col">
      <input
        id={id}
        aria-label={label}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-[4.5rem] rounded-md border px-2 py-1.5 text-right tabular-nums outline-none transition-colors focus:border-blue ${
          error ? "border-red bg-red/5 ring-1 ring-red/50" : "border-frame bg-white"
        }`}
      />
      {error && (
        <span
          id={`${id}-err`}
          title={error}
          className="mt-0.5 w-[4.5rem] text-right text-[11px] leading-tight text-red"
        >
          <span className="sr-only">{error}</span>
          <span aria-hidden>{error.startsWith("El campo está vacío") ? "Vacío" : "No válido"}</span>
        </span>
      )}
    </div>
  );
}

/** "constraints.1.coefficients.0" → "Restricción 2, X₁". */
function fieldLabel(key: string): string {
  const p = key.split(".");
  if (p[0] === "objective") return `Z, coeficiente de ${varName(Number(p[1]))}`;
  const r = `Restricción ${Number(p[1]) + 1}`;
  if (p[2] === "rhs") return `${r}, lado derecho`;
  if (p.length === 4) return `${r}, ${varName(Number(p[3]))}`;
  return r;
}

function VarLabel({ j }: { j: number }) {
  return <span className="px-1 text-soft">{varName(j)}</span>;
}

export function Editor() {
  const problem = useProblem((s) => s.problem);
  const mode = useProblem((s) => s.mode);
  const method = useProblem((s) => s.method);
  const fieldErrors = useProblem((s) => s.fieldErrors);
  const result = useProblem((s) => s.result);
  const st = useProblem.getState();
  const { run, pending, networkError } = useSolve();
  const examples = useQuery({ queryKey: ["examples"], queryFn: getExamples });
  const n = problem.objective.length;
  const m = problem.constraints.length;
  const errorCount = Object.keys(fieldErrors).length;
  const structural = fieldErrors["objective"] ?? fieldErrors["constraints"];
  const details = Object.entries(fieldErrors).filter(
    ([key, msg]) => key !== "objective" && key !== "constraints" && !msg.startsWith("El campo está vacío"),
  );

  return (
    <form
      className="flex flex-col gap-6 p-5 sm:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        run();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Formula el problema</h1>
        <div className="flex items-center gap-3">
          {result && (
            <button type="button" className="text-sm font-semibold text-blue" onClick={st.closeEditor}>
              Ver resultados
            </button>
          )}
          <label className="flex items-center gap-2 text-sm text-soft">
            Ejemplos
            <select
              className="max-w-[16rem] rounded-md border border-frame bg-white px-2 py-1.5 text-ink"
              value=""
              onChange={(e) => {
                const ex = examples.data?.find((x) => String(x.id) === e.target.value);
                if (ex) st.loadProblem(ex.problem);
              }}
            >
              <option value="">Cargar ejemplo…</option>
              {examples.data?.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.id}. {ex.caso}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {errorCount > 0 && (
        <div role="alert" className="rounded-md border border-red/40 bg-red/5 px-3 py-2 text-sm text-red">
          <p>
            {structural ??
              `Revisa ${errorCount === 1 ? "el campo marcado" : `los ${errorCount} campos marcados`} en rojo.`}
          </p>
          {details.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {details.slice(0, 5).map(([key, msg]) => (
                <li key={key}>
                  <b>{fieldLabel(key)}:</b> {msg}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <section aria-labelledby="fo" className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <h2 id="fo" className="text-sm font-semibold text-soft">
            Función objetivo
          </h2>
          <Segmented
            label="Sentido"
            value={problem.sense}
            options={[
              { value: "max", label: "Max" },
              { value: "min", label: "Min" },
            ]}
            onChange={(v) => st.setSense(v as "max" | "min")}
          />
        </div>
        <div className="flex flex-wrap items-start gap-y-2">
          <span className="py-1.5 pr-2 font-semibold">Z =</span>
          {problem.objective.map((v, j) => (
            <div key={j} className="flex items-start">
              {j > 0 && <span className="px-1.5 py-1.5 text-soft">+</span>}
              <NumberInput
                value={v}
                onChange={(x) => st.setObjective(j, x)}
                errorPath={["objective", j]}
                label={`Coeficiente de ${varName(j)} en Z`}
              />
              <span className="py-1.5">
                <VarLabel j={j} />
              </span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="sa" className="flex flex-col gap-2">
        <h2 id="sa" className="text-sm font-semibold text-soft">
          Sujeto a
        </h2>
        <div className="overflow-x-auto">
          <table className="num border-separate border-spacing-x-1 border-spacing-y-1.5">
            <thead>
              <tr className="text-sm text-soft">
                {problem.objective.map((_, j) => (
                  <th key={j} className="text-right font-medium">
                    <span className="inline-flex items-center gap-1">
                      {varName(j)}
                      {n > 1 && (
                        <button
                          type="button"
                          aria-label={`Quitar la variable ${varName(j)}`}
                          title={`Quitar ${varName(j)}`}
                          className="rounded px-1 text-soft hover:bg-red/10 hover:text-red"
                          onClick={() => st.removeVariable(j)}
                        >
                          ×
                        </button>
                      )}
                    </span>
                  </th>
                ))}
                <th />
                <th className="text-right font-medium">Lado derecho</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {problem.constraints.map((c, i) => (
                <tr key={i} className="align-top">
                  {c.coefficients.map((v, j) => (
                    <td key={j}>
                      <NumberInput
                        value={v}
                        onChange={(x) => st.setCoef(i, j, x)}
                        errorPath={["constraints", i, "coefficients", j]}
                        label={`Restricción ${i + 1}, coeficiente de ${varName(j)}`}
                      />
                    </td>
                  ))}
                  <td>
                    <select
                      aria-label={`Restricción ${i + 1}, tipo`}
                      value={c.relation}
                      onChange={(e) => st.setRelation(i, e.target.value as ConstraintIn["relation"])}
                      className="rounded-md border border-frame bg-white px-2 py-1.5"
                    >
                      <option value="<=">≤</option>
                      <option value=">=">≥</option>
                      <option value="=">=</option>
                    </select>
                  </td>
                  <td>
                    <NumberInput
                      value={c.rhs}
                      onChange={(x) => st.setRhs(i, x)}
                      errorPath={["constraints", i, "rhs"]}
                      label={`Restricción ${i + 1}, lado derecho`}
                    />
                  </td>
                  <td>
                    {m > 1 && (
                      <button
                        type="button"
                        aria-label={`Quitar la restricción ${i + 1}`}
                        className="rounded px-2 py-1.5 text-soft hover:bg-red/10 hover:text-red"
                        onClick={() => st.removeConstraint(i)}
                      >
                        ×
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-soft">Todas las variables son no negativas (X ≥ 0).</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={m >= MAX_CONSTRAINTS}
            onClick={st.addConstraint}
            className="rounded-md border border-dashed border-blue/50 px-3 py-1.5 text-sm font-semibold text-blue hover:bg-blue/5 disabled:opacity-40"
          >
            + Restricción
          </button>
          <button
            type="button"
            disabled={n >= MAX_VARIABLES}
            onClick={st.addVariable}
            className="rounded-md border border-dashed border-blue/50 px-3 py-1.5 text-sm font-semibold text-blue hover:bg-blue/5 disabled:opacity-40"
          >
            + Variable
          </button>
          <span className="self-center text-xs text-soft">Máximo 10 variables y 10 restricciones.</span>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4 border-t border-dashed border-frame pt-5">
        <span className="text-sm text-soft">Método</span>
        <Segmented
          label="Método"
          value={method}
          options={[
            { value: "big_m", label: "Gran M" },
            { value: "revised", label: "Simplex revisado" },
            { value: "both", label: "Ambos (comparar)" },
          ]}
          onChange={(v) => st.setMethod(v as Method)}
        />
        <Segmented
          label="Modo de solución"
          value={mode}
          options={[
            { value: "direct", label: "Solución directa" },
            { value: "steps", label: "Paso a paso" },
          ]}
          onChange={(v) => st.setMode(v as Mode)}
        />
        <button
          type="submit"
          disabled={pending}
          className="ml-auto rounded-md bg-blue px-5 py-2 font-semibold text-white shadow-sm hover:bg-blue/90 disabled:opacity-60"
        >
          {pending ? "Resolviendo…" : "Resolver"}
        </button>
      </div>
      {networkError && (
        <p role="alert" className="rounded-md border border-red/40 bg-red/5 px-3 py-2 text-sm text-red">
          {networkError}
        </p>
      )}
    </form>
  );
}
