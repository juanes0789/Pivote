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
  it("llamado a usar Pivote", () => {
    expect(html).toContain("Tu problema, paso a paso.");
    expect(html).toContain("o prueba los 7 problemas del enunciado");
    expect((html.match(/href="\/app"/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
