import random
from fractions import Fraction as F

import pytest

from app.analysis.result import build_result
from app.analysis.sensitivity import sensitivity
from app.domain.problem import parse_problem
from app.solvers.big_m import solve_big_m
from app.standardize.standard_form import to_standard_form
from tests.helpers import P1, P2, P3, P4, make_problem

WYNDOR = make_problem("max", [3, 5], [([1, 0], "<=", 4), ([0, 2], "<=", 12), ([3, 2], "<=", 18)])


def sens(p):
    pp = parse_problem(p)
    sf = to_standard_form(pp)
    run = solve_big_m(sf)
    return sensitivity(pp, sf, run.steps[-1], build_result(pp, sf, run))


def rng(r):
    return (r.low, r.high)


def test_wyndor_professor_example():
    s = sens(WYNDOR)
    assert [c.shadow_price for c in s.constraints] == [0, F(3, 2), 1]
    assert [rng(c.rhs_range) for c in s.constraints] == [(2, None), (6, 18), (12, 24)]
    assert rng(s.variables[1].cost_range) == (2, None)
    assert rng(s.variables[0].cost_range) == (0, F(15, 2))


def test_p1_shadow_prices_and_interpretation():
    s = sens(P1)
    assert [c.shadow_price for c in s.constraints] == [14, 22, 0]
    assert s.constraints[2].active is False
    assert s.constraints[1].interpretation == (
        "Cada unidad adicional en el lado derecho de la restricción 2 aumenta Z en 22, "
        "mientras el lado derecho esté entre 50 y 150."
    )
    assert "no activa" in s.constraints[2].interpretation


def test_min_signs():
    s = sens(make_problem("min", [1, 1], [([1, 0], ">=", 2), ([0, 1], ">=", 3)]))
    assert [c.shadow_price for c in s.constraints] == [1, 1]
    assert rng(s.variables[0].cost_range) == (0, None)


def test_negated_row_signs():
    s = sens(P2)  # restricción 3: −x1 − 2x2 ≥ −4
    third = s.constraints[2]
    assert third.shadow_price == F(1, 5)
    assert rng(third.rhs_range) == (-6, -3)
    assert third.rhs == -4


def test_nonbasic_reduced_cost():
    s = sens(P3)
    x1 = s.variables[0]
    assert x1.basic is False and x1.reduced_cost == 4
    assert rng(x1.cost_range) == (None, 7)
    assert "aumentar al menos 4" in x1.interpretation


def test_not_optimal_none():
    assert sens(P4) is None


def test_random_vs_scipy():
    linprog = pytest.importorskip("scipy.optimize").linprog
    r = random.Random(7)
    checked = 0
    while checked < 40:
        n, m = r.randint(2, 4), r.randint(2, 4)
        c = [r.randint(1, 9) for _ in range(n)]
        A = [[r.randint(0, 6) for _ in range(n)] for _ in range(m)]
        b = [r.randint(5, 40) for _ in range(m)]
        if any(all(a == 0 for a in col) for col in zip(*A)):
            continue  # alguna variable sin límite → no acotado
        p = make_problem("max", c, [(row, "<=", bi) for row, bi in zip(A, b)])
        pp = parse_problem(p)
        sf = to_standard_form(pp)
        run = solve_big_m(sf)
        result = build_result(pp, sf, run)
        if result.degenerate or result.multiple:
            continue  # precios sombra no únicos
        ref = linprog([-x for x in c], A_ub=A, b_ub=b, method="highs")
        s = sensitivity(pp, sf, run.steps[-1], result)
        assert abs(float(result.z) + ref.fun) < 1e-7
        for ours, theirs in zip(s.constraints, ref.ineqlin.marginals):
            assert abs(float(ours.shadow_price) + theirs) < 1e-7
        checked += 1
