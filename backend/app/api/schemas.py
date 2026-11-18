"""Contrato JSON de la API. El frontend genera sus tipos a partir de estos modelos."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel

from app.analysis.result import Result
from app.domain.numbers import MValue, fmt_fraction
from app.analysis.compare import Comparison
from app.analysis.sensitivity import Range, Sensitivity
from app.solvers.revised import RevisedStep
from app.domain.problem import ProblemIn
from app.graphical.geometry import GraphData
from app.solvers.big_m import RowOp, TableauStep
from app.standardize.standard_form import StandardForm


Method = Literal["big_m", "revised", "both"]


class SolveRequest(BaseModel):
    problem: ProblemIn
    method: Method = "big_m"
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
    method: Method
    status: Literal["optimal", "infeasible", "unbounded", "iteration_limit"]
    multiple: bool
    degenerate: bool
    message: str
    standard_form: StandardFormOut
    steps: list[StepOut] | None
    alternative_steps: list[StepOut] | None
    solution: SolutionOut
    iterations: int
    graph: GraphOut | None
    graph_notice: str | None
    sensitivity: SensitivityOut | None
    revised_steps: list[RevisedStepOut] | None
    comparison: ComparisonOut | None


class LineOut(BaseModel):
    index: int
    label: str
    a1: str
    a2: str
    b: str
    relation: str
    p1: list[str] | None
    p2: list[str] | None
    redundant: bool


class VertexOut(BaseModel):
    label: str
    x: str
    y: str
    z: str
    optimal: bool


class PathPointOut(BaseModel):
    step: int
    x: str
    y: str
    feasible: bool


class GraphOut(BaseModel):
    xmax: str
    ymax: str
    lines: list[LineOut]
    region: Literal["bounded", "unbounded", "empty"]
    polygon: list[list[str]]
    vertices: list[VertexOut]
    z_line: list[list[str]] | None
    optimal_segment: list[list[str]] | None
    path: list[PathPointOut]
    c: list[str]
    sense: Literal["max", "min"]


class RangeOut(BaseModel):
    low: str | None
    high: str | None


class ConstraintSensOut(BaseModel):
    index: int
    shadow_price: str
    rhs: str
    rhs_range: RangeOut
    active: bool
    interpretation: str


class VariableSensOut(BaseModel):
    name: str
    value: str
    basic: bool
    reduced_cost: str | None
    cost: str
    cost_range: RangeOut
    interpretation: str


class SensitivityOut(BaseModel):
    constraints: list[ConstraintSensOut]
    variables: list[VariableSensOut]
    notes: list[str]


class RevisedStepOut(BaseModel):
    index: int
    kind: Literal["initial", "iteration", "final"]
    basis: list[str]
    B: list[list[str]]
    B_inv: list[list[str]]
    c_B: list[MValueOut]
    x_B: list[str]
    z: MValueOut
    y: list[MValueOut]
    evaluators: list[MValueOut]
    column: list[str] | None
    E: list[list[str]] | None
    tableau: StepOut


class ComparisonRowOut(BaseModel):
    iteration: int
    basis_big_m: list[str]
    basis_revised: list[str]
    entering: str
    leaving: str
    z_big_m: MValueOut
    z_revised: MValueOut


class ComparisonOut(BaseModel):
    rows: list[ComparisonRowOut]
    iterations_big_m: int
    iterations_revised: int
    entries_per_iteration_big_m: int
    entries_per_iteration_revised: int
    same_path: bool
    summary: str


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


def _pt(q) -> list[str]:
    return [fmt_fraction(q[0]), fmt_fraction(q[1])]


def graph_out(g: GraphData) -> GraphOut:
    return GraphOut(
        xmax=fmt_fraction(g.xmax),
        ymax=fmt_fraction(g.ymax),
        lines=[
            LineOut(
                index=l.index,
                label=l.label,
                a1=fmt_fraction(l.a1),
                a2=fmt_fraction(l.a2),
                b=fmt_fraction(l.b),
                relation=l.relation,
                p1=None if l.p1 is None else _pt(l.p1),
                p2=None if l.p2 is None else _pt(l.p2),
                redundant=l.redundant,
            )
            for l in g.lines
        ],
        region=g.region,
        polygon=[_pt(q) for q in g.polygon],
        vertices=[
            VertexOut(label=v.label, x=fmt_fraction(v.x), y=fmt_fraction(v.y), z=fmt_fraction(v.z), optimal=v.optimal)
            for v in g.vertices
        ],
        z_line=None if g.z_line is None else [_pt(q) for q in g.z_line],
        optimal_segment=None if g.optimal_segment is None else [_pt(q) for q in g.optimal_segment],
        path=[PathPointOut(step=pt.step, x=fmt_fraction(pt.x), y=fmt_fraction(pt.y), feasible=pt.feasible) for pt in g.path],
        c=[fmt_fraction(g.c[0]), fmt_fraction(g.c[1])],
        sense=g.sense,  # type: ignore[arg-type]
    )


def _range(r: Range) -> RangeOut:
    return RangeOut(
        low=None if r.low is None else fmt_fraction(r.low),
        high=None if r.high is None else fmt_fraction(r.high),
    )


def sensitivity_out(s: Sensitivity) -> SensitivityOut:
    return SensitivityOut(
        constraints=[
            ConstraintSensOut(
                index=c.index,
                shadow_price=fmt_fraction(c.shadow_price),
                rhs=fmt_fraction(c.rhs),
                rhs_range=_range(c.rhs_range),
                active=c.active,
                interpretation=c.interpretation,
            )
            for c in s.constraints
        ],
        variables=[
            VariableSensOut(
                name=v.name,
                value=fmt_fraction(v.value),
                basic=v.basic,
                reduced_cost=None if v.reduced_cost is None else fmt_fraction(v.reduced_cost),
                cost=fmt_fraction(v.cost),
                cost_range=_range(v.cost_range),
                interpretation=v.interpretation,
            )
            for v in s.variables
        ],
        notes=s.notes,
    )


def _mat(M) -> list[list[str]]:
    return [[fmt_fraction(v) for v in row] for row in M]


def revised_step_out(sf: StandardForm, s: RevisedStep) -> RevisedStepOut:
    return RevisedStepOut(
        index=s.index,
        kind=s.kind,
        basis=[sf.columns[j].name for j in s.basis],
        B=_mat(s.B),
        B_inv=_mat(s.B_inv),
        c_B=[_m(v) for v in s.c_B],
        x_B=[fmt_fraction(v) for v in s.x_B],
        z=_m(s.z),
        y=[_m(v) for v in s.y],
        evaluators=[_m(v) for v in s.evaluators],
        column=None if s.column is None else [fmt_fraction(v) for v in s.column],
        E=None if s.E is None else _mat(s.E),
        tableau=step_out(sf, s.tableau),
    )


def comparison_out(c: Comparison) -> ComparisonOut:
    return ComparisonOut(
        rows=[
            ComparisonRowOut(
                iteration=r.iteration,
                basis_big_m=r.basis_big_m,
                basis_revised=r.basis_revised,
                entering=r.entering,
                leaving=r.leaving,
                z_big_m=_m(r.z_big_m),
                z_revised=_m(r.z_revised),
            )
            for r in c.rows
        ],
        iterations_big_m=c.iterations_big_m,
        iterations_revised=c.iterations_revised,
        entries_per_iteration_big_m=c.entries_per_iteration_big_m,
        entries_per_iteration_revised=c.entries_per_iteration_revised,
        same_path=c.same_path,
        summary=c.summary,
    )


def solve_response(
    sf: StandardForm,
    steps: list[TableauStep],
    result: Result,
    mode: str,
    graph: GraphData | None = None,
    n: int = 2,
    sensitivity: Sensitivity | None = None,
    method: str = "big_m",
    revised: list[RevisedStep] | None = None,
    comparison: Comparison | None = None,
) -> SolveResponse:
    def vars_out(vs):
        return [VarValueOut(name=v.name, value=fmt_fraction(v.value)) for v in vs]

    with_steps = mode == "steps"
    return SolveResponse(
        method=method,  # type: ignore[arg-type]
        status=result.status,  # type: ignore[arg-type]
        multiple=result.multiple,
        degenerate=result.degenerate,
        message=result.message,
        standard_form=StandardFormOut(
            columns=[ColumnOut(name=c.name, kind=c.kind, constraint=c.constraint) for c in sf.columns],
            notes=sf.notes,
            minimize=sf.minimize,
        ),
        steps=[step_out(sf, s) for s in steps] if with_steps and method != "revised" else None,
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
        graph=None if graph is None else graph_out(graph),
        graph_notice=None
        if n == 2
        else f"El método gráfico solo aplica con 2 variables (este problema tiene {n}).",
        sensitivity=None if sensitivity is None else sensitivity_out(sensitivity),
        revised_steps=[revised_step_out(sf, s) for s in revised] if with_steps and revised else None,
        comparison=None if comparison is None else comparison_out(comparison),
    )
