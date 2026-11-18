from app.analysis.result import build_result
from app.domain.problem import parse_problem
from app.solvers.big_m import solve_big_m
from app.standardize.standard_form import to_standard_form
from tests.helpers import make_problem


def solve(p):
    pp = parse_problem(p)
    sf = to_standard_form(pp)
    return build_result(pp, sf, solve_big_m(sf))


def test_zero_row_inconsistent():
    r = solve(make_problem("max", [1, 0], [([0, 0], ">=", 5)]))
    assert r.status == "infeasible"


def test_zero_row_consistent():
    r = solve(make_problem("max", [1, 0], [([0, 0], "<=", 5)]))
    assert r.status == "unbounded"
    r = solve(make_problem("max", [-1, 0], [([0, 0], "<=", 5)]))
    assert r.status == "optimal"


def test_artificial_basic_at_zero_is_feasible():
    r = solve(make_problem("max", [1, 1], [([1, 1], "=", 2), ([1, -1], "=", 0), ([1, 0], "<=", 5)]))
    assert r.status == "optimal"
    assert {v.name: v.value for v in r.variables} == {"X1": 1, "X2": 1}
    assert r.z == 2
    assert r.multiple is False


def test_min_z_sign():
    r = solve(make_problem("min", [1], [([1], ">=", 3)]))
    assert r.status == "optimal" and r.z == 3


def test_equality_constraint_status():
    r = solve(make_problem("max", [1, 1], [([1, 1], "=", 2)]))
    eq = r.constraints[0]
    assert eq.kind is None and eq.variable is None and eq.active is True


def test_negated_constraint_reports_original_excess():
    # −x1 − 2x2 ≥ −4 se resuelve como x1 + 2x2 ≤ 4, pero se reporta como exceso de la original
    r = solve(make_problem("min", [4, 1], [([3, 1], "=", 3), ([4, 3], ">=", 6), ([-1, -2], ">=", -4)]))
    third = r.constraints[2]
    assert third.kind == "exceso" and third.variable == "S3"
