from fractions import Fraction as F

import pytest

from app.analysis.result import build_result
from app.domain.numbers import MValue
from app.domain.problem import parse_problem
from app.solvers.big_m import solve_big_m
from app.solvers.revised import as_solver_run, solve_revised
from app.standardize.standard_form import to_standard_form
from tests.helpers import P1, P2, P3, P4, P5, P6, P7, make_problem

CLASS_11 = make_problem(
    "max", [5, 4], [([6, 4], "<=", 24), ([1, 2], "<=", 6), ([-1, 1], "<=", 1), ([0, 1], "<=", 2)]
)
BEALE = make_problem(
    "max",
    ["3/4", -20, "1/2", -6],
    [(["1/4", -8, -1, 9], "<=", 0), (["1/2", -12, "-1/2", 3], "<=", 0), ([0, 0, 1, 0], "<=", 1)],
)


def prepare(p):
    pp = parse_problem(p)
    return pp, to_standard_form(pp)


def a_part(vs):
    return [v.a for v in vs]


def test_class_11_example():
    pp, sf = prepare(CLASS_11)
    run = solve_revised(sf)
    assert run.status == "optimal"
    r = build_result(pp, sf, as_solver_run(run))
    assert r.z == 21 and [v.value for v in r.variables] == [3, F(3, 2)]
    second = run.steps[1]  # estado tras la iteración 1 (entró X1, salió S1)
    assert second.B_inv == [
        [F(1, 6), 0, 0, 0],
        [F(-1, 6), 1, 0, 0],
        [F(1, 6), 0, 1, 0],
        [0, 0, 0, 1],
    ]
    assert a_part(second.y) == [F(5, 6), 0, 0, 0]
    assert a_part(run.steps[-1].y) == [F(3, 4), F(1, 2), 0, 0]
    assert second.z == MValue(F(20), F(0))


def test_first_step_shows_entering_column_and_E():
    _, sf = prepare(CLASS_11)
    first = solve_revised(sf).steps[0]
    assert sf.columns[first.entering].name == "X1"
    assert first.column == [6, 1, -1, 0]
    assert first.E == [[F(1, 6), 0, 0, 0], [F(-1, 6), 1, 0, 0], [F(1, 6), 0, 1, 0], [0, 0, 0, 1]]
    assert first.B == [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]


@pytest.mark.parametrize("p", [P1, P2, P3, P4, P5, P6, P7, BEALE], ids=["P1", "P2", "P3", "P4", "P5", "P6", "P7", "Beale"])
def test_same_path_as_big_m(p):
    _, sf = prepare(p)
    big = solve_big_m(sf)
    rev = solve_revised(sf)
    assert rev.status == big.status
    assert [(s.tableau.entering, s.tableau.leaving_row) for s in rev.steps] == [
        (s.entering, s.leaving_row) for s in big.steps
    ]
    last_big, last_rev = big.steps[-1], rev.steps[-1].tableau
    assert last_rev.rows == last_big.rows
    assert last_rev.rhs == last_big.rhs
    assert last_rev.z_row == last_big.z_row


@pytest.mark.parametrize("p", [P1, P2, P3, P4, P5, P6, P7], ids=["P1", "P2", "P3", "P4", "P5", "P6", "P7"])
def test_result_equal(p):
    pp, sf = prepare(p)
    a = build_result(pp, sf, solve_big_m(sf))
    b = build_result(pp, sf, as_solver_run(solve_revised(sf)))
    assert (a.status, a.z, a.multiple, a.degenerate) == (b.status, b.z, b.multiple, b.degenerate)
    assert [v.value for v in a.variables] == [v.value for v in b.variables]
