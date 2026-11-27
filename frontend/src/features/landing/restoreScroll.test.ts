import { describe, expect, it } from "vitest";
import { restoreTarget } from "./restoreScroll";

describe("restoreTarget", () => {
  it("al recargar vuelve a la posición guardada", () => {
    expect(restoreTarget("reload", "2331")).toBe(2331);
  });
  it("una visita nueva (enlace, URL escrita, marcador) empieza en la portada", () => {
    expect(restoreTarget("navigate", "5500")).toBeNull();
    expect(restoreTarget(undefined, "5500")).toBeNull();
  });
  it("sin posición guardada o en la portada no hace nada", () => {
    expect(restoreTarget("reload", null)).toBeNull();
    expect(restoreTarget("reload", "0")).toBeNull();
    expect(restoreTarget("reload", "abc")).toBeNull();
  });
});
