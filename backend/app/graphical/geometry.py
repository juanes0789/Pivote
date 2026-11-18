"""Método gráfico (n = 2) con aritmética exacta: región factible, vértices, recta de Z y recorrido."""

from __future__ import annotations

import math
from dataclasses import dataclass
from fractions import Fraction
from typing import Literal

from app.analysis.result import Result, column_values, positive_artificials
from app.domain.problem import Problem
from app.explain.texts import fmt_constraint
from app.solvers.big_m import TableauStep
from app.standardize.standard_form import StandardForm

Point = tuple[Fraction, Fraction]
NAMES = ["X₁", "X₂"]


@dataclass
class Line:
    index: int
    label: str
    a1: Fraction
    a2: Fraction
    b: Fraction
    relation: str
    p1: Point | None
    p2: Point | None
    redundant: bool


@dataclass
class Vertex:
    label: str
    x: Fraction
    y: Fraction
    z: Fraction
    optimal: bool


@dataclass
class PathPoint:
    step: int
    x: Fraction
    y: Fraction
    feasible: bool


@dataclass
class GraphData:
    xmax: Fraction
    ymax: Fraction
    lines: list[Line]
    region: Literal["bounded", "unbounded", "empty"]
    polygon: list[Point]
    vertices: list[Vertex]
    z_line: tuple[Point, Point] | None
    optimal_segment: tuple[Point, Point] | None
    path: list[PathPoint]
    c: tuple[Fraction, Fraction]
    sense: str


# --- utilidades geométricas ------------------------------------------------------


def _satisfies(a1: Fraction, a2: Fraction, rel: str, b: Fraction, pt: Point) -> bool:
    lhs = a1 * pt[0] + a2 * pt[1]
    return lhs <= b if rel == "<=" else lhs >= b if rel == ">=" else lhs == b


def _feasible(p: Problem, pt: Point) -> bool:
    if pt[0] < 0 or pt[1] < 0:
        return False
    return all(_satisfies(r[0], r[1], rel, b, pt) for r, rel, b in zip(p.A, p.relations, p.b))


def _intersection(l1: tuple, l2: tuple) -> Point | None:
    """Intersección de a1x + a2y = b con c1x + c2y = d (None si son paralelas)."""
    (a1, a2, b), (c1, c2, d) = l1, l2
    det = a1 * c2 - a2 * c1
    if det == 0:
        return None
    return ((b * c2 - a2 * d) / det, (a1 * d - b * c1) / det)


def _clip(polygon: list[Point], a1: Fraction, a2: Fraction, b: Fraction) -> list[Point]:
    """Sutherland–Hodgman: conserva la parte del polígono con a1x + a2y ≤ b."""
    out: list[Point] = []
    n = len(polygon)
    for k in range(n):
        cur, nxt = polygon[k], polygon[(k + 1) % n]
        fc = a1 * cur[0] + a2 * cur[1] - b
        fn = a1 * nxt[0] + a2 * nxt[1] - b
        if fc <= 0:
            out.append(cur)
        if (fc < 0 < fn) or (fn < 0 < fc):
            t = fc / (fc - fn)
            out.append((cur[0] + t * (nxt[0] - cur[0]), cur[1] + t * (nxt[1] - cur[1])))
    dedup: list[Point] = []
    for pt in out:
        if not dedup or dedup[-1] != pt:
            dedup.append(pt)
    if len(dedup) > 1 and dedup[0] == dedup[-1]:
        dedup.pop()
    return dedup


def _segment_in_box(a1, a2, b, xmax, ymax, xmin=Fraction(0), ymin=Fraction(0)) -> tuple[Point, Point] | None:
    """Tramo de la recta a1x + a2y = b dentro de la caja [xmin,xmax]×[ymin,ymax]."""
    if a1 == 0 and a2 == 0:
        return None
    pts: set[Point] = set()
    for edge in ((1, 0, xmin), (1, 0, xmax), (0, 1, ymin), (0, 1, ymax)):
        q = _intersection((a1, a2, b), tuple(Fraction(v) for v in edge))
        if q and xmin <= q[0] <= xmax and ymin <= q[1] <= ymax:
            pts.add(q)
    if len(pts) < 2:
        return None
    ordered = sorted(pts)
    return ordered[0], ordered[-1]


def _region_unbounded(p: Problem) -> bool:
    """¿Existe una dirección d ≥ 0, d ≠ 0, que cumpla todas las restricciones homogéneas?"""
    candidates = [(Fraction(1), Fraction(0)), (Fraction(0), Fraction(1))]
    for (a1, a2) in p.A:
        for d in ((a2, -a1), (-a2, a1)):
            if d[0] >= 0 and d[1] >= 0 and d != (0, 0):
                candidates.append(d)
    for d in candidates:
        if all(_satisfies(r[0], r[1], rel, Fraction(0), d) for r, rel in zip(p.A, p.relations)):
            return True
    return False


def _box_extent(values: list[Fraction], intercepts: list[Fraction]) -> Fraction:
    base = max(values, default=Fraction(0))
    cap = 2 * base if base > 0 else None
    extra = [v for v in intercepts if v >= 0 and (cap is None or v <= cap)]
    raw = max([base, *extra], default=Fraction(0))
    if raw == 0:
        return Fraction(10)
    return Fraction(math.ceil(raw * Fraction(5, 4)))


