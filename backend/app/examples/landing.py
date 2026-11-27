"""Datos de la landing: el problema 1 del enunciado resuelto con el solver real.

La landing no llama al servidor (el plan gratuito de Render tarda en despertar), así que lee un JSON
generado aquí. Una prueba compara ese JSON con lo que produce el solver hoy.

Uso: uv run python -m app.examples.landing ../frontend/src/features/landing/landing.json
"""

import json
import sys
from pathlib import Path

from app.api.routes import EXAMPLES_FILE, compute
from app.api.schemas import SolveRequest
from app.domain.problem import ProblemIn


def _examples() -> list[dict]:
    return json.loads(EXAMPLES_FILE.read_text(encoding="utf-8"))


def _solve(problem: dict, method: str) -> dict:
    """Misma respuesta que daría POST /api/v1/solve en modo paso a paso."""
    req = SolveRequest(problem=ProblemIn.model_validate(problem), method=method, mode="steps")  # type: ignore[arg-type]
    return compute(req)[1].model_dump(mode="json")


def landing_data() -> dict:
    ex = _examples()
    p1 = ex[0]["problem"]
    big_m_ex = _solve(ex[1]["problem"], "big_m")  # ejemplo 2: tiene artificiales, M en el renglón 0
    revised = _solve(p1, "revised")
    both = _solve(p1, "both")
    cases = [(3, "infeasible"), (4, "unbounded"), (5, "multiple"), (6, "degenerate")]
    return {
        "problem": p1,
        "solve": _solve(p1, "big_m"),
        "showcase": {
            "bigM": {"example": ex[1]["nombre"], "column": "X1", "value": big_m_ex["steps"][0]["z_row"][0]},
            "revisedBInv": revised["revised_steps"][1]["B_inv"],
            "comparison": both["comparison"]["summary"],
            "cases": [
                {"kind": kind, "example": ex[i]["nombre"], "message": _solve(ex[i]["problem"], "big_m")["message"]}
                for i, kind in cases
            ],
        },
    }


if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(landing_data(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Escrito {out}")
