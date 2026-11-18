"""Paso 0: llevar el problema a la forma estándar de Gran M (siempre como Max)."""

from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
from typing import Literal

from app.domain.numbers import M, MValue
from app.domain.problem import Problem
from app.explain.texts import MINUS, fmt_constraint, fmt_expr, fmt_num

ColumnKind = Literal["decision", "slack", "surplus", "artificial"]
FLIP = {"<=": ">=", ">=": "<=", "=": "="}


@dataclass
class Column:
    name: str
    kind: ColumnKind
    constraint: int | None  # índice 0-based de la restricción que la originó


@dataclass
class StandardForm:
    columns: list[Column]
    A: list[list[Fraction]]
    b: list[Fraction]
    cost: list[MValue]  # coeficientes de la función a MAXIMIZAR
    basis: list[int]  # columna básica de cada fila
    negated_rows: list[int]
    minimize: bool
    relations: list[str]  # relaciones tras normalizar el lado derecho
    notes: list[str]


def to_standard_form(p: Problem) -> StandardForm:
    n, m = p.n, p.m
    decision_names = [f"X{j + 1}" for j in range(n)]
    notes: list[str] = []

    minimize = p.sense == "min"
    c = [-x for x in p.c] if minimize else list(p.c)
    if minimize:
        notes.append(
            f"Minimizar Z equivale a maximizar {MINUS}Z: "
            f"Max ({MINUS}Z) = {fmt_expr(c, decision_names)}."
        )

    # 1. Lados derechos negativos: multiplicar la restricción por −1.
    rows = [list(r) for r in p.A]
    b = list(p.b)
    relations = list(p.relations)
    negated: list[int] = []
    for i in range(m):
        if b[i] < 0:
            rows[i] = [-a for a in rows[i]]
            b[i] = -b[i]
            relations[i] = FLIP[relations[i]]
            negated.append(i)
            notes.append(
                f"La restricción {i + 1} tenía lado derecho {fmt_num(p.b[i])}; "
                f"se multiplicó por {MINUS}1: {fmt_constraint(rows[i], decision_names, relations[i], b[i])}."
            )

    # 2. Columnas de holgura/exceso (S) y luego artificiales (R), numeradas por restricción.
    columns = [Column(name, "decision", None) for name in decision_names]
    s_cols: dict[int, int] = {}
    for i, rel in enumerate(relations):
        if rel in ("<=", ">="):
            s_cols[i] = len(columns)
            columns.append(Column(f"S{i + 1}", "slack" if rel == "<=" else "surplus", i))
    r_cols: dict[int, int] = {}
    for i, rel in enumerate(relations):
        if rel in (">=", "="):
            r_cols[i] = len(columns)
            columns.append(Column(f"R{i + 1}", "artificial", i))

    width = len(columns)
    A = [[Fraction(0)] * width for _ in range(m)]
    basis: list[int] = []
    for i in range(m):
        A[i][:n] = rows[i]
        rel = relations[i]
        if rel == "<=":
            A[i][s_cols[i]] = Fraction(1)
            basis.append(s_cols[i])
            notes.append(f"Restricción {i + 1} (≤): se suma la holgura S{i + 1}.")
        elif rel == ">=":
            A[i][s_cols[i]] = Fraction(-1)
            A[i][r_cols[i]] = Fraction(1)
            basis.append(r_cols[i])
            notes.append(
                f"Restricción {i + 1} (≥): se resta el exceso S{i + 1} y se suma la artificial R{i + 1}."
            )
        else:
            A[i][r_cols[i]] = Fraction(1)
            basis.append(r_cols[i])
            notes.append(f"Restricción {i + 1} (=): se suma la artificial R{i + 1}.")

    cost = [MValue.from_fraction(x) for x in c] + [MValue(Fraction(0), Fraction(0))] * (width - n)
    for j in r_cols.values():
        cost[j] = -M
    if r_cols:
        notes.append(
            "Cada artificial entra a la función objetivo con −M (penalización): "
            "si el óptimo la deja en un valor positivo, el problema no tiene solución factible."
        )

    return StandardForm(
        columns=columns,
        A=A,
        b=b,
        cost=cost,
        basis=basis,
        negated_rows=negated,
        minimize=minimize,
        relations=relations,
        notes=notes,
    )
