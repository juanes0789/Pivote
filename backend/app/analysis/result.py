"""Interpretación de la corrida: solución, holguras/excesos y casos especiales."""

from __future__ import annotations

from dataclasses import dataclass, field, replace
from fractions import Fraction
from typing import Literal

from app.domain.numbers import MValue
from app.domain.problem import Problem
from app.explain.texts import fmt_num, fmt_point, unbounded_reason
from app.solvers.big_m import (
    MAX_ITERATIONS,
    SolverRun,
    Tableau,
    TableauStep,
    pivot,
    ratio_test,
    solve_big_m,
)
from app.standardize.standard_form import StandardForm


@dataclass
class VarValue:
    name: str
    value: Fraction


@dataclass
class ConstraintStatus:
    index: int
    variable: str | None
    kind: Literal["holgura", "exceso"] | None
    value: Fraction
    active: bool


@dataclass
class Result:
    status: str
    multiple: bool
    degenerate: bool
    message: str
    variables: list[VarValue]
    z: Fraction | None
    constraints: list[ConstraintStatus]
    alternative: list[VarValue] | None = None
    alternative_steps: list[TableauStep] = field(default_factory=list)


def column_values(sf: StandardForm, step: TableauStep) -> list[Fraction]:
    values = [Fraction(0)] * len(sf.columns)
    for row, j in enumerate(step.basis):
        values[j] = step.rhs[row]
    return values


def decision_values(p: Problem, sf: StandardForm, step: TableauStep) -> list[VarValue]:
    values = column_values(sf, step)
    return [VarValue(f"X{j + 1}", values[j]) for j in range(p.n)]


def constraint_status(p: Problem, x: list[Fraction]) -> list[ConstraintStatus]:
    """Holgura/exceso de cada restricción tal como la escribió el usuario."""
    out = []
    for i in range(p.m):
        lhs = sum((a * v for a, v in zip(p.A[i], x)), Fraction(0))
        rel = p.relations[i]
        if rel == "<=":
            value, kind, var = p.b[i] - lhs, "holgura", f"S{i + 1}"
        elif rel == ">=":
            value, kind, var = lhs - p.b[i], "exceso", f"S{i + 1}"
        else:
            value, kind, var = Fraction(0), None, None
        out.append(ConstraintStatus(i, var, kind, value, value == 0))
    return out


def positive_artificials(sf: StandardForm, step: TableauStep) -> list[tuple[str, Fraction]]:
    return [
        (sf.columns[j].name, step.rhs[row])
        for row, j in enumerate(step.basis)
        if sf.columns[j].kind == "artificial" and step.rhs[row] > 0
    ]


def is_feasible(sf: StandardForm) -> bool:
    """Fase de factibilidad interna: maximizar −ΣR. Es factible si el óptimo es 0."""
    cost = [
        MValue(Fraction(-1) if col.kind == "artificial" else Fraction(0), Fraction(0))
        for col in sf.columns
    ]
    run = solve_big_m(replace(sf, cost=cost), max_iter=MAX_ITERATIONS * 4)
    return run.status == "optimal" and not positive_artificials(sf, run.steps[-1])


MAX_ALTERNATIVE_NODES = 60


def _copy(t: Tableau) -> Tableau:
    return Tableau(
        basis=list(t.basis),
        rows=[list(r) for r in t.rows],
        rhs=list(t.rhs),
        z_row=list(t.z_row),
        z_value=t.z_value,
    )


def find_alternative(sf: StandardForm, final: TableauStep):
    """Busca otra solución básica óptima con pivotes sobre no básicas de evaluador 0.

    Recorre en anchura las bases óptimas (los pivotes degenerados llevan al mismo punto,
    así que puede hacer falta más de uno). Devuelve (pasos, paso_final_alterno),
    ("ray", columna) o None.
    """
    k = decision_count(sf)
    current = column_values(sf, final)[:k]
    start = Tableau(list(final.basis), [list(r) for r in final.rows], list(final.rhs), list(final.z_row), final.z_value)
    queue: list[tuple[Tableau, list[TableauStep]]] = [(start, [])]
    visited = {tuple(sorted(start.basis))}
    ray_column = None
    while queue and len(visited) <= MAX_ALTERNATIVE_NODES:
        t, path = queue.pop(0)
        for j, col in enumerate(sf.columns):
            if j in t.basis or col.kind == "artificial" or not t.z_row[j].is_zero():
                continue
            ratios = ratio_test(t, j)
            eligible = [r for r in ratios if r.eligible]
            if not eligible:
                ray_column = ray_column if ray_column is not None else j
                continue
            best = min(r.value for r in eligible)
            for leaving in sorted((r for r in eligible if r.value == best), key=lambda r: t.basis[r.row]):
                nt = _copy(t)
                step = nt.snapshot(len(path), "iteration")
                step.entering = j
                step.entering_reason = (
                    f"Entra {col.name}: su evaluador es 0, así que puede entrar a la base sin cambiar Z."
                )
                step.ratios = ratios
                step.leaving_row = leaving.row
                step.pivot = nt.rows[leaving.row][j]
                step.leaving_reason = (
                    f"Sale {sf.columns[nt.basis[leaving.row]].name}: tiene la menor razón, "
                    f"{fmt_num(nt.rhs[leaving.row])} ÷ {fmt_num(step.pivot)} = {fmt_num(best)}."
                )
                step.degenerate = best == 0
                step.operations = pivot(nt, leaving.row, j)
                key = tuple(sorted(nt.basis))
                if key in visited:
                    continue
                visited.add(key)
                new_path = path + [step]
                alt_final = nt.snapshot(len(new_path), "final")
                if column_values(sf, alt_final)[:k] != current:
                    return new_path + [alt_final], alt_final
                queue.append((nt, new_path))
    if ray_column is not None:
        return "ray", ray_column
    return None


