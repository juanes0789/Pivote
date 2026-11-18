from fractions import Fraction

import pytest

from app.domain.numbers import MValue
from app.domain.problem import ProblemValidationError, parse_problem
from app.standardize.standard_form import to_standard_form
from tests.helpers import P2, make_problem


@pytest.fixture
def sf2():
    return to_standard_form(parse_problem(P2))


def names(sf):
    return [c.name for c in sf.columns]


def test_names_and_order(sf2):
    assert names(sf2) == ["X1", "X2", "S2", "S3", "R1", "R2"]


def test_negative_rhs(sf2):
    assert sf2.negated_rows == [2]
    assert sf2.A[2] == [1, 2, 0, 1, 0, 0]
    assert sf2.b == [3, 6, 4]


def test_surplus_sign(sf2):
    s2 = names(sf2).index("S2")
    assert sf2.A[1][s2] == -1


def test_min_to_max(sf2):
    assert sf2.minimize is True
    assert sf2.cost[:2] == [MValue(Fraction(-4), Fraction(0)), MValue(Fraction(-1), Fraction(0))]
    for i, col in enumerate(sf2.columns):
        if col.kind == "artificial":
            assert sf2.cost[i] == MValue(Fraction(0), Fraction(-1))


def test_initial_basis(sf2):
    assert [sf2.columns[j].name for j in sf2.basis] == ["R1", "R2", "S3"]


def test_notes(sf2):
    text = "\n".join(sf2.notes)
    assert "Minimizar Z equivale a maximizar −Z" in text
    assert "La restricción 3 tenía lado derecho −4; se multiplicó por −1" in text


def test_equality_negative_rhs():
    p = make_problem("max", [1, 1], [([1, 1], "=", -3)])
    sf = to_standard_form(parse_problem(p))
    assert sf.A[0][:2] == [-1, -1]
    assert sf.b == [3]
    assert sf.relations == ["="]
    assert names(sf) == ["X1", "X2", "R1"]


def test_validation_collects_all():
    p = make_problem("max", ["1", "x"], [([1, 1, 1], "<=", 2)])
    with pytest.raises(ProblemValidationError) as exc:
        parse_problem(p)
    paths = [e.path for e in exc.value.errors]
    assert paths == [["objective", 1], ["constraints", 0, "coefficients"]]
    assert "La restricción 1 tiene 3 coeficientes, pero el problema tiene 2 variables." in [
        e.message for e in exc.value.errors
    ]


def test_validation_limits():
    p = make_problem("max", [1] * 11, [([1] * 11, "<=", 1)])
    with pytest.raises(ProblemValidationError) as exc:
        parse_problem(p)
    assert exc.value.errors[0].path == ["objective"]
    p = make_problem("max", [1], [])
    with pytest.raises(ProblemValidationError) as exc:
        parse_problem(p)
    assert exc.value.errors[0].path == ["constraints"]
