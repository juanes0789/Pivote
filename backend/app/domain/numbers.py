"""Aritmética exacta: fracciones y valores con M simbólica (a + b·M)."""

from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction


MAX_NUMBER_LENGTH = 30


def parse_number(text: str) -> Fraction:
    """Convierte la entrada del usuario ("3", "-4", "0.5", "2/5") en una fracción exacta."""
    cleaned = text.strip()
    if not cleaned:
        raise ValueError("El campo está vacío. Escribe un número.")
    if len(cleaned) > MAX_NUMBER_LENGTH:
        raise ValueError(f"El número es demasiado largo (máximo {MAX_NUMBER_LENGTH} caracteres).")
    if "e" in cleaned.lower():
        raise ValueError(
            f"«{cleaned}» no es un número válido. Use enteros, punto decimal o fracción (ej. 3, 0.5 o 1/2)."
        )
    if "," in cleaned:
        raise ValueError(
            f"«{cleaned}» no es un número válido. Use punto decimal o fracción (ej. 0.5 o 1/2)."
        )
    try:
        return Fraction(cleaned)
    except ZeroDivisionError:
        raise ValueError(f"«{cleaned}» divide entre cero.") from None
    except ValueError:
        raise ValueError(
            f"«{cleaned}» no es un número válido. Use enteros, punto decimal o fracción (ej. 3, 0.5 o 1/2)."
        ) from None


def fmt_fraction(x: Fraction) -> str:
    """"3" para enteros, "p/q" para fracciones."""
    return str(x.numerator) if x.denominator == 1 else f"{x.numerator}/{x.denominator}"


@dataclass(frozen=True)
class MValue:
    """Número de la forma a + b·M, con M arbitrariamente grande.

    Se compara primero por el coeficiente de M (b) y luego por la parte constante (a),
    que es exactamente lo que ocurre cuando M tiende a infinito.
    """

    a: Fraction
    b: Fraction

    @staticmethod
    def from_fraction(x: Fraction) -> MValue:
        return MValue(Fraction(x), Fraction(0))

    def __add__(self, other: MValue) -> MValue:
        return MValue(self.a + other.a, self.b + other.b)

    def __sub__(self, other: MValue) -> MValue:
        return MValue(self.a - other.a, self.b - other.b)

    def __neg__(self) -> MValue:
        return MValue(-self.a, -self.b)

    def __mul__(self, k: Fraction) -> MValue:
        return MValue(self.a * k, self.b * k)

    def _key(self) -> tuple[Fraction, Fraction]:
        return (self.b, self.a)

    def __lt__(self, other: MValue) -> bool:
        return self._key() < other._key()

    def __le__(self, other: MValue) -> bool:
        return self._key() <= other._key()

    def __gt__(self, other: MValue) -> bool:
        return self._key() > other._key()

    def __ge__(self, other: MValue) -> bool:
        return self._key() >= other._key()

    def is_zero(self) -> bool:
        return self.a == 0 and self.b == 0

    def is_negative(self) -> bool:
        return self < ZERO

    def to_json(self) -> dict[str, str]:
        return {"a": fmt_fraction(self.a), "b": fmt_fraction(self.b)}


ZERO = MValue(Fraction(0), Fraction(0))
M = MValue(Fraction(0), Fraction(1))