# --- método gráfico --------------------------------------------------------------


def graph_2d(p: Problem, sf: StandardForm, steps: list[TableauStep], result: Result) -> GraphData | None:
    if p.n != 2:
        return None
    c = (p.c[0], p.c[1])
    eqs = [(r[0], r[1], b) for r, b in zip(p.A, p.b) if not (r[0] == 0 and r[1] == 0)]
    axes = [(Fraction(1), Fraction(0), Fraction(0)), (Fraction(0), Fraction(1), Fraction(0))]
    all_lines = eqs + axes

    # Vértices reales: intersecciones factibles de pares de rectas.
    found: list[Point] = []
    crossings: list[Point] = []
    for i in range(len(all_lines)):
        for j in range(i + 1, len(all_lines)):
            q = _intersection(all_lines[i], all_lines[j])
            if q is None:
                continue
            if q[0] >= 0 and q[1] >= 0:
                crossings.append(q)
            if _feasible(p, q) and q not in found:
                found.append(q)

    empty = not found or result.status == "infeasible"
    unbounded = not empty and (result.status == "unbounded" or _region_unbounded(p))

    # Puntos del recorrido del simplex (pueden estar fuera de la región si hay artificiales).
    path_points = []
    for step in steps:
        values = column_values(sf, step)
        path_points.append((values[0], values[1]))
    reference = (crossings if empty else found) + path_points
    x_icepts = [b / a1 for a1, a2, b in eqs if a1 != 0]
    y_icepts = [b / a2 for a1, a2, b in eqs if a2 != 0]
    xmax = _box_extent([q[0] for q in reference], x_icepts)
    ymax = _box_extent([q[1] for q in reference], y_icepts)
    if unbounded:
        xmax, ymax = 2 * xmax, 2 * ymax

    # Región: la caja recortada por cada semiplano.
    def region(skip: int | None = None) -> list[Point]:
        poly = [(Fraction(0), Fraction(0)), (xmax, Fraction(0)), (xmax, ymax), (Fraction(0), ymax)]
        for i, ((a1, a2), rel, b) in enumerate(zip(p.A, p.relations, p.b)):
            if i == skip:
                continue
            if rel in ("<=", "="):
                poly = _clip(poly, a1, a2, b)
            if rel in (">=", "="):
                poly = _clip(poly, -a1, -a2, -b)
            if not poly:
                break
        return poly

    polygon: list[Point] = region() if not empty else []

    # Vértices ordenados alrededor del centro, empezando por el origen si es vértice.
    vertices: list[Vertex] = []
    if found and not empty:
        cx = sum(q[0] for q in found) / len(found)
        cy = sum(q[1] for q in found) / len(found)
        ordered = sorted(found, key=lambda q: math.atan2(float(q[1] - cy), float(q[0] - cx)))
        origin = (Fraction(0), Fraction(0))
        if origin in ordered:
            k = ordered.index(origin)
            ordered = ordered[k:] + ordered[:k]
        letters = iter("ABCDEFGHIJKLMNPQRSTUVWXYZ")
        for q in ordered:
            z = c[0] * q[0] + c[1] * q[1]
            optimal = result.status == "optimal" and result.z is not None and z == result.z
            vertices.append(Vertex("O" if q == origin else next(letters), q[0], q[1], z, optimal))

    lines = []
    for i, ((a1, a2), rel, b) in enumerate(zip(p.A, p.relations, p.b)):
        # Redundante: quitarla no cambia la región factible.
        redundant = not empty and set(region(skip=i)) == set(polygon)
        seg = _segment_in_box(a1, a2, b, xmax, ymax)
        lines.append(
            Line(
                index=i,
                label=f"R{i + 1}: {fmt_constraint([a1, a2], NAMES, '=', b)}",
                a1=a1,
                a2=a2,
                b=b,
                relation=rel,
                p1=seg[0] if seg else None,
                p2=seg[1] if seg else None,
                redundant=redundant,
            )
        )

    z_line = None
    if result.status == "optimal" and result.z is not None:
        z_line = _segment_in_box(c[0], c[1], result.z, xmax, ymax)
        if z_line is None:
            # La recta solo toca la caja en un punto (p. ej. óptimo en el origen): se dibuja un tramo
            # que sale un poco del primer cuadrante para que se vea.
            z_line = _segment_in_box(c[0], c[1], result.z, xmax, ymax, -xmax / 8, -ymax / 8)

    optimal_segment = None
    if result.multiple and result.alternative:
        a = (result.variables[0].value, result.variables[1].value)
        b2 = (result.alternative[0].value, result.alternative[1].value)
        optimal_segment = (a, b2)

    path = []
    for step in steps:
        values = column_values(sf, step)
        path.append(PathPoint(step.index, values[0], values[1], not positive_artificials(sf, step)))

    return GraphData(
        xmax=xmax,
        ymax=ymax,
        lines=lines,
        region="empty" if empty else "unbounded" if unbounded else "bounded",
        polygon=polygon,
        vertices=vertices,
        z_line=z_line,
        optimal_segment=optimal_segment,
        path=path,
        c=c,
        sense=p.sense,
    )