def decision_count(sf: StandardForm) -> int:
    return sum(1 for c in sf.columns if c.kind == "decision")


def build_result(p: Problem, sf: StandardForm, run: SolverRun) -> Result:
    last = run.steps[-1]
    x = [v.value for v in decision_values(p, sf, last)]

    if run.status == "iteration_limit":
        return Result(
            status="iteration_limit",
            multiple=False,
            degenerate=False,
            message=f"Se alcanzó el límite de {MAX_ITERATIONS} iteraciones sin llegar al óptimo.",
            variables=decision_values(p, sf, last),
            z=None,
            constraints=[],
        )

    artificials = positive_artificials(sf, last)
    if run.status == "unbounded" and artificials and not is_feasible(sf):
        return infeasible_result(p, sf, last, artificials)

    if run.status == "unbounded":
        name = sf.columns[run.unbounded_column].name
        return Result(
            status="unbounded",
            multiple=False,
            degenerate=False,
            message="La solución no está acotada: "
            + unbounded_reason(name, sf.minimize)[0].lower()
            + unbounded_reason(name, sf.minimize)[1:],
            variables=decision_values(p, sf, last),
            z=None,
            constraints=[],
        )

    if artificials:
        return infeasible_result(p, sf, last, artificials)

    z_max = last.z_value.a
    z = -z_max if sf.minimize else z_max
    variables = decision_values(p, sf, last)
    zero_basics = [
        sf.columns[j].name
        for row, j in enumerate(last.basis)
        if last.rhs[row] == 0 and sf.columns[j].kind != "artificial"
    ]
    degenerate = bool(zero_basics) or any(s.degenerate for s in run.steps)

    multiple = False
    alternative = None
    alternative_steps: list[TableauStep] = []
    alt = find_alternative(sf, last)
    if alt is None:
        message = f"Solución óptima única: Z = {fmt_num(z)}."
    elif alt[0] == "ray":
        multiple = True
        message = (
            f"Hay soluciones óptimas múltiples: Z = {fmt_num(z)} a lo largo de un rayo que parte de "
            f"({fmt_point(x)}) en la dirección en que crece {sf.columns[alt[1]].name}."
        )
    else:
        multiple = True
        alternative_steps, alt_final = alt
        alternative = decision_values(p, sf, alt_final)
        message = (
            f"Hay soluciones óptimas múltiples: Z = {fmt_num(z)} en todo el segmento entre "
            f"({fmt_point(x)}) y ({fmt_point([v.value for v in alternative])})."
        )

    if zero_basics:
        if len(zero_basics) == 1:
            message += f" Solución degenerada: hay una variable básica en 0 ({zero_basics[0]})."
        else:
            message += f" Solución degenerada: hay variables básicas en 0 ({', '.join(zero_basics)})."
    elif degenerate:
        message += " Hubo un empate en la razón mínima durante las iteraciones (degeneración temporal)."

    return Result(
        status="optimal",
        multiple=multiple,
        degenerate=degenerate,
        message=message,
        variables=variables,
        z=z,
        constraints=constraint_status(p, x),
        alternative=alternative,
        alternative_steps=alternative_steps,
    )


def infeasible_result(p, sf, last, artificials) -> Result:
    detail = "; ".join(
        f"la artificial {name} quedó en {fmt_num(value)} > 0" for name, value in artificials
    )
    rows = ", ".join(name[1:] for name, _ in artificials)
    return Result(
        status="infeasible",
        multiple=False,
        degenerate=False,
        message=(
            f"El problema no tiene solución factible: {detail}. "
            f"Ningún punto cumple la restricción {rows} junto con las demás."
        ),
        variables=decision_values(p, sf, last),
        z=None,
        constraints=[],
    )
