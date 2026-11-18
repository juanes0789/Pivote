from fractions import Fraction

from app.domain.numbers import MValue
from app.solvers.big_m import solve_big_m
from tests.helpers import P1, P2, P5, P7, standard


def col_name(sf, j):
    return sf.columns[j].name


def test_initial_z_row_eliminates_M():
    sf = standard(P2)
    run = solve_big_m(sf)
    first = run.steps[0]
    assert first.kind == "initial"
    assert first.z_row[:2] == [MValue(Fraction(4), Fraction(-7)), MValue(Fraction(1), Fraction(-4))]
    assert "R0 ← R0 − M·F1" in first.prep_operations
    assert "R0 ← R0 − M·F2" in first.prep_operations


def test_problem1_path():
    sf = standard(P1)
    run = solve_big_m(sf)
    assert run.status == "optimal"
    iterations = [s for s in run.steps if s.entering is not None]
    assert [col_name(sf, s.entering) for s in iterations] == ["X2", "X1"]
    assert [col_name(sf, s.basis[s.leaving_row]) for s in iterations] == ["S2", "S1"]
    assert len(run.steps) == 3
    assert run.steps[-1].kind == "final"
    first = run.steps[0]
    assert [r.value for r in first.ratios] == [100, 30, 40]
    assert first.leaving_row == 1
    assert first.pivot == 3


def test_ratio_ineligible():
    sf = standard(P1)
    run = solve_big_m(sf)
    second = run.steps[1]  # entra X1; la fila de X2... la de S3 tiene coeficiente −1/3
    ineligible = [r for r in second.ratios if not r.eligible]
    assert ineligible
    assert all(r.value is None and r.note == "coeficiente ≤ 0: no limita" for r in ineligible)


def test_entering_and_leaving_reason_text():
    run = solve_big_m(standard(P1))
    assert run.steps[0].entering_reason == "Entra X2: su evaluador, −80, es el más negativo del renglón 0."
    assert run.steps[0].leaving_reason == "Sale S2: tiene la menor razón, 90 ÷ 3 = 30."


def test_pivot_operations_text():
    run = solve_big_m(standard(P1))
    ops = run.steps[0].operations
    assert ops[0] == "F2 ← F2 / 3"
    assert "F1 ← F1 − (1)·F2" in ops
    assert "R0 ← R0 + (80)·F2" in ops


def test_unbounded():
    sf = standard(P5)
    run = solve_big_m(sf)
    assert run.status == "unbounded"
    assert col_name(sf, run.unbounded_column) == "X2"
    assert run.steps[-1].leaving_row is None


def test_tie_bland_and_degenerate():
    sf = standard(P7)
    run = solve_big_m(sf)
    first = run.steps[0]
    assert col_name(sf, first.basis[first.leaving_row]) == "S1"
    assert first.degenerate is True
    assert "empate" in first.leaving_reason
    assert run.status == "optimal"


def test_iteration_limit_is_status():
    run = solve_big_m(standard(P1), max_iter=0)
    assert run.status == "iteration_limit"
