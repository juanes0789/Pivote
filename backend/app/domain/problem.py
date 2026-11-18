"""Modelo del problema tal como lo escribe el usuario, y su validación."""

from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
from typing import Literal

from pydantic import BaseModel

from app.domain.numbers import parse_number

MAX_VARIABLES = 10
MAX_CONSTRAINTS = 10

Relation = Literal["<=", ">=", "="]


class ConstraintIn(BaseModel):
    coefficients: list[str]
    relation: Relation
    rhs: str


class ProblemIn(BaseModel):
    sense: Literal["max", "min"]
    objective: list[str]
    constraints: list[ConstraintIn]


@dataclass
class FieldError:
    path: list[str | int]
    message: str


class ProblemValidationError(Exception):
    def __init__(self, errors: list[FieldError]):
        super().__init__("; ".join(e.message for e in errors))
        self.errors = errors


@dataclass
class Problem:
    sense: str
    c: list[Fraction]
    A: list[list[Fraction]]
    relations: list[str]
    b: list[Fraction]

    @property
    def n(self) -> int:
        return len(self.c)

    @property
    def m(self) -> int:
        return len(self.b)


def parse_problem(p: ProblemIn) -> Problem:
    """Convierte y valida. Reúne todos los errores antes de fallar."""
    errors: list[FieldError] = []
    n = len(p.objective)
    m = len(p.constraints)

    if n < 1:
        errors.append(FieldError(["objective"], "Agrega al menos una variable."))
    elif n > MAX_VARIABLES:
        errors.append(FieldError(["objective"], f"Máximo {MAX_VARIABLES} variables (hay {n})."))
    if m < 1:
        errors.append(FieldError(["constraints"], "Agrega al menos una restricción."))
    elif m > MAX_CONSTRAINTS:
        errors.append(
            FieldError(["constraints"], f"Máximo {MAX_CONSTRAINTS} restricciones (hay {m}).")
        )

    def number(text: str, path: list[str | int]) -> Fraction:
        try:
            return parse_number(text)
        except ValueError as exc:
            errors.append(FieldError(path, str(exc)))
            return Fraction(0)

    c = [number(t, ["objective", j]) for j, t in enumerate(p.objective)]
    A: list[list[Fraction]] = []
    b: list[Fraction] = []
    for i, con in enumerate(p.constraints):
        if len(con.coefficients) != n:
            errors.append(
                FieldError(
                    ["constraints", i, "coefficients"],
                    f"La restricción {i + 1} tiene {len(con.coefficients)} coeficientes, "
                    f"pero el problema tiene {n} variables.",
                )
            )
            A.append([Fraction(0)] * n)
        else:
            A.append(
                [number(t, ["constraints", i, "coefficients", j]) for j, t in enumerate(con.coefficients)]
            )
        b.append(number(con.rhs, ["constraints", i, "rhs"]))

    if errors:
        raise ProblemValidationError(errors)
    return Problem(
        sense=p.sense,
        c=c,
        A=A,
        relations=[con.relation for con in p.constraints],
        b=b,
    )
