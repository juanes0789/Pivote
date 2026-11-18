from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

P1 = {
    "sense": "max",
    "objective": ["50", "80"],
    "constraints": [
        {"coefficients": ["2", "1"], "relation": "<=", "rhs": "100"},
        {"coefficients": ["1", "3"], "relation": "<=", "rhs": "90"},
        {"coefficients": ["0", "1"], "relation": "<=", "rhs": "40"},
    ],
}


def test_solve_steps_p1():
    r = client.post("/api/v1/solve", json={"problem": P1, "mode": "steps"})
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "optimal"
    assert body["solution"]["z"] == "3380"
    assert len(body["steps"]) == 3
    assert body["steps"][0]["pivot"] == "3"
    assert body["steps"][0]["basis"] == ["S1", "S2", "S3"]
    assert body["steps"][0]["z_row"][1] == {"a": "-80", "b": "0"}
    assert body["standard_form"]["columns"][0] == {"name": "X1", "kind": "decision", "constraint": None}
    assert body["iterations"] == 2


def test_solve_direct_has_no_steps():
    body = client.post("/api/v1/solve", json={"problem": P1, "mode": "direct"}).json()
    assert body["steps"] is None
    assert body["alternative_steps"] is None
    assert body["solution"]["variables"] == [{"name": "X1", "value": "42"}, {"name": "X2", "value": "16"}]


def test_solve_validation_422():
    bad = {**P1, "objective": ["1", "abc"]}
    r = client.post("/api/v1/solve", json={"problem": bad, "mode": "direct"})
    assert r.status_code == 422
    assert r.json()["errors"][0]["path"] == ["objective", 1]


def test_missing_field_422_spanish():
    bad = {"sense": "max", "objective": ["1"]}
    r = client.post("/api/v1/solve", json={"problem": bad, "mode": "direct"})
    assert r.status_code == 422
    err = r.json()["errors"][0]
    assert err["path"] == ["constraints"]
    assert err["message"] == "Este campo es obligatorio."


def test_comma_decimal_422():
    bad = {**P1, "objective": ["0,5", "1"]}
    r = client.post("/api/v1/solve", json={"problem": bad, "mode": "direct"})
    assert r.status_code == 422
    assert "punto decimal" in r.json()["errors"][0]["message"]


def test_infeasible_has_null_z():
    p = {
        "sense": "max",
        "objective": ["1", "1"],
        "constraints": [
            {"coefficients": ["1", "1"], "relation": "<=", "rhs": "2"},
            {"coefficients": ["1", "1"], "relation": ">=", "rhs": "5"},
        ],
    }
    body = client.post("/api/v1/solve", json={"problem": p, "mode": "steps"}).json()
    assert body["status"] == "infeasible"
    assert body["solution"]["z"] is None


def test_examples():
    body = client.get("/api/v1/examples").json()
    assert [e["id"] for e in body] == [1, 2, 3, 4, 5, 6, 7]
    assert body[1]["problem"]["sense"] == "min"


def test_standard_form_reports_minimize():
    body = client.post("/api/v1/solve", json={"problem": P1, "mode": "direct"}).json()
    assert body["standard_form"]["minimize"] is False
    p = {**P1, "sense": "min"}
    body = client.post("/api/v1/solve", json={"problem": p, "mode": "direct"}).json()
    assert body["standard_form"]["minimize"] is True


def test_row_operations_in_api():
    body = client.post("/api/v1/solve", json={"problem": P1, "mode": "steps"}).json()
    op = body["steps"][0]["operations"][1]
    assert op["label"] == "F1 ← F1 − (1)·F2"
    assert op["kind"] == "eliminate"
    assert op["operand_label"] == "− (1)·F2"
    assert op["before"][-1] == {"a": "100", "b": "0"}
    assert op["after"][0] == {"a": "5/3", "b": "0"}
    assert body["steps"][0]["prep_operations"] == []


def test_graph_in_response_p1():
    body = client.post("/api/v1/solve", json={"problem": P1, "mode": "direct"}).json()
    g = body["graph"]
    assert len(g["vertices"]) == 4
    assert g["path"][2] == {"step": 2, "x": "42", "y": "16", "feasible": True}
    assert g["region"] == "bounded"
    assert body["graph_notice"] is None


def test_graph_null_for_three_vars():
    p = {
        "sense": "max",
        "objective": ["3", "2", "5"],
        "constraints": [{"coefficients": ["1", "2", "1"], "relation": "<=", "rhs": "430"}],
    }
    body = client.post("/api/v1/solve", json={"problem": p, "mode": "direct"}).json()
    assert body["graph"] is None
    assert body["graph_notice"] == "El método gráfico solo aplica con 2 variables (este problema tiene 3)."


def test_sensitivity_in_response():
    body = client.post("/api/v1/solve", json={"problem": P1, "mode": "direct"}).json()
    s = body["sensitivity"]
    assert s["constraints"][1]["shadow_price"] == "22"
    assert s["constraints"][0]["rhs_range"] == {"low": s["constraints"][0]["rhs_range"]["low"], "high": s["constraints"][0]["rhs_range"]["high"]}
    assert s["variables"][0]["cost_range"]["low"] is not None
    infeasible = {
        "sense": "max",
        "objective": ["1", "1"],
        "constraints": [
            {"coefficients": ["1", "1"], "relation": "<=", "rhs": "2"},
            {"coefficients": ["1", "1"], "relation": ">=", "rhs": "5"},
        ],
    }
    body = client.post("/api/v1/solve", json={"problem": infeasible, "mode": "direct"}).json()
    assert body["sensitivity"] is None


P2_JSON = {
    "sense": "min",
    "objective": ["4", "1"],
    "constraints": [
        {"coefficients": ["3", "1"], "relation": "=", "rhs": "3"},
        {"coefficients": ["4", "3"], "relation": ">=", "rhs": "6"},
        {"coefficients": ["-1", "-2"], "relation": ">=", "rhs": "-4"},
    ],
}


def test_method_revised_p1():
    body = client.post("/api/v1/solve", json={"problem": P1, "mode": "steps", "method": "revised"}).json()
    assert body["method"] == "revised"
    assert body["steps"] is None
    assert len(body["revised_steps"]) == 3
    first = body["revised_steps"][0]
    assert first["B_inv"][0] == ["1", "0", "0"]
    assert first["tableau"]["pivot"] == "3"
    assert body["solution"]["z"] == "3380"
    assert body["comparison"] is None


def test_method_both_p2():
    body = client.post("/api/v1/solve", json={"problem": P2_JSON, "mode": "steps", "method": "both"}).json()
    comp = body["comparison"]
    assert comp["same_path"] is True
    assert comp["iterations_big_m"] == comp["iterations_revised"] == 3
    assert len(comp["rows"]) == 3
    assert comp["rows"][0]["entering"] == "X1" and comp["rows"][0]["leaving"] == "R1"
    assert body["steps"] is not None and body["revised_steps"] is not None


def test_compare_entries():
    body = client.post("/api/v1/solve", json={"problem": P1, "mode": "direct", "method": "both"}).json()
    comp = body["comparison"]
    assert comp["entries_per_iteration_big_m"] == 4 * 6
    assert comp["entries_per_iteration_revised"] == 3 * 3 + 3 + 5
    assert "mismas bases" in comp["summary"]
