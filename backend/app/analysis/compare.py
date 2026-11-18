"""Comparación de iteraciones entre Gran M (tablero) y simplex revisado (bonificación +0.2)."""

from __future__ import annotations

from dataclasses import dataclass

from app.domain.numbers import MValue
from app.solvers.big_m import SolverRun
from app.solvers.revised import RevisedRun
from app.standardize.standard_form import StandardForm


@dataclass
class ComparisonRow:
    iteration: int
    basis_big_m: list[str]
    basis_revised: list[str]
    entering: str
    leaving: str
    z_big_m: MValue
    z_revised: MValue


@dataclass
class Comparison:
    rows: list[ComparisonRow]
    iterations_big_m: int
    iterations_revised: int
    entries_per_iteration_big_m: int
    entries_per_iteration_revised: int
    same_path: bool
    summary: str


def compare_runs(big: SolverRun, rev: RevisedRun, sf: StandardForm) -> Comparison:
    names = [c.name for c in sf.columns]
    big_iters = [s for s in big.steps if s.entering is not None and s.leaving_row is not None]
    rev_iters = [s.tableau for s in rev.steps if s.entering is not None and s.leaving_row is not None]
    rows = [
        ComparisonRow(
            iteration=k + 1,
            basis_big_m=[names[j] for j in b.basis],
            basis_revised=[names[j] for j in r.basis],
            entering=names[b.entering],
            leaving=names[b.basis[b.leaving_row]],
            z_big_m=b.z_value,
            z_revised=r.z_value,
        )
        for k, (b, r) in enumerate(zip(big_iters, rev_iters))
    ]
    same = [(s.entering, s.leaving_row) for s in big.steps] == [(s.entering, s.leaving_row) for s in rev.steps]
    m, width = len(sf.A), len(sf.columns)
    big_entries = (m + 1) * (width + 1)
    rev_entries = m * m + m + width
    if same:
        summary = (
            f"Ambos métodos recorren las mismas bases ({len(big_iters)} iteraciones). Gran M actualiza todo el "
            f"tablero en cada iteración ({big_entries} números); el revisado solo actualiza B⁻¹ y calcula lo "
            f"necesario: B⁻¹b, c_B B⁻¹ y los evaluadores ({rev_entries} números)."
        )
    else:
        summary = "Los métodos tomaron caminos distintos; revisa las bases de cada iteración."
    return Comparison(rows, len(big_iters), len(rev_iters), big_entries, rev_entries, same, summary)
