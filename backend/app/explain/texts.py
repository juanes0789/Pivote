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
    elif v.b.denominator != 1:
        sign = MINUS if v.b < 0 else ""
        m_part = f"{sign}({fmt_fraction(abs(v.b))})M"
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


# --- Justificaciones del simplex -------------------------------------------------

RATIO_INELIGIBLE = "coeficiente ≤ 0: no limita"


def entering_reason(name: str, value: MValue) -> str:
    return f"Entra {name}: su evaluador, {fmt_mvalue(value)}, es el más negativo del renglón 0."


def leaving_reason(name: str, rhs: Fraction, coef: Fraction, ratio: Fraction, tied_with: list[str]) -> str:
    text = f"Sale {name}: tiene la menor razón, {fmt_num(rhs)} ÷ {fmt_num(coef)} = {fmt_num(ratio)}."
    if tied_with:
        text += (
            f" Hay empate con {', '.join(tied_with)}: se elige la variable de menor índice "
            "y la siguiente solución será degenerada (una básica queda en 0)."
        )
    return text


def unbounded_reason(name: str, minimize: bool = False) -> str:
    effect = "Z puede disminuir sin límite" if minimize else "Z puede crecer sin límite"
    return (
        f"Ninguna fila tiene coeficiente positivo en la columna de {name}: "
        f"{name} puede crecer sin límite y con ella {effect}."
    )


def bland_reason(name: str, value: MValue) -> str:
    return (
        f"Entra {name} (evaluador {fmt_mvalue(value)}) por la regla de Bland: se repitió una base, "
        "así que desde aquí entra la variable de menor índice con evaluador negativo para evitar un ciclo."
    )


def _coef_label(text: str) -> str:
    return text if text == "M" else f"({text})"


def row_op(target: str, coef_text: str, negative: bool, source: str) -> str:
    """F1 ← F1 − (2)·F3  /  R0 ← R0 + (80)·F2  /  R0 ← R0 − M·F1."""
    sign = "+" if negative else MINUS
    return f"{target} ← {target} {sign} {_coef_label(coef_text)}·{source}"
