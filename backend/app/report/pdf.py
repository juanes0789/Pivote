"""PDF del paso a paso con Typst.

Se arma el documento en modo código de Typst y todo texto dinámico va como string literal
(q(...)), así ningún carácter del problema puede romper el marcado.
"""

from __future__ import annotations

import tempfile
from fractions import Fraction
from pathlib import Path

import typst

from app.api.schemas import MValueOut, RowOpOut, SolveResponse, StepOut
from app.domain.numbers import MValue
from app.domain.problem import Problem
from app.explain.texts import fmt_constraint, fmt_expr, fmt_mvalue, fmt_num
from app.graphical.svg import graph_svg

GREEN_BG, RED_BG = 'rgb("#E3F4EA")', 'rgb("#FBE6E3")'
HEAD = """
#set page(paper: "a4", margin: (x: 1.5cm, y: 1.6cm), numbering: "1 / 1")
#set text(font: "Libertinus Serif", size: 9.5pt, lang: "es")
#set table(stroke: 0.5pt + rgb("#C9CDD2"), inset: 4pt)
#show heading.where(level: 1): set text(size: 17pt)
#show heading.where(level: 2): set text(size: 12.5pt, fill: rgb("#1F4FD1"))
#show heading.where(level: 3): set text(size: 10.5pt)
"""


def q(text: str) -> str:
    """String literal de Typst."""
    return '"' + str(text).replace("\\", "\\\\").replace('"', '\\"') + '"'


def par(text: str) -> str:
    return f"#par({q(text)})\n"


def heading(text: str, level: int) -> str:
    return f"#heading(level: {level}, {q(text)})\n"


def _m(v: MValueOut) -> str:
    return fmt_mvalue(MValue(Fraction(v.a), Fraction(v.b)))


def _f(s: str) -> str:
    return fmt_num(Fraction(s))


def _cell(text: str, fill: str | None = None, bold: bool = False) -> str:
    body = f"strong({q(text)})" if bold else q(text)
    return f"table.cell(fill: {fill}, {body})" if fill else body


def tableau(step: StepOut, columns: list[str], minimize: bool) -> str:
    marks = step.entering is not None
    show_ratio = marks and step.ratios is not None
    zlabel = "−Z" if minimize else "Z"
    header = ["Ec #", "VB", zlabel, *columns, "Lado derecho"] + (["Razón"] if show_ratio else [])
    cells = [_cell(h, GREEN_BG if marks and j == step.entering + 3 else None, bold=True) for j, h in enumerate(header)]
    row0 = ["(0)", zlabel, "1", *[_m(z) for z in step.z_row], _m(step.z_value)] + ([""] if show_ratio else [])
    cells += [_cell(v, GREEN_BG if marks and j == step.entering + 3 else None) for j, v in enumerate(row0)]
    for i, row in enumerate(step.rows):
        ratio = ""
        if show_ratio:
            r = step.ratios[i]
            ratio = _f(r.value) if r.eligible and r.value is not None else "—"
        values = [f"({i + 1})", step.basis[i], "0", *[_f(v) for v in row], _f(step.rhs[i])] + ([ratio] if show_ratio else [])
        for j, v in enumerate(values):
            is_col = marks and j == step.entering + 3
            is_row = step.leaving_row == i
            pivot = is_col and is_row
            fill = RED_BG if is_row else GREEN_BG if is_col else None
            cells.append(_cell(v, fill, bold=pivot))
    cols = len(header)
    table = f"#table(columns: {cols}, align: right, {', '.join(cells)})"
    size = _table_text_size(cols)
    if size is None:
        return table + "\n"
    return f"#text(size: {size})[#set table(inset: 2.5pt)\n{table}]\n"


def _table_text_size(cols: int) -> str | None:
    """Letra más pequeña para tableros anchos (hasta 10 variables + holguras + artificiales)."""
    if cols <= 12:
        return None
    if cols <= 18:
        return "7.5pt"
    if cols <= 26:
        return "6pt"
    return "5pt"


def row_ops(ops: list[RowOpOut], columns: list[str]) -> str:
    out = ""
    for k, op in enumerate(ops):
        after = ", ".join(_m(v) for v in op.after)
        out += par(f"{k + 1}. {op.label}   →   {op.target} nueva = [ {after} ]")
    return out


def matrix(label: str, rows: list[list[str]]) -> str:
    cells = ", ".join(q(_f(v)) for row in rows for v in row)
    return f"#box[#{q(label + ' = ')} #table(columns: {len(rows[0])}, align: right, {cells})]\n"


def build_pdf(problem: Problem, resp: SolveResponse) -> bytes:
    source = build_source(problem, resp)
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "main.typ").write_text(source, encoding="utf-8")
        if resp.graph:
            (root / "grafico.svg").write_text(graph_svg(resp.graph), encoding="utf-8")
        return typst.compile(str(root / "main.typ"), root=str(root))


