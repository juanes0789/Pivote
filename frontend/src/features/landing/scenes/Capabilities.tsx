import type { ReactNode } from "react";
import { fmtFrac, fmtM, subName } from "../../../lib/format";
import { landing } from "../data";

const f = (s: string) => fmtFrac(s, "frac");

function Item({ title, children, wide = false }: { title: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`border-b border-dashed border-frame py-7 sm:px-6 ${wide ? "lg:col-span-2" : ""}`}>
      <h3 className="text-xl font-semibold">{title}</h3>
      <div className="mt-2 text-soft">{children}</div>
    </div>
  );
}

/** Para quien conoce el método: el alcance completo, con fragmentos reales de los otros ejemplos. */
export function Capabilities() {
  const sc = landing.showcase;
  const r1 = landing.solve.sensitivity?.constraints[0];
  return (
    <section data-scene="capabilities" className="border-t border-dashed border-frame px-6 py-20 sm:px-12">
      <h2 className="max-w-[24ch] text-3xl font-bold tracking-[-0.015em]">Lo que acabas de ver es el caso fácil.</h2>
      <p className="mt-2 max-w-[60ch] text-lg text-soft">
        Estos fragmentos salen de los otros problemas del enunciado, resueltos por el mismo motor.
      </p>
      <div className="mt-8 grid sm:-mx-6 lg:grid-cols-3">
        <Item title="Gran M">
          <p>M se maneja como símbolo, nunca como un número grande.</p>
          <p className="mt-3 font-hand text-2xl text-ink">{fmtM(sc.bigM.value, "frac")}</p>
          <p className="text-sm">
            Renglón 0 de «{sc.bigM.example}», columna {subName(sc.bigM.column)}
          </p>
        </Item>
        <Item title="Simplex revisado">
          <p>
            B, B⁻¹, C<sub>B</sub>, x<sub>B</sub> y los evaluadores en cada iteración.
          </p>
          <div className="mt-3 inline-grid grid-cols-3 gap-x-4 border-x-2 border-ink px-3 py-1 font-hand text-xl text-ink">
            {sc.revisedBInv.flat().map((v, i) => (
              <span key={i} className="text-right">
                {f(v)}
              </span>
            ))}
          </div>
          <p className="text-sm">B⁻¹ después del primer pivote</p>
        </Item>
        <Item title="Comparación">
          <p>Resuelve con los dos métodos y compara sus iteraciones.</p>
          <p className="mt-3 font-hand text-xl text-ink">{sc.comparison}</p>
        </Item>
        <Item title="Casos especiales" wide>
          <ul className="flex flex-col gap-2">
            {sc.cases.map((c) => (
              <li key={c.kind}>
                <span className="font-semibold text-ink">{c.example}.</span> {c.message}
              </li>
            ))}
          </ul>
        </Item>
        <Item title="Sensibilidad">
          <p>
            Precios sombra, costos reducidos e intervalos para cada c<sub>j</sub> y cada b<sub>i</sub>.
          </p>
          {r1 && (
            <p className="mt-3 font-hand text-xl text-ink">
              R1 sigue valiendo {f(r1.shadow_price)} por unidad mientras su lado derecho esté entre{" "}
              {r1.rhs_range.low === null ? "−∞" : f(r1.rhs_range.low)} y{" "}
              {r1.rhs_range.high === null ? "∞" : f(r1.rhs_range.high)}.
            </p>
          )}
        </Item>
        <Item title="PDF y JSON" wide>
          <p>Descarga el paso a paso en PDF para estudiarlo, o guarda el problema y ábrelo después.</p>
        </Item>
      </div>
    </section>
  );
}
