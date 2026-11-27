"""Los datos de la landing salen del solver real y el JSON del frontend no se queda atrás."""

import json
from pathlib import Path

from app.examples.landing import landing_data

LANDING_FILE = Path(__file__).parents[2] / "frontend/src/features/landing/landing.json"


def test_landing_iterations_match_spec():
    d = landing_data()
    s = d["solve"]["steps"]
    assert [r["value"] for r in s[0]["ratios"]] == ["100", "30", "40"]
    assert s[0]["entering"] == 1 and s[0]["leaving_row"] == 1 and s[0]["pivot"] == "3"
    assert [o["label"] for o in s[0]["operations"]] == [
        "F2 ← F2 / 3",
        "F1 ← F1 − (1)·F2",
        "F3 ← F3 − (1)·F2",
        "R0 ← R0 + (80)·F2",
    ]
    assert s[1]["pivot"] == "5/3" and s[1]["ratios"][2]["note"] == "coeficiente ≤ 0: no limita"
    assert d["solve"]["solution"]["z"] == "3380"
    assert [c["shadow_price"] for c in d["solve"]["sensitivity"]["constraints"]] == ["14", "22", "0"]
    assert [(p["x"], p["y"]) for p in d["solve"]["graph"]["path"]] == [("0", "0"), ("0", "30"), ("42", "16")]
    assert [line["redundant"] for line in d["solve"]["graph"]["lines"]] == [False, False, True]


def test_landing_showcase():
    sc = landing_data()["showcase"]
    assert sc["bigM"]["value"] == {"a": "4", "b": "-7"}
    assert sc["bigM"]["column"] == "X1"
    assert sc["revisedBInv"] == [["1", "-1/3", "0"], ["0", "1/3", "0"], ["0", "-1/3", "1"]]
    assert [c["kind"] for c in sc["cases"]] == ["infeasible", "unbounded", "multiple", "degenerate"]
    assert sc["comparison"]


def test_landing_json_in_sync():
    assert json.loads(LANDING_FILE.read_text(encoding="utf-8")) == landing_data(), (
        "landing.json está desactualizado: ejecuta `make landing-data`"
    )
