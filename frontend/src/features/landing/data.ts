import type { ProblemIn, SolveResponse } from "../../api/client";
import type { components } from "../../api/schema";
import json from "./landing.json";

/** Fragmentos reales de otros ejemplos del enunciado para la escena "Lo que hace Pivote". */
export type Showcase = {
  bigM: { example: string; column: string; value: components["schemas"]["MValueOut"] };
  revisedBInv: string[][];
  comparison: string;
  cases: { kind: "infeasible" | "unbounded" | "multiple" | "degenerate"; example: string; message: string }[];
};

/** Lo que genera `make landing-data` (backend/app/examples/landing.py). */
export type LandingData = { problem: ProblemIn; solve: SolveResponse; showcase: Showcase };

// La prueba del backend garantiza que este JSON coincide con el solver, así que el cast es seguro.
export const landing = json as unknown as LandingData;
