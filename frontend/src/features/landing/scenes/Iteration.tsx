import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { GraphPanel } from "../../results/GraphPanel";
import { Tableau } from "../../results/Tableau";
import { landing } from "../data";
import { usePrefersReducedMotion, useScrollProgress } from "../motion";
import { iterationScript, phaseAt, pointLabel, type IterationScript, type Phase } from "../script";

const columns = landing.solve.standard_form.columns.map((c) => c.name);
const graph = landing.solve.graph!;
const steps = landing.solve.steps!;

/** Cuánto crece el tablero al "entrar" en el pivote. */
const ZOOM_SCALE = 12;

const clamp = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Una iteración del simplex. Con movimiento: la escena se fija y el scroll la reproduce
 * (marcas → zoom al pivote → salto en el gráfico con las operaciones de fila → resultado).
 * Sin movimiento: la misma información, completa y en orden.
 */
export function Iteration({ index, length = "250%" }: { index: 0 | 1; length?: string }) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(ref, { length, enabled: !reduced });
  const s = iterationScript(steps[index], columns);
  // ScrollTrigger envuelve lo que fija en un div propio: se fija este contenedor, que React nunca
  // reemplaza, y adentro se cambia entre la versión animada y la estática sin romper el DOM.
  return (
    <div ref={ref} data-scene={`iter-${index + 1}`}>
      {reduced ? (
        <StaticIteration index={index} s={s} />
      ) : (
        <AnimatedIteration index={index} s={s} phase={phaseAt(progress, s.operations.length)} />
      )}
    </div>
  );
}

function Heading({ index, s }: { index: number; s: IterationScript }) {
  return (
    <>
      <h2 className="text-3xl font-bold tracking-[-0.015em]">Iteración {index + 1}</h2>
      <p className="mt-2 max-w-[60ch] text-lg text-soft">
        Entra {s.entering}, sale {s.leaving} y el pivote es {s.pivot}.
      </p>
    </>
  );
}

/** Justificaciones a mano junto al tablero; `stage` dice cuántas se ven. */
function Notes({ s, stage = 4 }: { s: IterationScript; stage?: number }) {
  const show = (from: number): CSSProperties => ({ opacity: stage >= from ? 1 : 0 });
  return (
    <ul className="flex max-w-[38ch] flex-col gap-4 font-hand text-xl leading-snug">
      <li className="text-green transition-opacity duration-300" style={show(1)}>
        {s.enteringReason}
      </li>
      <li className="text-ink transition-opacity duration-300" style={show(2)}>
        Razón mínima:{" "}
        {s.ratios.map((r, i) => (
          <span key={i} className={r.isMin ? "font-bold text-red" : "text-soft"}>
            {i > 0 ? ", " : ""}
            {r.value ?? "—"}
          </span>
        ))}
      </li>
      <li className="text-red transition-opacity duration-300" style={show(3)}>
        {s.leavingReason}
      </li>
    </ul>
  );
}

function Operations({ s, shown }: { s: IterationScript; shown: number }) {
  return (
    <div>
      <h3 className="text-lg font-semibold">Operaciones de fila</h3>
      <ol className="mt-3 flex flex-wrap gap-x-8 gap-y-2 font-hand text-xl text-blue">
        {s.operations.map((op, i) => (
          <li key={op} className="transition-opacity duration-300" style={{ opacity: i < shown ? 1 : 0 }}>
            {op}
          </li>
        ))}
      </ol>
    </div>
  );
}

function StaticIteration({ index, s }: { index: 0 | 1; s: IterationScript }) {
  return (
    <section className="border-t border-dashed border-frame px-6 py-20 sm:px-12">
      <Heading index={index} s={s} />
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[auto_minmax(16rem,1fr)] xl:items-start">
        <Tableau step={steps[index]} columns={columns} ratioNotes />
        <Notes s={s} />
      </div>
      <div className="mt-12">
        <Operations s={s} shown={s.operations.length} />
      </div>
      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[auto_minmax(0,30rem)] lg:items-start">
        <div>
          <h3 className="mb-3 text-lg font-semibold">Tablero nuevo</h3>
          <Tableau step={steps[index + 1]} columns={columns} marks={false} />
        </div>
        <div>
          <p className="mb-2 font-hand text-2xl text-green">{pointLabel(graph, index + 1)}</p>
          <GraphPanel graph={graph} upToStep={index + 1} showOptimum={false} compact />
        </div>
      </div>
    </section>
  );
}

