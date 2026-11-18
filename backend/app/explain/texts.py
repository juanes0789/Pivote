"""Formato de números y expresiones para los textos que lee el estudiante."""

from __future__ import annotations

from fractions import Fraction

from app.domain.numbers import MValue, fmt_fraction

MINUS = "−"
RELATION_SYMBOL = {"<=": "≤", ">=": "≥", "=": "="}


def fmt_num(x: Fraction) -> str:
    """Número con signo menos tipográfico: −2/5."""
    return fmt_fraction(x).replace("-", MINUS)


def fmt_mvalue(v: MValue) -> str:
    """−3M + 4, M, −80, 0."""
    if v.b == 0:
        return fmt_num(v.a)
    if v.b == 1:
        m_part = "M"
    elif v.b == -1:
        m_part = f"{MINUS}M"
    else:
        m_part = f"{fmt_num(v.b)}M"
    if v.a == 0:
        return m_part
    sign = " + " if v.a > 0 else f" {MINUS} "
    return f"{m_part}{sign}{fmt_num(abs(v.a))}"


def _coef_term(coef: Fraction, name: str) -> str:
    """Término sin signo: X1, 2X2, (1/2)X3."""
    a = abs(coef)
    if a == 1:
        return name
    if a.denominator == 1:
        return f"{a.numerator}{name}"
    return f"({fmt_fraction(a)}){name}"


def fmt_expr(coefs: list[Fraction], names: list[str]) -> str:
    """X1 + 2X2 − X3. Omite ceros; '0' si todos son cero."""
    parts: list[str] = []
    for coef, name in zip(coefs, names):
        if coef == 0:
            continue
        term = _coef_term(coef, name)
        if not parts:
            parts.append(term if coef > 0 else f"{MINUS}{term}")
        else:
            parts.append(f" + {term}" if coef > 0 else f" {MINUS} {term}")
    return "".join(parts) if parts else "0"


def fmt_constraint(coefs: list[Fraction], names: list[str], relation: str, rhs: Fraction) -> str:
    return f"{fmt_expr(coefs, names)} {RELATION_SYMBOL[relation]} {fmt_num(rhs)}"


def fmt_point(values: list[Fraction]) -> str:
    return ", ".join(fmt_num(v) for v in values)
