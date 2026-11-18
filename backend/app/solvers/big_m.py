"""Simplex de tablero con Gran M. Guarda cada iteración para mostrarla paso a paso."""

from __future__ import annotations

from dataclasses import dataclass, field
from fractions import Fraction
from typing import Literal

from app.domain.numbers import ZERO, MValue
from app.explain import texts
from app.standardize.standard_form import StandardForm

MAX_ITERATIONS = 50


@dataclass
class Ratio:
    row: int
    value: Fraction | None
    eligible: bool
    note: str


@dataclass
class RowOp:
    """Una operación de fila con su resultado, para mostrarla aplicada paso a paso.

    Los vectores traen las columnas del tablero y, al final, el lado derecho.
    `operand` es |factor|·(fila pivote ya escalada); el signo va en `operand_label`.
    """

    label: str  # "F1 ← F1 − (5)·F2"
    target: str  # "F1" o "R0"
    kind: Literal["scale", "eliminate"]
    operand_label: str  # "÷ 20", "− (5)·F2", "+ (80)·F2", "− M·F1"
    before: list[MValue]
    operand: list[MValue] | None
    after: list[MValue]


def _vec(row: list[Fraction], rhs: Fraction) -> list[MValue]:
    return [MValue.from_fraction(v) for v in row] + [MValue.from_fraction(rhs)]


def _zvec(z_row: list[MValue], z_value: MValue) -> list[MValue]:
    return list(z_row) + [z_value]


def _eliminate_op(target: str, coef_text: str, negative: bool, source: str, before, operand, after) -> RowOp:
    sign = "+" if negative else texts.MINUS
    coef = coef_text if coef_text == "M" else f"({coef_text})"
    return RowOp(
        label=texts.row_op(target, coef_text, negative, source),
        target=target,
        kind="eliminate",
        operand_label=f"{sign} {coef}·{source}",
        before=before,
        operand=operand,
        after=after,
    )


@dataclass
class TableauStep:
    """Estado del tablero ANTES del pivote de la iteración (o el tablero final)."""

    index: int
    kind: Literal["initial", "iteration", "final"]
    basis: list[int]
    rows: list[list[Fraction]]
    rhs: list[Fraction]
    z_row: list[MValue]
    z_value: MValue
    entering: int | None = None
    entering_reason: str | None = None
    ratios: list[Ratio] | None = None
    leaving_row: int | None = None
    leaving_reason: str | None = None
    pivot: Fraction | None = None
    operations: list[RowOp] = field(default_factory=list)
    prep_operations: list[RowOp] = field(default_factory=list)
    degenerate: bool = False


@dataclass
class SolverRun:
    status: Literal["optimal", "infeasible", "unbounded", "iteration_limit"]
    steps: list[TableauStep]
    unbounded_column: int | None = None


@dataclass
class Tableau:
    """Estado mutable del tablero."""

    basis: list[int]
    rows: list[list[Fraction]]
    rhs: list[Fraction]
    z_row: list[MValue]
    z_value: MValue

    def snapshot(self, index: int, kind: str) -> TableauStep:
        return TableauStep(
            index=index,
            kind=kind,  # type: ignore[arg-type]
            basis=list(self.basis),
            rows=[list(r) for r in self.rows],
            rhs=list(self.rhs),
            z_row=list(self.z_row),
            z_value=self.z_value,
        )


def initial_tableau(sf: StandardForm) -> tuple[Tableau, list[RowOp]]:
    """Renglón 0 = −c, y luego se anulan las M de las columnas básicas (artificiales)."""
    t = Tableau(
        basis=list(sf.basis),
        rows=[list(r) for r in sf.A],
        rhs=list(sf.b),
        z_row=[-c for c in sf.cost],
        z_value=ZERO,
    )
    ops: list[RowOp] = []
    for i, j in enumerate(t.basis):
        coef = t.z_row[j]
        if coef.is_zero():
            continue
        before = _zvec(t.z_row, t.z_value)
        size = abs_m(coef)
        operand = [size * x for x in t.rows[i]] + [size * t.rhs[i]]
        t.z_row = [z - coef * a for z, a in zip(t.z_row, t.rows[i])]
        t.z_value = t.z_value - coef * t.rhs[i]
        ops.append(
            _eliminate_op(
                "R0", texts.fmt_mvalue(size), coef.is_negative(), f"F{i + 1}",
                before, operand, _zvec(t.z_row, t.z_value),
            )
        )
    return t, ops


def abs_m(v: MValue) -> MValue:
    return -v if v.is_negative() else v


