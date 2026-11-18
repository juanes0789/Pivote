from fractions import Fraction as F

from app.analysis.result import build_result
from app.domain.problem import parse_problem
from app.graphical.geometry import graph_2d
from app.solvers.big_m import solve_big_m
from app.standardize.standard_form import to_standard_form
from tests.helpers import P1, P2, P3, P4, P5, P6, make_problem


def graph(p):
    pp = parse_problem(p)
    sf = to_standard_form(pp)
    run = solve_big_m(sf)
    return graph_2d(pp, sf, run.steps, build_result(pp, sf, run))


def test_p1_vertices():
    g = graph(P1)
    assert {(v.x, v.y, v.z) for v in g.vertices} == {(0, 0, 0), (50, 0, 2500), (42, 16, 3380), (0, 30, 2400)}
    assert [(v.x, v.y) for v in g.vertices if v.optimal] == [(42, 16)]
    assert [l.redundant for l in g.lines] == [False, False, True]
    assert g.xmax > 50 and g.ymax >= 40
    assert g.region == "bounded"
    assert g.vertices[0].label == "O" and (g.vertices[0].x, g.vertices[0].y) == (0, 0)


def test_p1_line_labels():
    g = graph(P1)
    assert g.lines[0].label == "R1: 2X₁ + X₂ = 100"


def test_p1_z_line_passes_optimum():
    g = graph(P1)
    for x, y in g.z_line:
        assert 50 * x + 80 * y == 3380


def test_p1_path():
    g = graph(P1)
    assert [(pt.x, pt.y) for pt in g.path] == [(0, 0), (0, 30), (42, 16)]
    assert all(pt.feasible for pt in g.path)
    assert [pt.step for pt in g.path] == [0, 1, 2]


def test_p2_path_starts_infeasible():
    g = graph(P2)
    assert (g.path[0].x, g.path[0].y) == (0, 0)
    assert g.path[0].feasible is False
    assert g.path[-1].feasible is True


def test_p4_empty():
    g = graph(P4)
    assert g.region == "empty"
    assert g.polygon == [] and g.vertices == []
    assert all(l.p1 is not None for l in g.lines)
    assert g.z_line is None


def test_p5_unbounded():
    g = graph(P5)
    assert g.region == "unbounded"
    assert g.z_line is None


def test_p6_segment():
    g = graph(P6)
    assert set(g.optimal_segment) == {(F(0), F(5, 2)), (F(3), F(1))}
    assert {(v.x, v.y) for v in g.vertices if v.optimal} == {(0, F(5, 2)), (3, 1)}


def test_zero_row_line():
    g = graph(make_problem("max", [1, 1], [([0, 0], "<=", 5), ([1, 1], "<=", 4)]))
    assert g.lines[0].p1 is None and g.lines[0].p2 is None
    assert g.region == "bounded"


def test_three_vars_none():
    assert graph(P3) is None


def test_redundancy_means_removing_it_does_not_change_region():
    from tests.helpers import P7

    assert [l.redundant for l in graph(P5).lines] == [False, False]  # región no acotada
    assert [l.redundant for l in graph(P2).lines] == [False, False, False]  # cierran el segmento
    assert [l.redundant for l in graph(P7).lines] == [True, False]  # R1 solo toca en un vértice degenerado
