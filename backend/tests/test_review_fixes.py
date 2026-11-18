"""Hallazgos de la revisión final (fase 1)."""

from fractions import Fraction as F

import pytest

from app.analysis.result import build_result
from app.domain.numbers import parse_number
from app.domain.problem import parse_problem
from app.solvers.big_m import solve_big_m
from app.standardize.standard_form import to_standard_form
from tests.helpers import make_problem


def solve(p):
    pp = parse_problem(p)
    sf = to_standard_form(pp)
    return build_result(pp, sf, solve_big_m(sf))


def test_beale_does_not_cycle():
    p = make_problem(
        "max",
        ["3/4", -20, "1/2", -6],
        [(["1/4", -8, -1, 9], "<=", 0), (["1/2", -12, "-1/2", 3], "<=", 0), ([0, 0, 1, 0], "<=", 1)],
    )
    r = solve(p)
    assert r.status == "optimal"
    assert r.z == F(5, 4)
    assert [v.value for v in r.variables] == [1, 0, 1, 0]


def test_multiple_optima_at_degenerate_optimum():
    p = make_problem(
        "max",
        [0, 0],
        [([0, 0], "<=", 0), ([2, 0], "<=", 2), ([1, -1], "<=", 0), ([-2, 2], "<=", 0), ([-2, -1], "<=", 2)],
    )
    r = solve(p)
    assert r.status == "optimal"
    assert r.multiple is True


@pytest.mark.parametrize("text", ["9" * 31, "1e5", "1E3", "9" * 2500])
def test_rejects_huge_or_exponent_numbers(text):
    with pytest.raises(ValueError):
        parse_number(text)


def test_unbounded_min_message_says_decreases():
    r = solve(make_problem("min", [-1, 0], [([1, -1], "<=", 1)]))
    assert r.status == "unbounded"
    assert "disminuir sin límite" in r.message
    assert "Z también" not in r.message
