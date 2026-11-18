"""Hallazgos de la revisión final de la fase 2."""

from fractions import Fraction as F

from app.analysis.result import build_result
from app.analysis.sensitivity import sensitivity
from app.domain.problem import parse_problem
from app.graphical.geometry import graph_2d
from app.solvers.big_m import solve_big_m
from app.standardize.standard_form import to_standard_form
from tests.helpers import make_problem


def run(p):
    pp = parse_problem(p)
    sf = to_standard_form(pp)
    r = solve_big_m(sf)
    res = build_result(pp, sf, r)
    return pp, sf, r, res


def sens(p):
    pp, sf, r, res = run(p)
    return sensitivity(pp, sf, r.steps[-1], res)


def contains(rng, value):
    return (rng.low is None or rng.low <= value) and (rng.high is None or value <= rng.high)


def test_sensitivity_artificial_basic_at_zero_equalities():
    s = sens(make_problem("max", [3, 2], [([1, 1], "=", 4), ([1, -1], "=", 4)]))
    assert [(v.cost_range.low, v.cost_range.high) for v in s.variables] == [(None, None), (None, None)]
    # la base actual no admite cambiar b2 sin volverse infactible
    assert (s.constraints[1].rhs_range.low, s.constraints[1].rhs_range.high) == (4, 4)


def test_sensitivity_artificial_basic_at_zero_mixed():
    s = sens(make_problem("max", [2, 1], [([1, 1], "<=", 4), ([1, 0], "=", 4)]))
    for v, c in zip(s.variables, [2, 1]):
        assert contains(v.cost_range, c)
    assert all("al menos −" not in v.interpretation for v in s.variables)


def test_sensitivity_negative_rhs_degenerate():
    s = sens(make_problem("max", [-1, 6], [([6, 0], "<=", 6), ([-1, 1], "<=", -1)]))
    for v, c in zip(s.variables, [-1, 6]):
        assert contains(v.cost_range, c), (v.name, v.cost_range)
    assert all("al menos −" not in v.interpretation for v in s.variables)


def test_isoprofit_line_when_optimum_is_origin():
    pp, sf, r, res = run(make_problem("min", [5, 5], [([5, -2], "<=", 6)]))
    g = graph_2d(pp, sf, r.steps, res)
    assert res.z == 0
    assert g.z_line is not None
    for x, y in g.z_line:
        assert 5 * x + 5 * y == 0


def test_path_points_inside_graph_box():
    pp, sf, r, res = run(make_problem("max", [-3, 0], [([2, 6], "=", 17), ([2, 3], "=", 15)]))
    g = graph_2d(pp, sf, r.steps, res)
    for pt in g.path:
        assert 0 <= pt.x <= g.xmax and 0 <= pt.y <= g.ymax, (pt.x, pt.y, g.xmax, g.ymax)


def test_pdf_large_tableau_uses_landscape_and_small_text():
    from app.api.routes import compute
    from app.api.schemas import SolveRequest
    from app.report.pdf import build_source

    n = m = 10
    problem = {
        "sense": "min",
        "objective": [str(j + 1) for j in range(n)],
        "constraints": [
            {"coefficients": [str((i + j) % 4 + 1) for j in range(n)], "relation": ">=", "rhs": str(10 + i)}
            for i in range(m)
        ],
    }
    pp, resp = compute(SolveRequest(problem=problem, mode="steps"))
    source = build_source(pp, resp)
    assert "flipped: true" in source
    assert "#text(size: 5" in source or "#text(size: 4" in source


def test_pdf_with_m_dominated_reduced_cost():
    from fastapi.testclient import TestClient

    from app.main import app

    p = {
        "sense": "max",
        "objective": ["-1", "6"],
        "constraints": [
            {"coefficients": ["6", "0"], "relation": "<=", "rhs": "6"},
            {"coefficients": ["-1", "1"], "relation": "<=", "rhs": "-1"},
        ],
    }
    client = TestClient(app)
    body = client.post("/api/v1/solve", json={"problem": p, "mode": "steps"}).json()
    assert body["sensitivity"]["variables"][1]["reduced_cost"] is None
    r = client.post("/api/v1/report/pdf", json={"problem": p, "mode": "steps"})
    assert r.status_code == 200
