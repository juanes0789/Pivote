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
    labels = [op.label for op in first.prep_operations]
    assert "R0 ← R0 − M·F1" in labels
    assert "R0 ← R0 − M·F2" in labels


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
    ops = [op.label for op in run.steps[0].operations]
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


def fr(values):
    return [MValue.from_fraction(Fraction(v)) for v in values]


def test_row_operations_show_each_result():
    """Cada operación de fila trae la fila antes, el término que se aplica y la fila resultante."""
    run = solve_big_m(standard(P1))
    scale, f1, f3, r0 = run.steps[0].operations
    # F2 ← F2 / 3   (columnas X1 X2 S1 S2 S3 y lado derecho al final)
    assert scale.kind == "scale" and scale.target == "F2"
    assert scale.before == fr([1, 3, 0, 1, 0, 90])
    assert scale.operand is None and scale.operand_label == "÷ 3"
    assert scale.after == fr([Fraction(1, 3), 1, 0, Fraction(1, 3), 0, 30])
    # F1 ← F1 − (1)·F2
    assert f1.kind == "eliminate" and f1.target == "F1"
    assert f1.before == fr([2, 1, 1, 0, 0, 100])
    assert f1.operand_label == "− (1)·F2"
    assert f1.operand == fr([Fraction(1, 3), 1, 0, Fraction(1, 3), 0, 30])
    assert f1.after == fr([Fraction(5, 3), 0, 1, Fraction(-1, 3), 0, 70])
    # R0 ← R0 + (80)·F2
    assert r0.target == "R0" and r0.operand_label == "+ (80)·F2"
    assert r0.before == fr([-50, -80, 0, 0, 0, 0])
    assert r0.operand == fr([Fraction(80, 3), 80, 0, Fraction(80, 3), 0, 2400])
    assert r0.after == fr([Fraction(-70, 3), 0, 0, Fraction(80, 3), 0, 2400])


def test_prep_operation_rows_with_M():
    run = solve_big_m(standard(P2))
    op = run.steps[0].prep_operations[0]  # R0 ← R0 − M·F1
    assert op.operand_label == "− M·F1"
    # F1 = 3X1 + X2 + R1 = 3  →  M·F1 en columnas X1 X2 S2 S3 R1 R2 | LD
    assert op.operand[0] == MValue(Fraction(0), Fraction(3))
    assert op.after[4] == MValue(Fraction(0), Fraction(0))  # la M de R1 queda anulada
