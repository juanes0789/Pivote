from fastapi.testclient import TestClient

from app.main import app
from tests.test_api import P1, P2_JSON

client = TestClient(app)


def test_pdf_bytes():
    r = client.post("/api/v1/report/pdf", json={"problem": P1, "mode": "steps"})
    assert r.status_code == 200
    assert r.headers["content-type"] == "application/pdf"
    assert 'filename="pivote-solucion.pdf"' in r.headers["content-disposition"]
    assert r.content.startswith(b"%PDF")


def test_graph_svg_valid():
    from app.graphical.svg import graph_svg

    body = client.post("/api/v1/solve", json={"problem": P1, "mode": "direct"}).json()
    from app.api.schemas import GraphOut

    svg = graph_svg(GraphOut(**body["graph"]))
    assert svg.startswith("<svg")
    assert "3380" in svg


def test_pdf_three_vars():
    p = {
        "sense": "max",
        "objective": ["3", "2", "5"],
        "constraints": [
            {"coefficients": ["1", "2", "1"], "relation": "<=", "rhs": "430"},
            {"coefficients": ["3", "0", "2"], "relation": "<=", "rhs": "460"},
            {"coefficients": ["1", "4", "0"], "relation": "<=", "rhs": "420"},
        ],
    }
    r = client.post("/api/v1/report/pdf", json={"problem": p, "mode": "steps"})
    assert r.status_code == 200 and r.content.startswith(b"%PDF")


def test_pdf_both_methods_and_min():
    r = client.post("/api/v1/report/pdf", json={"problem": P2_JSON, "mode": "steps", "method": "both"})
    assert r.status_code == 200 and r.content.startswith(b"%PDF")


def test_pdf_validation_422():
    bad = {**P1, "objective": ["1", "x"]}
    r = client.post("/api/v1/report/pdf", json={"problem": bad, "mode": "steps"})
    assert r.status_code == 422
