"""Simplex revisado con B⁻¹ explícita (presentación de la Clase 11_1 del curso).

En cada iteración se recalcula todo desde la matriz A original:
x_B = B⁻¹b, Z = c_B B⁻¹b, c_B B⁻¹, evaluadores c_B B⁻¹A − c y la columna B⁻¹aⱼ.
B⁻¹ se actualiza con la matriz elemental E (B⁻¹ ← E·B⁻¹). Usa las mismas reglas de
entrada y salida que Gran M, así que recorre las mismas bases.
"""

from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
from typing import Literal

from app.domain.numbers import ZERO, MValue
from app.explain import texts
from app.solvers.big_m import MAX_ITERATIONS, Ratio, SolverRun, TableauStep
from app.standardize.standard_form import StandardForm

Matrix = list[list[Fraction]]


@dataclass
class RevisedStep:
    index: int
    kind: Literal["initial", "iteration", "final"]
    basis: list[int]
    B: Matrix
    B_inv: Matrix
    c_B: list[MValue]
    x_B: list[Fraction]
    z: MValue
    y: list[MValue]  # c_B B⁻¹
    evaluators: list[MValue]  # c_B B⁻¹A − c
    column: list[Fraction] | None  # B⁻¹aⱼ de la entrante
    E: Matrix | None
    tableau: TableauStep  # tablero revisado completo [B⁻¹A | B⁻¹b] con renglón 0

    # La decisión de la iteración (entrante, razones, saliente) vive en el tablero.
    @property
    def entering(self) -> int | None:
        return self.tableau.entering

    @property
    def leaving_row(self) -> int | None:
        return self.tableau.leaving_row


@dataclass
class RevisedRun:
    status: Literal["optimal", "infeasible", "unbounded", "iteration_limit"]
    steps: list[RevisedStep]
    unbounded_column: int | None = None


def as_solver_run(run: RevisedRun) -> SolverRun:
    return SolverRun(status=run.status, steps=[s.tableau for s in run.steps], unbounded_column=run.unbounded_column)


def _matvec(M: Matrix, v: list[Fraction]) -> list[Fraction]:
    return [sum((a * b for a, b in zip(row, v)), Fraction(0)) for row in M]


def _matmul(X: Matrix, Y: Matrix) -> Matrix:
    cols = list(zip(*Y))
    return [[sum((a * b for a, b in zip(row, col)), Fraction(0)) for col in cols] for row in X]


def _identity(m: int) -> Matrix:
    return [[Fraction(1 if i == j else 0) for j in range(m)] for i in range(m)]


def solve_revised(sf: StandardForm, max_iter: int = MAX_ITERATIONS) -> RevisedRun:
    A, b, cost = sf.A, sf.b, sf.cost
    m, width = len(A), len(sf.columns)
    names = [c.name for c in sf.columns]
    basis = list(sf.basis)
    B_inv = _identity(m)  # la base inicial (holguras y artificiales) es la identidad
    steps: list[RevisedStep] = []
    seen: set[tuple[int, ...]] = set()
    bland = False

    for iteration in range(max_iter + 1):
        key = tuple(sorted(basis))
        if key in seen:
            bland = True
        seen.add(key)

        B = [[A[r][j] for j in basis] for r in range(m)]
        x_B = _matvec(B_inv, b)
        c_B = [cost[j] for j in basis]
        y = [sum((c_B[k] * B_inv[k][i] for k in range(m)), ZERO) for i in range(m)]
        evaluators = [sum((y[i] * A[i][j] for i in range(m)), ZERO) - cost[j] for j in range(width)]
        z = sum((c_B[k] * x_B[k] for k in range(m)), ZERO)
        rows = [[sum((B_inv[r][i] * A[i][j] for i in range(m)), Fraction(0)) for j in range(width)] for r in range(m)]

        candidates = [j for j in range(width) if j not in basis and evaluators[j].is_negative()]
        entering = None
        if candidates:
            entering = candidates[0] if bland else min(candidates, key=lambda j: (evaluators[j], j))

        kind = "final" if entering is None else ("initial" if not steps else "iteration")
        tableau = TableauStep(
            index=len(steps), kind=kind, basis=list(basis), rows=rows, rhs=list(x_B),
            z_row=evaluators, z_value=z,
        )
        step = RevisedStep(
            index=len(steps), kind=kind, basis=list(basis), B=B, B_inv=[list(r) for r in B_inv],
            c_B=c_B, x_B=x_B, z=z, y=y, evaluators=evaluators, column=None, E=None, tableau=tableau,
        )
        if entering is None:
            tableau.degenerate = any(v == 0 for v in x_B)
            steps.append(step)
            return RevisedRun("optimal", steps)
        if iteration == max_iter:
            break

        column = [row[entering] for row in rows]  # = B⁻¹aⱼ
        step.column = column
        tableau.entering = entering
        tableau.entering_reason = (
            texts.bland_reason(names[entering], evaluators[entering])
            if bland
            else texts.entering_reason(names[entering], evaluators[entering])
        )
        ratios = [
            Ratio(i, x_B[i] / column[i], True, "") if column[i] > 0 else Ratio(i, None, False, texts.RATIO_INELIGIBLE)
            for i in range(m)
        ]
        tableau.ratios = ratios
        eligible = [r for r in ratios if r.eligible]
        if not eligible:
            tableau.leaving_reason = texts.unbounded_reason(names[entering], sf.minimize)
            steps.append(step)
            return RevisedRun("unbounded", steps, unbounded_column=entering)

        best = min(r.value for r in eligible)
        tied = [r for r in eligible if r.value == best]
        leaving = min(tied, key=lambda r: basis[r.row])
        others = [names[basis[r.row]] for r in tied if r is not leaving]
        r = leaving.row
        pivot = column[r]
        tableau.leaving_row = r
        tableau.pivot = pivot
        tableau.leaving_reason = texts.leaving_reason(names[basis[r]], x_B[r], pivot, best, others)
        tableau.degenerate = bool(others) or best == 0

        E = _identity(m)
        for k in range(m):
            E[k][r] = (1 / pivot) if k == r else (-column[k] / pivot)
        step.E = E
        steps.append(step)
        B_inv = _matmul(E, B_inv)
        basis[r] = entering

    return RevisedRun("iteration_limit", steps)