function AnimatedIteration({
  index,
  s,
  phase,
}: {
  index: 0 | 1;
  s: IterationScript;
  phase: Phase;
}) {
  const zoomRef = useRef<HTMLDivElement>(null);
  const { origin, dx, dy } = usePivotOrigin(zoomRef, phase.stage);
  // La cámara se acerca al pivote y lo lleva al centro; al final el tablero se desvanece y aparece el gráfico.
  const before = 1 - clamp((phase.zoom - 0.6) / 0.4);
  const after = clamp((phase.zoom - 0.7) / 0.3);
  const scale = 1 + phase.zoom * phase.zoom * (ZOOM_SCALE - 1);
  const pan = clamp(phase.zoom / 0.6); // el pivote llega al centro antes de que el tablero se desvanezca
  const heading = Math.max(1 - clamp(phase.zoom / 0.3), after);

  return (
    <section
      className="relative h-[100svh] overflow-hidden border-t border-dashed border-frame bg-board"
    >
      <div className="relative flex h-full flex-col px-6 py-8 sm:px-12 sm:py-12">
        <div className="relative z-10" style={{ opacity: heading }}>
          <Heading index={index} s={s} />
        </div>
        <div className="relative mt-8 flex-1">
          {/* Antes del pivote: el tablero se marca paso a paso y la cámara entra en el pivote. */}
          <div
            className="absolute inset-0 grid grid-cols-[minmax(0,1fr)] content-start gap-8 lg:content-center xl:grid-cols-[auto_minmax(16rem,1fr)] xl:items-center"
            style={{ opacity: before, visibility: before === 0 ? "hidden" : undefined }}
            aria-hidden={before === 0}
          >
            <div
              ref={zoomRef}
              className="tableau-lg w-fit max-w-full will-change-transform"
              style={{
                transform: `translate(${dx * pan}px, ${dy * pan}px) scale(${scale})`,
                transformOrigin: origin,
              }}
            >
              <Tableau step={steps[index]} columns={columns} stage={phase.stage} ratioNotes />
            </div>
            <div style={{ opacity: 1 - clamp(phase.zoom / 0.3) }}>
              <Notes s={s} stage={phase.stage} />
            </div>
          </div>

          {/* Después: el punto salta de vértice mientras se escriben las operaciones; luego, tablero nuevo y gráfico. */}
          <div
            className="absolute inset-0 grid grid-cols-[minmax(0,1fr)] content-start gap-8 lg:content-center lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]"
            style={{ opacity: after, visibility: after === 0 ? "hidden" : undefined }}
            aria-hidden={after === 0}
          >
            <div className="flex flex-col gap-8">
              {/* En pantallas angostas no caben ambos: primero las operaciones, luego el tablero nuevo. */}
              <div className={phase.settled ? "max-lg:hidden" : ""}>
                <Operations s={s} shown={phase.opsShown} />
              </div>
              <div
                className={`transition-[opacity,transform] duration-300 ${phase.settled ? "" : "max-lg:hidden"}`}
                style={{ opacity: phase.settled ? 1 : 0, transform: phase.settled ? "none" : "translateY(12px)" }}
              >
                <h3 className="mb-3 text-lg font-semibold">Tablero nuevo</h3>
                <Tableau step={steps[index + 1]} columns={columns} marks={false} />
              </div>
            </div>
            <div className="mx-auto w-full max-w-[22rem] lg:max-w-none">
              <p
                className="mb-2 font-hand text-2xl text-green transition-opacity duration-300"
                style={{ opacity: phase.move >= 1 ? 1 : 0 }}
              >
                {pointLabel(graph, index + 1)}
              </p>
              <GraphPanel
                graph={graph}
                upToStep={index + 1}
                segmentProgress={phase.move}
                showOptimum={false}
                compact
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * "x y" del centro de la celda del pivote dentro del contenedor del zoom, para que la cámara
 * entre justo ahí aunque el tablero esté desplazado (pantallas angostas).
 */
function usePivotOrigin(
  ref: React.RefObject<HTMLDivElement | null>,
  stage: number, // cada etapa agrega filas o columnas al tablero: hay que volver a medir
): { origin: string; dx: number; dy: number } {
  const [state, setState] = useState({ origin: "50% 50%", dx: 0, dy: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const box = ref.current;
      const cell = box?.querySelector<HTMLElement>("[data-pivot]");
      if (!box || !cell) return;
      const saved = box.style.transform;
      box.style.transform = "none"; // medir sin la escala aplicada
      const b = box.getBoundingClientRect();
      const c = cell.getBoundingClientRect();
      const stage = box.closest("section")?.getBoundingClientRect() ?? b;
      box.style.transform = saved;
      const cx = c.left + c.width / 2;
      const cy = c.top + c.height / 2;
      setState({
        origin: `${cx - b.left}px ${cy - b.top}px`,
        // cuánto mover el pivote para que quede en el centro de la escena
        dx: stage.left + stage.width / 2 - cx,
        dy: stage.top + stage.height / 2 - cy,
      });
    };
    measure();
    window.addEventListener("resize", measure);
    const scroller = ref.current?.querySelector(".overflow-x-auto");
    scroller?.addEventListener("scroll", measure);
    document.fonts?.ready.then(measure);
    return () => {
      window.removeEventListener("resize", measure);
      scroller?.removeEventListener("scroll", measure);
    };
  }, [ref, stage]);
  return state;
}