def build_source(problem: Problem, resp: SolveResponse) -> str:
    """Código Typst del reporte (separado de la compilación para poder probarlo)."""
    names = [f"X{j + 1}" for j in range(problem.n)]
    columns = [c.name for c in resp.standard_form.columns]
    minimize = resp.standard_form.minimize
    method_name = {"big_m": "Gran M", "revised": "Simplex revisado", "both": "Gran M y simplex revisado"}[resp.method]
    doc = [HEAD]
    if len(columns) + 5 > 18:
        doc.append("#set page(flipped: true)\n")  # tableros anchos: hoja horizontal
    doc.append(heading("Pivote: solución paso a paso", 1))

    doc.append(heading("Problema", 2))
    doc.append(par(f"{'Max' if problem.sense == 'max' else 'Min'} Z = {fmt_expr(problem.c, names)}"))
    for i in range(problem.m):
        doc.append(par(f"({i + 1})  {fmt_constraint(problem.A[i], names, problem.relations[i], problem.b[i])}"))
    doc.append(par("Todas las variables son no negativas. Método: " + method_name + "."))
    doc.append(heading("Resultado", 2))
    doc.append(f"#block(fill: rgb(\"#F3F5FB\"), inset: 8pt, radius: 4pt, width: 100%, {q(resp.message)})\n")

    doc.append(heading("Forma estándar", 2))
    for note in resp.standard_form.notes:
        doc.append(par("• " + note))

    if resp.steps:
        doc.append(heading("Paso a paso — Gran M (tablero)", 2))
        doc += _steps_section(resp.steps, columns, minimize)
    if resp.revised_steps:
        doc.append(heading("Paso a paso — Simplex revisado", 2))
        for rs in resp.revised_steps:
            label = "Óptimo" if rs.kind == "final" else f"Iteración {rs.index + 1}"
            doc.append(heading(label, 3))
            doc.append(par("VB: " + ", ".join(rs.basis) + f"    Z = CB·B⁻¹b = {_m(rs.z)}"))
            doc.append(matrix("B⁻¹", rs.B_inv))
            doc.append(par("CB·B⁻¹ = [ " + ", ".join(_m(v) for v in rs.y) + " ]"))
            doc.append(par("Evaluadores CB·B⁻¹A − c = [ " + ", ".join(_m(v) for v in rs.evaluators) + " ]"))
            if rs.E:
                doc.append(matrix("E", rs.E))
            doc.append(tableau(rs.tableau, columns, minimize))
            doc += _reasons(rs.tableau)

    sol = resp.solution
    if sol.z is not None:
        doc.append(heading("Solución", 2))
        doc.append(par(f"Z = {_f(sol.z)}"))
        doc.append(par("   ".join(f"{v.name} = {_f(v.value)}" for v in sol.variables)))
        if sol.alternative:
            doc.append(par("Solución alterna: " + "   ".join(f"{v.name} = {_f(v.value)}" for v in sol.alternative)))
        for c in sol.constraints:
            kind = f"{c.kind} {c.variable}" if c.variable else "igualdad"
            state = "activa" if c.active else "no activa"
            doc.append(par(f"Restricción {c.index + 1}: {kind} = {_f(c.value)} ({state})"))

    if resp.graph:
        doc.append(heading("Método gráfico", 2))
        doc.append('#align(center, image("grafico.svg", width: 11cm))\n')
        for v in resp.graph.vertices:
            mark = "  ← óptimo" if v.optimal else ""
            doc.append(par(f"{v.label} = ({_f(v.x)}, {_f(v.y)}),  Z = {_f(v.z)}{mark}"))
    elif resp.graph_notice:
        doc.append(heading("Método gráfico", 2))
        doc.append(par(resp.graph_notice))

    if resp.sensitivity:
        s = resp.sensitivity
        doc.append(heading("Análisis de sensibilidad", 2))
        doc.append(heading("Lados derechos", 3))
        for c in s.constraints:
            doc.append(par(f"Restricción {c.index + 1}: precio sombra {_f(c.shadow_price)}; intervalo para permanecer "
                           f"factible {_range(c.rhs_range)}. {c.interpretation}"))
        doc.append(heading("Coeficientes de la función objetivo", 3))
        for v in s.variables:
            reduced = "—" if v.reduced_cost is None else _f(v.reduced_cost)
            doc.append(par(f"{v.name}: costo reducido {reduced}; intervalo para permanecer óptima "
                           f"{_range(v.cost_range)}. {v.interpretation}"))
        for n in s.notes:
            doc.append(par(n))

    if resp.comparison:
        doc.append(heading("Comparación de métodos", 2))
        doc.append(par(resp.comparison.summary))
        for r in resp.comparison.rows:
            doc.append(par(f"Iteración {r.iteration}: base {', '.join(r.basis_big_m)}; entra {r.entering}, sale {r.leaving}."))

    return "".join(doc)


def _steps_section(steps: list[StepOut], columns: list[str], minimize: bool) -> list[str]:
    out: list[str] = []
    k = 0
    for step in steps:
        if step.prep_operations:
            out.append(par("Renglón 0 en términos de las no básicas:"))
            out.append(row_ops(step.prep_operations, columns))
        if step.entering is None:
            out.append(heading("Tablero óptimo" if step.kind == "final" else "Tablero final", 3))
        else:
            k += 1
            out.append(heading(f"Iteración {k}", 3))
        out.append(tableau(step, columns, minimize))
        out += _reasons(step)
        if step.operations:
            out.append(par("Operaciones de fila:"))
            out.append(row_ops(step.operations, columns))
    return out


def _reasons(step: StepOut) -> list[str]:
    out = []
    if step.entering_reason:
        out.append(par(step.entering_reason))
    if step.leaving_reason:
        out.append(par(step.leaving_reason))
    return out


def _range(r) -> str:
    lo = "(−∞" if r.low is None else f"[{_f(r.low)}"
    hi = "∞)" if r.high is None else f"{_f(r.high)}]"
    return f"{lo}, {hi}"

