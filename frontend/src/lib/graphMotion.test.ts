import { describe, expect, it } from "vitest";
import data from "../features/landing/landing.json";
import { isoLine, partialPath } from "./graphMotion";

describe("isoLine", () => {
  it("recta de Z en el óptimo del problema 1 (igual a la del backend)", () => {
    expect(isoLine([50, 80], 3380, 113, 50)).toEqual([
      [0, 42.25],
      [67.6, 0],
    ]);
  });
  it("corta el borde superior y el derecho", () => {
    expect(isoLine([50, 80], 8000, 113, 50)).toEqual([
      [80, 50],
      [113, 29.375],
    ]);
  });
  it("sin segmento si solo toca una esquina o no toca la caja", () => {
    expect(isoLine([50, 80], 0, 113, 50)).toBeNull();
    expect(isoLine([50, 80], 20000, 113, 50)).toBeNull();
  });
});

describe("partialPath", () => {
  const path = data.solve.graph.path;
  it("a mitad del primer salto", () => {
    expect(partialPath(path, 1, 0.5)).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 15 },
    ]);
  });
  it("segundo salto completo", () => {
    expect(partialPath(path, 2, 1)).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 30 },
      { x: 42, y: 16 },
    ]);
  });
  it("segundo salto sin empezar", () => {
    expect(partialPath(path, 2, 0)).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 30 },
      { x: 0, y: 30 },
    ]);
  });
});
