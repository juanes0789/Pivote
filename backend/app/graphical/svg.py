"""SVG estático del método gráfico (para el PDF). Mismo dibujo que la interfaz, sin interacción."""

from __future__ import annotations

import math
from fractions import Fraction
from html import escape

from app.api.schemas import GraphOut

W, H = 520, 420
ML, MR, MT, MB = 46, 18, 18, 38
INK, BLUE, GREEN, RED, GRID = "#22262B", "#1F4FD1", "#138A4A", "#D23A2E", "#DFE2E6"


def _num(s: str) -> float:
    return float(Fraction(s))


def _ticks(maximum: float, target: int = 7) -> list[float]:
    if maximum <= 0:
        return [0.0, 1.0]
    rough = maximum / target
    power = 10 ** math.floor(math.log10(rough))
    step = next((m * power for m in (1, 2, 2.5, 5, 10) if m * power >= rough), 10 * power)
    ticks, v = [], 0.0
    while v <= maximum + 1e-9:
        ticks.append(round(v, 10))
        v += step
    return ticks


def _label(v: float) -> str:
    return str(int(v)) if v == int(v) else f"{v:g}"


def graph_svg(g: GraphOut) -> str:
    xmax, ymax = _num(g.xmax), _num(g.ymax)

    def X(x: float) -> float:
        return ML + x / xmax * (W - ML - MR)

    def Y(y: float) -> float:
        return H - MB - y / ymax * (H - MT - MB)

    def P(q: list[str]) -> tuple[float, float]:
        return X(_num(q[0])), Y(_num(q[1]))

    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
        f'font-family="Helvetica, Arial, sans-serif">',
        f'<rect width="{W}" height="{H}" fill="#FFFFFF"/>',
    ]
    xt, yt = _ticks(xmax), _ticks(ymax)
    for t in xt[1:]:
        out.append(f'<line x1="{X(t):.1f}" y1="{Y(0):.1f}" x2="{X(t):.1f}" y2="{Y(ymax):.1f}" stroke="{GRID}"/>')
    for t in yt[1:]:
        out.append(f'<line x1="{X(0):.1f}" y1="{Y(t):.1f}" x2="{X(xmax):.1f}" y2="{Y(t):.1f}" stroke="{GRID}"/>')

    if g.polygon:
        pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in (P(q) for q in g.polygon))
        out.append(f'<polygon points="{pts}" fill="{BLUE}" fill-opacity="0.18" stroke="{BLUE}" stroke-width="2"/>')

    for line in g.lines:
        if line.p1 is None or line.p2 is None:
            continue
        (x1, y1), (x2, y2) = P(line.p1), P(line.p2)
        dash = ' stroke-dasharray="6 4"' if line.redundant else ""
        out.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{INK}" stroke-width="1.5"{dash}/>')
        tx, ty = x1 + 0.88 * (x2 - x1), y1 + 0.88 * (y2 - y1)
        out.append(f'<text x="{tx + 5:.1f}" y="{ty - 5:.1f}" font-size="12" font-weight="bold" fill="{INK}">R{line.index + 1}</text>')

    if g.z_line:
        (x1, y1), (x2, y2) = P(g.z_line[0]), P(g.z_line[1])
        out.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{RED}" stroke-width="2.6"/>')
    if g.optimal_segment:
        (x1, y1), (x2, y2) = P(g.optimal_segment[0]), P(g.optimal_segment[1])
        out.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{RED}" stroke-width="5" stroke-opacity="0.75"/>')
    if len(g.path) > 1:
        pts = " ".join(f"{X(_num(p.x)):.1f},{Y(_num(p.y)):.1f}" for p in g.path)
        out.append(f'<polyline points="{pts}" fill="none" stroke="{GREEN}" stroke-width="3"/>')

    out.append(f'<line x1="{X(0):.1f}" y1="{Y(0):.1f}" x2="{X(0):.1f}" y2="{Y(ymax):.1f}" stroke="{INK}" stroke-width="2"/>')
    out.append(f'<line x1="{X(0):.1f}" y1="{Y(0):.1f}" x2="{X(xmax):.1f}" y2="{Y(0):.1f}" stroke="{INK}" stroke-width="2"/>')
    for t in xt:
        out.append(f'<text x="{X(t):.1f}" y="{Y(0) + 16:.1f}" font-size="11" fill="#6B7178" text-anchor="middle">{_label(t)}</text>')
    for t in yt[1:]:
        out.append(f'<text x="{X(0) - 7:.1f}" y="{Y(t) + 4:.1f}" font-size="11" fill="#6B7178" text-anchor="end">{_label(t)}</text>')
    out.append(f'<text x="{W - MR}" y="{Y(0) - 6:.1f}" font-size="13" font-weight="bold" text-anchor="end" fill="{INK}">X1</text>')
    out.append(f'<text x="{X(0) + 6:.1f}" y="{MT + 4}" font-size="13" font-weight="bold" fill="{INK}">X2</text>')

    for v in g.vertices:
        x, y = X(_num(v.x)), Y(_num(v.y))
        color = RED if v.optimal else INK
        out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{6 if v.optimal else 4.5}" fill="{color}"/>')
        label = f"{v.label} (Z = {escape(v.z)})" if v.optimal else v.label
        out.append(f'<text x="{x + 7:.1f}" y="{y - 7:.1f}" font-size="12" font-weight="bold" fill="{color}">{label}</text>')

    if g.region == "empty":
        out.append(
            f'<text x="{(X(0) + X(xmax)) / 2:.1f}" y="{(Y(0) + Y(ymax)) / 2:.1f}" font-size="15" '
            f'font-weight="bold" text-anchor="middle" fill="{RED}">Región factible vacía</text>'
        )
    out.append("</svg>")
    return "\n".join(out)
