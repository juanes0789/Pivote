import type { components } from "../../api/schema";
import { fmtFrac, subText } from "../../lib/format";
import { expr } from "../../lib/problemText";
import { niceTicks } from "../../lib/ticks";
import { useProblem } from "../../store/problem";

type Graph = components["schemas"]["GraphOut"];

const W = 520;
const H = 420;
const M = { l: 46, r: 18, t: 18, b: 38 };
const INK = "#22262B";
const BLUE = "#1F4FD1";
const GREEN = "#138A4A";
const RED = "#D23A2E";

const num = (s: string) => {
  const [n, d] = s.split("/");
  return Number(n) / (d === undefined ? 1 : Number(d));
};

/** Método gráfico: región factible, restricciones, vértices, recta de Z y recorrido del simplex. */
export function GraphPanel({
  graph,
  upToStep,
  compact = false,
}: {
  graph: Graph;
  upToStep?: number;
  compact?: boolean;
}) {
  const mode = useProblem((s) => s.numMode);
  const xmax = num(graph.xmax);
  const ymax = num(graph.ymax);
  const X = (x: number) => M.l + (x / xmax) * (W - M.l - M.r);
  const Y = (y: number) => H - M.b - (y / ymax) * (H - M.t - M.b);
  const P = (q: string[]) => [X(num(q[0])), Y(num(q[1]))] as const;
  const xt = niceTicks(xmax).filter((t) => t <= xmax + 1e-9);
  const yt = niceTicks(ymax).filter((t) => t <= ymax + 1e-9);
  const minor = (ts: number[]) => ts.slice(0, -1).map((t, i) => (t + ts[i + 1]) / 2);
  const path = graph.path.filter((pt) => upToStep === undefined || pt.step <= upToStep);
  const current = path[path.length - 1];
  const onBox = (q: string[]) => Math.abs(num(q[0]) - xmax) < 1e-9 || Math.abs(num(q[1]) - ymax) < 1e-9;
  const fmt = (s: string) => fmtFrac(s, mode);

  return (
    <figure className="flex flex-col gap-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Método gráfico">
        <defs>
          <pattern id="feasible-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="9" stroke={BLUE} strokeWidth="1.2" strokeOpacity="0.35" />
          </pattern>
          <marker
            id="arrow-green"
            markerUnits="userSpaceOnUse"
            markerWidth="12"
            markerHeight="12"
            refX="10"
            refY="6"
            orient="auto"
          >
            <path d="M0,0 L12,6 L0,12 z" fill={GREEN} />
          </marker>
        </defs>
        <g stroke="#F0F1F3">
          {minor(xt).map((t) => (
            <line key={`mx${t}`} x1={X(t)} x2={X(t)} y1={Y(0)} y2={Y(ymax)} />
          ))}
          {minor(yt).map((t) => (
            <line key={`my${t}`} x1={X(0)} x2={X(xmax)} y1={Y(t)} y2={Y(t)} />
          ))}
        </g>
        <g stroke="#DFE2E6">
          {xt.slice(1).map((t) => (
            <line key={`gx${t}`} x1={X(t)} x2={X(t)} y1={Y(0)} y2={Y(ymax)} />
          ))}
          {yt.slice(1).map((t) => (
            <line key={`gy${t}`} x1={X(0)} x2={X(xmax)} y1={Y(t)} y2={Y(t)} />
          ))}
        </g>

        {graph.polygon.length > 0 && (
          <>
            <polygon points={graph.polygon.map((q) => P(q).join(",")).join(" ")} fill={BLUE} fillOpacity={0.16} />
            <polygon points={graph.polygon.map((q) => P(q).join(",")).join(" ")} fill="url(#feasible-hatch)" />
            {graph.polygon.map((q, i) => {
              const r = graph.polygon[(i + 1) % graph.polygon.length];
              const [x1, y1] = P(q);
              const [x2, y2] = P(r);
              const open = graph.region === "unbounded" && onBox(q) && onBox(r);
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={BLUE}
                  strokeWidth={2}
                  strokeDasharray={open ? "5 5" : undefined}
                  strokeOpacity={open ? 0.5 : 1}
                />
              );
            })}
          </>
        )}

        {graph.lines.map((l) => {
          if (!l.p1 || !l.p2) return null;
          const [x1, y1] = P(l.p1);
          const [x2, y2] = P(l.p2);
          const tx = x1 + 0.88 * (x2 - x1);
          const ty = y1 + 0.88 * (y2 - y1);
          return (
            <g key={l.index}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={INK}
                strokeWidth={1.5}
                strokeDasharray={l.redundant ? "6 4" : undefined}
              />
              <text x={tx + 5} y={ty - 5} fontSize={12} fontWeight={600} fill={INK}>
                R{l.index + 1}
              </text>
            </g>
          );
        })}

        {graph.z_line && (
          <g>
            <line {...lineProps(P(graph.z_line[0]), P(graph.z_line[1]))} stroke={RED} strokeWidth={2.6} />
          </g>
        )}
        {graph.optimal_segment && (
          <line
            {...lineProps(P(graph.optimal_segment[0]), P(graph.optimal_segment[1]))}
            stroke={RED}
            strokeWidth={5}
            strokeLinecap="round"
            strokeOpacity={0.75}
          />
        )}

        {path.length > 1 && (
          <polyline
            points={path.map((pt) => [X(num(pt.x)), Y(num(pt.y))].join(",")).join(" ")}
            fill="none"
            stroke={GREEN}
            strokeWidth={3}
            markerEnd="url(#arrow-green)"
          />
        )}

        <line x1={X(0)} y1={Y(0)} x2={X(0)} y2={Y(ymax)} stroke={INK} strokeWidth={2} />
        <line x1={X(0)} y1={Y(0)} x2={X(xmax)} y2={Y(0)} stroke={INK} strokeWidth={2} />
        <g fontSize={11} fill="#6B7178">
          {xt.map((t) => (
            <text key={`tx${t}`} x={X(t)} y={Y(0) + 16} textAnchor="middle">
              {t}
            </text>
          ))}
          {yt.map((t) =>
            t === 0 ? null : (
              <text key={`ty${t}`} x={X(0) - 7} y={Y(t) + 4} textAnchor="end">
                {t}
              </text>
            ),
          )}
        </g>
        <text x={W - M.r} y={Y(0) - 6} textAnchor="end" fontSize={13} fontWeight={600} fill={INK}>
          X₁
        </text>
        <text x={X(0) + 6} y={M.t + 4} fontSize={13} fontWeight={600} fill={INK}>
          X₂
        </text>

        {graph.vertices.map((v) => {
          const [x, y] = [X(num(v.x)), Y(num(v.y))];
          return (
            <g key={v.label}>
              <circle
                cx={x}
                cy={y}
                r={v.optimal ? 6 : 4.5}
                fill={v.optimal ? RED : INK}
                stroke="#fff"
                strokeWidth={v.optimal ? 2 : 0}
              />
              <text x={x + 7} y={y - 7} fontSize={12} fontWeight={700} fill={v.optimal ? RED : INK}>
                {v.label}
              </text>
            </g>
          );
        })}

        {path.map((pt) => (
          <circle
            key={pt.step}
            cx={X(num(pt.x))}
            cy={Y(num(pt.y))}
            r={pt === current ? 5.5 : 3.5}
            fill={pt.feasible ? GREEN : "#fff"}
            stroke={GREEN}
            strokeWidth={2}
          />
        ))}

        {graph.region === "empty" && (
          <text
            x={(X(0) + X(xmax)) / 2}
            y={(Y(0) + Y(ymax)) / 2}
            textAnchor="middle"
            fontSize={15}
            fontWeight={600}
            fill={RED}
          >
            Región factible vacía
          </text>
        )}
        {graph.region === "unbounded" && (
          <text x={X(xmax) - 6} y={Y(ymax) + 16} textAnchor="end" fontSize={12} fill={BLUE}>
            la región continúa →
          </text>
        )}
      </svg>

      {current && !current.feasible && (
        <p className="text-sm text-green">
          El punto actual ({fmt(current.x)}, {fmt(current.y)}) aún no es factible: hay artificiales en la base.
        </p>
      )}

      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {graph.polygon.length > 0 && (
          <span className="inline-flex items-center gap-2">
            <svg width="22" height="14" aria-hidden>
              <rect width="22" height="14" fill={BLUE} fillOpacity={0.16} stroke={BLUE} strokeWidth="1.5" />
              <rect width="22" height="14" fill="url(#feasible-hatch)" />
            </svg>
            Región factible (sombreada)
          </span>
        )}
        {graph.z_line && (
          <span className="inline-flex items-center gap-2">
            <svg width="22" height="14" aria-hidden>
              <line x1="0" y1="7" x2="22" y2="7" stroke={RED} strokeWidth="2.6" />
            </svg>
            Recta de isoutilidad en el óptimo
          </span>
        )}
        {graph.path.length > 0 && (
          <span className="inline-flex items-center gap-2">
            <svg width="22" height="14" aria-hidden>
              <line x1="0" y1="7" x2="22" y2="7" stroke={GREEN} strokeWidth="3" />
            </svg>
            Recorrido del simplex
          </span>
        )}
      </div>
      <figcaption className="flex flex-col gap-1 text-sm">
        {graph.lines.map((l) => (
          <span key={l.index} className={l.redundant ? "text-soft" : ""}>
            {subText(l.label)}
            {l.redundant ? " (redundante)" : ""}
          </span>
        ))}
        {graph.z_line && (
          <span className="text-red">
            Recta de Z en el óptimo (isoutilidad): {expr(graph.c)} ={" "}
            {fmt(graph.vertices.find((v) => v.optimal)?.z ?? "0")}
          </span>
        )}
      </figcaption>

      {!compact && graph.vertices.length > 0 && (
        <table className="num w-full max-w-md border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-soft">
              <th className="border-b-2 border-ink px-2 py-1.5 text-left font-semibold">Vértice</th>
              <th className="border-b-2 border-ink px-2 py-1.5 text-right font-semibold">(X₁, X₂)</th>
              <th className="border-b-2 border-ink px-2 py-1.5 text-right font-semibold">Z</th>
            </tr>
          </thead>
          <tbody>
            {graph.vertices.map((v) => (
              <tr key={v.label} className={v.optimal ? "font-semibold text-red" : ""}>
                <td className="border-b border-line px-2 py-1.5">
                  {v.label}
                  {v.optimal ? " · óptimo" : ""}
                </td>
                <td className="border-b border-line px-2 py-1.5 text-right">
                  ({fmt(v.x)}, {fmt(v.y)})
                </td>
                <td className="border-b border-line px-2 py-1.5 text-right">{fmt(v.z)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </figure>
  );
}

function lineProps(a: readonly [number, number], b: readonly [number, number]) {
  return { x1: a[0], y1: a[1], x2: b[0], y2: b[1] };
}
