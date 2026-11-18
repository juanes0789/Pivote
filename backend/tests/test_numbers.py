from fractions import Fraction

import pytest

from app.domain.numbers import M, MValue, fmt_fraction, parse_number


@pytest.mark.parametrize(
    "text, expected",
    [
        ("3", Fraction(3)),
        ("-4", Fraction(-4)),
        ("0.5", Fraction(1, 2)),
        ("2/5", Fraction(2, 5)),
        (" 7 ", Fraction(7)),
    ],
)
def test_parse_valid(text, expected):
    assert parse_number(text) == expected


@pytest.mark.parametrize("text", ["", "-", "abc", "1/0", "0,5", "   "])
def test_parse_invalid(text):
    with pytest.raises(ValueError):
        parse_number(text)


def test_parse_comma_mentions_decimal_point():
    with pytest.raises(ValueError, match="punto decimal"):
        parse_number("0,5")


def test_parse_empty_message():
    with pytest.raises(ValueError, match="vacío"):
        parse_number("")


def test_mvalue_order():
    assert MValue(Fraction(100), Fraction(-1)) < MValue(Fraction(-5), Fraction(0))
    assert MValue(Fraction(-3), Fraction(0)) < MValue(Fraction(2), Fraction(0))
    assert MValue(Fraction(1), Fraction(1)) > MValue(Fraction(1000), Fraction(0))


def test_mvalue_arith():
    assert (M * Fraction(3)) - MValue(Fraction(2), Fraction(1)) == MValue(Fraction(-2), Fraction(2))
    assert -MValue(Fraction(1), Fraction(-2)) == MValue(Fraction(-1), Fraction(2))
    assert MValue.from_fraction(Fraction(5)) + M == MValue(Fraction(5), Fraction(1))


def test_mvalue_zero_and_json():
    assert MValue(Fraction(0), Fraction(0)).is_zero()
    assert not M.is_zero()
    assert MValue(Fraction(4), Fraction(-3, 2)).to_json() == {"a": "4", "b": "-3/2"}


def test_fmt():
    assert fmt_fraction(Fraction(-2, 5)) == "-2/5"
    assert fmt_fraction(Fraction(3)) == "3"


def test_fmt_mvalue_fraction_coefficient_in_parentheses():
    from app.explain.texts import fmt_mvalue

    assert fmt_mvalue(MValue(Fraction(-1), Fraction(25, 4))) == "(25/4)M − 1"
    assert fmt_mvalue(MValue(Fraction(0), Fraction(-5, 4))) == "−(5/4)M"
    assert fmt_mvalue(MValue(Fraction(4), Fraction(-25))) == "−25M + 4"
