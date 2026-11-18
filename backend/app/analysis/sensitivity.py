"""Análisis de sensibilidad a partir del tablero óptimo (Clases 12_1 y 12_2 del curso).

Todo se calcula en la forma interna (Max, restricciones con lado derecho ≥ 0) y luego se
traduce al problema tal como lo escribió el usuario (Min y restricciones negadas).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from fractions import Fraction

from app.analysis.result import Result, column_values
from app.domain.problem import Problem
from app.explain.texts import fmt_num
from app.solvers.big_m import TableauStep
from app.standardize.standard_form import StandardForm


@dataclass
class Range:
    low: Fraction | None  # None = −∞
    high: Fraction | None  # None = ∞


@dataclass
class ConstraintSens:
    index: int
    shadow_price: Fraction
    rhs: Fraction
    rhs_range: Range
    active: bool
    interpretation: str


@dataclass
class VariableSens:
    name: str
    value: Fraction
    basic: bool
    reduced_cost: Fraction | None  # None: dominado por M (la variable no puede crecer)
    cost: Fraction
    cost_range: Range
    interpretation: str


@dataclass
class Sensitivity:
    constraints: list[ConstraintSens]
    variables: list[VariableSens]
    notes: list[str] = field(default_factory=list)


def _interval(lows: list[Fraction], highs: list[Fraction]) -> tuple[Fraction | None, Fraction | None]:
    """Δ' permitido: el mayor de los límites inferiores y el menor de los superiores."""
    return (max(lows) if lows else None, min(highs) if highs else None)


def _shift(base: Fraction, lo: Fraction | None, hi: Fraction | None, flip: bool) -> Range:
    """Intervalo del parámetro del usuario: base + Δ, con Δ = Δ' o Δ = −Δ' (flip)."""
    if not flip:
        return Range(None if lo is None else base + lo, None if hi is None else base + hi)
    return Range(None if hi is None else base - hi, None if lo is None else base - lo)


def _range_text(r: Range) -> str:
    if r.low is None and r.high is None:
        return "tome cualquier valor"
    if r.low is None:
        return f"sea menor o igual a {fmt_num(r.high)}"
    if r.high is None:
        return f"sea mayor o igual a {fmt_num(r.low)}"
    return f"esté entre {fmt_num(r.low)} y {fmt_num(r.high)}"


def sensitivity(p: Problem, sf: StandardForm, final: TableauStep, result: Result) -> Sensitivity | None:
    if result.status != "optimal":
        return None
    m = len(final.rows)
    flip_obj = sf.minimize
    # B⁻¹: columnas del tablero final que en el inicial formaban la identidad.
    binv = [[final.rows[k][sf.basis[i]] for i in range(m)] for k in range(m)]
    c_b = [sf.cost[j].a for j in final.basis]  # costos internos sin M
    x_b = list(final.rhs)
    # Artificiales que quedaron básicas en 0 (solución degenerada con = o ≥): deben seguir en 0.
    art_rows = [k for k in range(m) if sf.columns[final.basis[k]].kind == "artificial"]

    constraints: list[ConstraintSens] = []
    for i in range(m):
        negated = i in sf.negated_rows
        y = sum((c_b[k] * binv[k][i] for k in range(m)), Fraction(0))
        shadow = y * (-1 if negated else 1) * (-1 if flip_obj else 1)
        d = [binv[k][i] for k in range(m)]
        if any(d[k] != 0 for k in art_rows):
            lo, hi = Fraction(0), Fraction(0)  # cualquier cambio sacaría la artificial de 0
        else:
            lo, hi = _interval(
                [-x_b[k] / d[k] for k in range(m) if d[k] > 0 and k not in art_rows],
                [-x_b[k] / d[k] for k in range(m) if d[k] < 0 and k not in art_rows],
            )
        rhs_range = _shift(p.b[i], lo, hi, negated)
        status = result.constraints[i]
        if rhs_range.low is not None and rhs_range.low == rhs_range.high:
            text = (
                f"El lado derecho de la restricción {i + 1} no puede cambiar sin que la base actual deje de ser "
                f"factible (solución degenerada): el precio sombra {fmt_num(shadow)} solo vale para este valor exacto."
            )
        elif shadow != 0:
            verb = "aumenta" if shadow > 0 else "disminuye"
            text = (
                f"Cada unidad adicional en el lado derecho de la restricción {i + 1} {verb} Z en "
                f"{fmt_num(abs(shadow))}, mientras el lado derecho {_range_text(rhs_range)}."
            )
        elif not status.active:
            text = (
                f"La restricción {i + 1} es no activa: tiene {status.kind} de {fmt_num(status.value)}, "
                f"así que una unidad más no cambia Z (precio sombra 0). La base sigue siendo factible "
                f"mientras el lado derecho {_range_text(rhs_range)}."
            )
        else:
            text = (
                f"La restricción {i + 1} es activa pero su precio sombra es 0: un cambio pequeño en su "
                f"lado derecho no altera Z (mientras {_range_text(rhs_range)})."
            )
        constraints.append(ConstraintSens(i, shadow, p.b[i], rhs_range, status.active, text))

    values = column_values(sf, final)
    nonbasic = [
        k for k, col in enumerate(sf.columns) if k not in final.basis and col.kind != "artificial"
    ]
    variables: list[VariableSens] = []
    for j in range(p.n):
        name = f"X{j + 1}"
        c = p.c[j]
        e = final.z_row[j]  # evaluador con M: si su parte M es positiva, ningún cambio de cⱼ lo vuelve negativo
        e_j = e.a
        # Solo limitan las no básicas con evaluador sin M (las dominadas por +M nunca se vuelven atractivas).
        finite = [k for k in nonbasic if final.z_row[k].b == 0]
        if j in final.basis:
            r = final.basis.index(j)
            lo, hi = _interval(
                [-final.z_row[k].a / final.rows[r][k] for k in finite if final.rows[r][k] > 0],
                [-final.z_row[k].a / final.rows[r][k] for k in finite if final.rows[r][k] < 0],
            )
            cost_range = _shift(c, lo, hi, flip_obj)
            text = (
                f"{name} está en la base (vale {fmt_num(values[j])}). La solución óptima no cambia mientras "
                f"su coeficiente {_range_text(cost_range)}; Z sí cambia con él."
            )
        elif e.b > 0:
            cost_range = Range(None, None)
            text = (
                f"{name} vale 0 y ningún cambio en su coeficiente la vuelve conveniente: las restricciones no le "
                "permiten crecer sin perder la factibilidad."
            )
        else:
            cost_range = _shift(c, None, e_j, flip_obj)
            if flip_obj:
                text = (
                    f"{name} no entra en la solución (vale 0). Su costo tendría que bajar al menos "
                    f"{fmt_num(e_j)} para que convenga incluirla."
                )
            else:
                text = (
                    f"{name} no entra en la solución (vale 0). Su utilidad tendría que aumentar al menos "
                    f"{fmt_num(e_j)} para que convenga incluirla."
                )
        reduced = None if (j not in final.basis and e.b > 0) else e_j
        variables.append(VariableSens(name, values[j], j in final.basis, reduced, c, cost_range, text))

    notes = []
    if result.degenerate:
        notes.append("La solución es degenerada: los precios sombra pueden no ser únicos.")
    if result.multiple:
        notes.append("Hay óptimos múltiples: los rangos corresponden a la solución básica mostrada.")
    return Sensitivity(constraints, variables, notes)
