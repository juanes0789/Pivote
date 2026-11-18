import json
from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.analysis.compare import compare_runs
from app.analysis.result import build_result
from app.analysis.sensitivity import sensitivity
from app.api.schemas import ErrorResponse, ExampleOut, SolveRequest, SolveResponse, solve_response
from app.domain.problem import ProblemValidationError, parse_problem
from app.graphical.geometry import graph_2d
from app.solvers.big_m import solve_big_m
from app.solvers.revised import as_solver_run, solve_revised
from app.standardize.standard_form import to_standard_form

router = APIRouter(prefix="/api/v1")

EXAMPLES_FILE = Path(__file__).parent.parent / "examples" / "problems.json"


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.post(
    "/solve",
    response_model=SolveResponse,
    responses={422: {"model": ErrorResponse, "description": "Errores de validación por campo"}},
)
def solve(req: SolveRequest):
    try:
        problem = parse_problem(req.problem)
    except ProblemValidationError as exc:
        return JSONResponse(
            status_code=422,
            content={"errors": [{"path": e.path, "message": e.message} for e in exc.errors]},
        )
    sf = to_standard_form(problem)
    big = solve_big_m(sf) if req.method in ("big_m", "both") else None
    rev = solve_revised(sf) if req.method in ("revised", "both") else None
    run = as_solver_run(rev) if req.method == "revised" else big  # corrida que define la solución
    result = build_result(problem, sf, run)
    graph = graph_2d(problem, sf, run.steps, result)
    sens = sensitivity(problem, sf, run.steps[-1], result)
    comparison = compare_runs(big, rev, sf) if big and rev else None
    return solve_response(
        sf,
        run.steps,
        result,
        req.mode,
        graph,
        problem.n,
        sens,
        method=req.method,
        revised=rev.steps if rev else None,
        comparison=comparison,
    )


@router.get("/examples", response_model=list[ExampleOut])
def examples():
    return json.loads(EXAMPLES_FILE.read_text(encoding="utf-8"))
