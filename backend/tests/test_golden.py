"""Los 7 problemas del enunciado (Proyecto_Aplicacion_PL_IO1.pdf, sección 5)."""

import json
from fractions import Fraction as F
from pathlib import Path

import pytest

from app.analysis.result import build_result
from app.domain.problem import ProblemIn, parse_problem
from app.solvers.big_m import solve_big_m
from app.standardize.standard_form import to_standard_form

EXAMPLES = json.loads((Path(__file__).parent.parent / "app/examples/problems.json").read_text())


def solve_example(i):
    p = parse_problem(ProblemIn(**EXAMPLES[i - 1]["problem"]))
    sf = to_standard_form(p)
    return build_result(p, sf, solve_big_m(sf))


def values(result):
    return {v.name: v.value for v in result.variables}


def test_p1():
    r = solve_example(1)
    assert r.status == "optimal"
    assert values(r) == {"X1": 42, "X2": 16}
    assert r.z == 3380
    third = r.constraints[2]
    assert third.active is False and third.value == 24 and third.kind == "holgura"
    assert r.message.startswith("Solución óptima única")


def test_p2():
    r = solve_example(2)
    assert r.status == "optimal"
    assert values(r) == {"X1": F(2, 5), "X2": F(9, 5)}
    assert r.z == F(17, 5)


def test_p3():
    r = solve_example(3)
    assert r.status == "optimal"
    assert values(r) == {"X1": 0, "X2": 100, "X3": 230}
    assert r.z == 1350


def test_p4_infeasible():
    r = solve_example(4)
    assert r.status == "infeasible"
    assert r.message.startswith("El problema no tiene solución factible")
    assert "R2" in r.message
    assert r.z is None


def test_p5_unbounded():
    r = solve_example(5)
    assert r.status == "unbounded"
    assert r.message.startswith("La solución no está acotada")


def test_p6_multiple():
    r = solve_example(6)
    assert r.status == "optimal" and r.multiple is True
    assert r.z == 10
    points = {tuple(v.value for v in r.variables), tuple(v.value for v in r.alternative)}
    assert points == {(0, F(5, 2)), (3, 1)}
    assert "entre (0, 5/2) y (3, 1)" in r.message
    assert r.alternative_steps


def test_p7_degenerate():
    r = solve_example(7)
    assert r.status == "optimal" and r.degenerate is True
    assert values(r) == {"X1": 0, "X2": 2}
    assert r.z == 18
    assert "variable básica en 0" in r.message
