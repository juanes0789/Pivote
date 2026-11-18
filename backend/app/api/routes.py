import json
from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.analysis.result import build_result
from app.analysis.sensitivity import sensitivity
from app.api.schemas import ErrorResponse, ExampleOut, SolveRequest, SolveResponse, solve_response
from app.domain.problem import ProblemValidationError, parse_problem
from app.graphical.geometry import graph_2d
from app.solvers.big_m import solve_big_m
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
    run = solve_big_m(sf)
    result = build_result(problem, sf, run)
    graph = graph_2d(problem, sf, run.steps, result)
    sens = sensitivity(problem, sf, run.steps[-1], result)
    return solve_response(sf, run.steps, result, req.mode, graph, problem.n, sens)


@router.get("/examples", response_model=list[ExampleOut])
def examples():
    return json.loads(EXAMPLES_FILE.read_text(encoding="utf-8"))
