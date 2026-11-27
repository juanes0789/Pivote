import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SolveResponse } from "../../api/client";
import data from "../landing/landing.json";
import { Tableau } from "./Tableau";

const solve = data.solve as unknown as SolveResponse;
const [s0, s1] = solve.steps!;
const cols = solve.standard_form.columns.map((c) => c.name);
type Props = ComponentProps<typeof Tableau>;
const html = (p: Partial<Props> = {}) => renderToStaticMarkup(<Tableau step={s0} columns={cols} {...p} />);
const PIVOT_CIRCLE = "rounded-[50%]";

describe("Tableau por etapas", () => {
  it("sin props se ve como la etapa 4 (igual que hoy)", () => {
    expect(html()).toBe(html({ stage: 4 }));
  });
  it("etapa 0: sin marcas", () => {
    const h = html({ stage: 0 });
    expect(h).not.toContain("entra");
    expect(h).not.toContain("sale");
    expect(h).not.toContain("Razón");
  });
  it("etapa 1: solo la columna que entra", () => {
    const h = html({ stage: 1 });
    expect(h).toContain("entra");
    expect(h).not.toContain("Razón");
    expect(h).not.toContain("sale");
  });
  it("etapa 2: agrega las razones", () => {
    const h = html({ stage: 2 });
    expect(h).toContain("Razón");
    expect(h).not.toContain("sale");
  });
  it("etapa 3: agrega la fila que sale, sin encerrar el pivote", () => {
    const h = html({ stage: 3 });
    expect(h).toContain("sale");
    expect(h).not.toContain(PIVOT_CIRCLE);
  });
  it("etapa 4: pivote encerrado", () => {
    expect(html({ stage: 4 })).toContain(PIVOT_CIRCLE);
  });
  it("la celda del pivote se puede ubicar en cualquier etapa", () => {
    for (const stage of [0, 1, 2, 3, 4] as const) {
      expect(html({ stage }).match(/data-pivot/g)).toHaveLength(1);
    }
  });
});

describe("Tableau con notas de razón", () => {
  const NOTE = "coeficiente ≤ 0: no limita";
  const visible = (h: string) => h.replace(/title="[^"]*"/g, "");
  it("sin ratioNotes la nota solo está en el title", () => {
    const h = renderToStaticMarkup(<Tableau step={s1} columns={cols} />);
    expect(h).toContain(NOTE);
    expect(visible(h)).not.toContain(NOTE);
  });
  it("con ratioNotes la nota se lee en la celda", () => {
    const h = renderToStaticMarkup(<Tableau step={s1} columns={cols} ratioNotes />);
    expect(visible(h)).toContain(NOTE);
  });
});
