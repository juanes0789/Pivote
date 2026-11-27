import { describe, expect, it } from "vitest";
import { routeFor } from "./route";

describe("routeFor", () => {
  it("la herramienta vive en /app", () => {
    expect(routeFor("/app")).toBe("app");
    expect(routeFor("/app/")).toBe("app");
    expect(routeFor("/app/algo")).toBe("app");
  });
  it("todo lo demás muestra la landing, nunca una pantalla en blanco", () => {
    expect(routeFor("/")).toBe("landing");
    expect(routeFor("/algo")).toBe("landing");
    expect(routeFor("/aplicacion")).toBe("landing");
    expect(routeFor("")).toBe("landing");
  });
});
