"""Contrato JSON de la API. El frontend genera sus tipos a partir de estos modelos."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel

from app.analysis.result import Result
from app.domain.numbers import MValue, fmt_fraction
from app.domain.problem import ProblemIn
from app.solvers.big_m import RowOp, TableauStep
from app.standardize.standard_form import StandardForm


class SolveRequest(BaseModel):
    problem: ProblemIn
    method: Literal["big_m"] = "big_m"
    mode: Literal["direct", "steps"]


class MValueOut(BaseModel):
    a: str
    b: str


class RatioOut(BaseModel):
    row: int
    value: str | None
    eligible: bool
    note: str


class RowOpOut(BaseModel):
    label: str
    target: str
    kind: Literal["scale", "eliminate"]
    operand_label: str
    before: list[MValueOut]
    operand: list[MValueOut] | None
    after: list[MValueOut]


class StepOut(BaseModel):
    index: int
    kind: Literal["initial", "iteration", "final"]
    basis: list[str]
    rows: list[list[str]]
    rhs: list[str]
    z_row: list[MValueOut]
    z_value: MValueOut
    entering: int | None
    entering_reason: str | None
    ratios: list[RatioOut] | None
    leaving_row: int | None
    leaving_reason: str | None
    pivot: str | None
    operations: list[RowOpOut]
    prep_operations: list[RowOpOut]
    degenerate: bool


class ColumnOut(BaseModel):
    name: str
    kind: Literal["decision", "slack", "surplus", "artificial"]
    constraint: int | None


class StandardFormOut(BaseModel):
    columns: list[ColumnOut]
    notes: list[str]
    minimize: bool


class VarValueOut(BaseModel):
    name: str
    value: str


class ConstraintStatusOut(BaseModel):
    index: int
    variable: str | None
    kind: Literal["holgura", "exceso"] | None
    value: str
    active: bool


class SolutionOut(BaseModel):
    variables: list[VarValueOut]
    z: str | None
    constraints: list[ConstraintStatusOut]
    alternative: list[VarValueOut] | None


class SolveResponse(BaseModel):
    status: Literal["optimal", "infeasible", "unbounded", "iteration_limit"]
    multiple: bool
    degenerate: bool
    message: str
    standard_form: StandardFormOut
    steps: list[StepOut] | None
    alternative_steps: list[StepOut] | None
    solution: SolutionOut
    iterations: int


class FieldErrorOut(BaseModel):
    path: list[str | int]
    message: str


class ErrorResponse(BaseModel):
    errors: list[FieldErrorOut]


class ExampleOut(BaseModel):
    id: int
    nombre: str
    caso: str
    problem: ProblemIn


# --- Conversión -----------------------------------------------------------------


def _m(v: MValue) -> MValueOut:
    return MValueOut(**v.to_json())


def _op(o: RowOp) -> RowOpOut:
    return RowOpOut(
        label=o.label,
        target=o.target,
        kind=o.kind,
        operand_label=o.operand_label,
        before=[_m(v) for v in o.before],
        operand=None if o.operand is None else [_m(v) for v in o.operand],
        after=[_m(v) for v in o.after],
    )


def step_out(sf: StandardForm, s: TableauStep) -> StepOut:
    return StepOut(
        index=s.index,
        kind=s.kind,
        basis=[sf.columns[j].name for j in s.basis],
        rows=[[fmt_fraction(a) for a in row] for row in s.rows],
        rhs=[fmt_fraction(v) for v in s.rhs],
        z_row=[_m(z) for z in s.z_row],
        z_value=_m(s.z_value),
        entering=s.entering,
        entering_reason=s.entering_reason,
        ratios=None
        if s.ratios is None
        else [
            RatioOut(
                row=r.row,
                value=None if r.value is None else fmt_fraction(r.value),
                eligible=r.eligible,
                note=r.note,
            )
            for r in s.ratios
        ],
        leaving_row=s.leaving_row,
        leaving_reason=s.leaving_reason,
        pivot=None if s.pivot is None else fmt_fraction(s.pivot),
        operations=[_op(o) for o in s.operations],
        prep_operations=[_op(o) for o in s.prep_operations],
        degenerate=s.degenerate,
    )


def solve_response(
    sf: StandardForm, steps: list[TableauStep], result: Result, mode: str
) -> SolveResponse:
    def vars_out(vs):
        return [VarValueOut(name=v.name, value=fmt_fraction(v.value)) for v in vs]

    with_steps = mode == "steps"
    return SolveResponse(
        status=result.status,  # type: ignore[arg-type]
        multiple=result.multiple,
        degenerate=result.degenerate,
        message=result.message,
        standard_form=StandardFormOut(
            columns=[ColumnOut(name=c.name, kind=c.kind, constraint=c.constraint) for c in sf.columns],
            notes=sf.notes,
            minimize=sf.minimize,
        ),
        steps=[step_out(sf, s) for s in steps] if with_steps else None,
        alternative_steps=[step_out(sf, s) for s in result.alternative_steps]
        if with_steps and result.alternative_steps
        else None,
        solution=SolutionOut(
            variables=vars_out(result.variables),
            z=None if result.z is None else fmt_fraction(result.z),
            constraints=[
                ConstraintStatusOut(
                    index=c.index,
                    variable=c.variable,
                    kind=c.kind,
                    value=fmt_fraction(c.value),
                    active=c.active,
                )
                for c in result.constraints
            ],
            alternative=None if result.alternative is None else vars_out(result.alternative),
        ),
        iterations=sum(1 for s in steps if s.entering is not None and s.leaving_row is not None),
    )
