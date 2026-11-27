import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Landing from "./Landing";

// En node no hay matchMedia: la landing sale en su versión estática (la misma de movimiento reducido).
const html = renderToStaticMarkup(<Landing />);

describe("Landing estática", () => {
  it("portada", () => {
    expect(html).toContain("Cada pivote es un salto a otro vértice.");
    expect(html).toContain("baja para pivotear ↓");
  });
  it("iteración 1 con los textos del solver", () => {
    expect(html).toContain("Entra X2: su evaluador, −80, es el más negativo del renglón 0.");
    expect(html).toContain("Sale S2: tiene la menor razón, 90 ÷ 3 = 30.");
    expect(html).toContain("F2 ← F2 / 3");
    expect(html).toContain("R0 ← R0 + (80)·F2");
    expect(html).toContain("(0, 30) · Z = 2400");
  });
  it("forma estándar", () => {
    expect(html).toContain("+ S₁");
    expect(html).toContain("Pivote también hace Min → Max(−Z), excesos, artificiales y lados derechos negativos.");
  });
  it("iteración 2", () => {
    expect(html).toContain("Entra X1: su evaluador, −70/3, es el más negativo del renglón 0.");
    expect(html).toContain("coeficiente ≤ 0: no limita");
    expect(html).toContain("(42, 16) · Z = 3380");
  });
  it("óptimo", () => {
    expect(html).toContain("X₁ = 42 · X₂ = 16");
    expect(html).toContain("En el renglón 0 ya no hay evaluadores negativos: la solución es óptima.");
    expect(html).toContain("aumenta Z en 22");
  });
  it("lo que hace Pivote, con fragmentos reales", () => {
    expect(html).toContain("−7M + 4");
    expect(html).toContain("La solución no está acotada");
    expect(html).toContain("Hay soluciones óptimas múltiples");
  });
  it("llamado a usar Pivote", () => {
    expect(html).toContain("Tu problema, paso a paso.");
    expect(html).toContain("o prueba los 7 problemas del enunciado");
    expect((html.match(/href="\/app"/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
