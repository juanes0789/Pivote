import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SolveResponse } from "../../api/client";
import data from "../landing/landing.json";
import { GraphPanel } from "./GraphPanel";

const graph = (data.solve as unknown as SolveResponse).graph!;
const RED = "#D23A2E";

describe("GraphPanel en la landing", () => {
  it("sin props nuevas se ve como hoy", () => {
    expect(renderToStaticMarkup(<GraphPanel graph={graph} />)).toBe(
      renderToStaticMarkup(<GraphPanel graph={graph} showOptimum />),
    );
  });
  it("showOptimum={false} no revela el óptimo", () => {
    const h = renderToStaticMarkup(<GraphPanel graph={graph} showOptimum={false} upToStep={1} />);
    expect(h).not.toContain(RED);
    expect(h).not.toContain("Recta de Z en el óptimo");
  });
  it("zLevel dibuja la recta de isoutilidad en ese nivel", () => {
    const h = renderToStaticMarkup(<GraphPanel graph={graph} showOptimum={false} zLevel={2400} />);
    expect(h).toContain("Recta de isoutilidad");
    expect(h).not.toContain("en el óptimo");
    expect(h).toContain(RED); // la recta de Z se dibuja en rojo
  });
});