def pivot(t: Tableau, r: int, c: int) -> list[RowOp]:
    """Pivotea sobre (r, c), actualiza la base y devuelve cada operación de fila con su resultado."""
    ops: list[RowOp] = []
    src = f"F{r + 1}"
    p = t.rows[r][c]
    if p != 1:
        before = _vec(t.rows[r], t.rhs[r])
        t.rows[r] = [a / p for a in t.rows[r]]
        t.rhs[r] = t.rhs[r] / p
        ops.append(
            RowOp(
                label=f"{src} ← {src} / {texts.fmt_num(p)}",
                target=src,
                kind="scale",
                operand_label=f"÷ {texts.fmt_num(p)}",
                before=before,
                operand=None,
                after=_vec(t.rows[r], t.rhs[r]),
            )
        )
    pivot_row = _vec(t.rows[r], t.rhs[r])
    for i in range(len(t.rows)):
        if i == r:
            continue
        k = t.rows[i][c]
        if k == 0:
            continue
        before = _vec(t.rows[i], t.rhs[i])
        t.rows[i] = [a - k * b for a, b in zip(t.rows[i], t.rows[r])]
        t.rhs[i] = t.rhs[i] - k * t.rhs[r]
        ops.append(
            _eliminate_op(
                f"F{i + 1}", texts.fmt_num(abs(k)), k < 0, src,
                before, [v * abs(k) for v in pivot_row], _vec(t.rows[i], t.rhs[i]),
            )
        )
    kz = t.z_row[c]
    if not kz.is_zero():
        before = _zvec(t.z_row, t.z_value)
        size = abs_m(kz)
        operand = [size * v.a for v in pivot_row]  # la fila pivote no tiene M
        t.z_row = [z - kz * a for z, a in zip(t.z_row, t.rows[r])]
        t.z_value = t.z_value - kz * t.rhs[r]
        ops.append(
            _eliminate_op(
                "R0", texts.fmt_mvalue(size), kz.is_negative(), src,
                before, operand, _zvec(t.z_row, t.z_value),
            )
        )
    t.basis[r] = c
    return ops


def choose_entering(t: Tableau, bland: bool = False) -> int | None:
    """Dantzig (evaluador más negativo); con bland=True, el primer índice con evaluador negativo."""
    best: int | None = None
    for j, z in enumerate(t.z_row):
        if j in t.basis or not z.is_negative():
            continue
        if bland:
            return j
        if best is None or z < t.z_row[best]:
            best = j
    return best


def ratio_test(t: Tableau, c: int) -> list[Ratio]:
    ratios = []
    for i, row in enumerate(t.rows):
        coef = row[c]
        if coef > 0:
            ratios.append(Ratio(row=i, value=t.rhs[i] / coef, eligible=True, note=""))
        else:
            ratios.append(Ratio(row=i, value=None, eligible=False, note=texts.RATIO_INELIGIBLE))
    return ratios


def solve_big_m(sf: StandardForm, max_iter: int = MAX_ITERATIONS) -> SolverRun:
    names = [col.name for col in sf.columns]
    t, prep = initial_tableau(sf)
    steps: list[TableauStep] = []
    seen_bases: set[tuple[int, ...]] = set()
    bland = False  # se activa si una base se repite: la regla de Bland garantiza que no hay ciclos

    for iteration in range(max_iter + 1):
        key = tuple(sorted(t.basis))
        if key in seen_bases:
            bland = True
        seen_bases.add(key)
        entering = choose_entering(t, bland)
        if entering is None:
            final = t.snapshot(len(steps), "final")
            final.degenerate = any(v == 0 for v in t.rhs)
            if not steps:
                final.prep_operations = prep
            steps.append(final)
            return SolverRun(status="optimal", steps=steps)
        if iteration == max_iter:
            break

        step = t.snapshot(len(steps), "initial" if not steps else "iteration")
        if not steps:
            step.prep_operations = prep
        step.entering = entering
        step.entering_reason = (
            texts.bland_reason(names[entering], t.z_row[entering])
            if bland
            else texts.entering_reason(names[entering], t.z_row[entering])
        )
        step.ratios = ratio_test(t, entering)
        eligible = [r for r in step.ratios if r.eligible]
        if not eligible:
            step.leaving_reason = texts.unbounded_reason(names[entering], sf.minimize)
            steps.append(step)
            return SolverRun(status="unbounded", steps=steps, unbounded_column=entering)

        best = min(r.value for r in eligible)
        tied = [r for r in eligible if r.value == best]
        leaving = min(tied, key=lambda r: t.basis[r.row])  # Bland: menor índice de variable
        others = [names[t.basis[r.row]] for r in tied if r is not leaving]
        step.leaving_row = leaving.row
        step.pivot = t.rows[leaving.row][entering]
        step.leaving_reason = texts.leaving_reason(
            names[t.basis[leaving.row]], t.rhs[leaving.row], step.pivot, best, others
        )
        step.degenerate = bool(others) or best == 0
        step.operations = pivot(t, leaving.row, entering)
        steps.append(step)

    return SolverRun(status="iteration_limit", steps=steps)
