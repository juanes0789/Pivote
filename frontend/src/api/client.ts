import type { components } from "./schema";

export type SolveRequest = components["schemas"]["SolveRequest"];
export type SolveResponse = components["schemas"]["SolveResponse"];
export type StepOut = components["schemas"]["StepOut"];
export type ProblemIn = components["schemas"]["ProblemIn"];
export type ConstraintIn = components["schemas"]["ConstraintIn"];
export type ExampleOut = components["schemas"]["ExampleOut"];
export type FieldError = components["schemas"]["FieldErrorOut"];

const BASE = import.meta.env.VITE_API_URL ?? "";

export class ApiValidationError extends Error {
  errors: FieldError[];
  constructor(errors: FieldError[]) {
    super("Hay campos con errores.");
    this.errors = errors;
  }
}

export class ApiNetworkError extends Error {
  constructor() {
    super(
      "No se pudo conectar con el servidor de cálculo. Revisa que el backend esté en ejecución e inténtalo de nuevo.",
    );
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiNetworkError();
  }
  if (res.status === 422) {
    const body = (await res.json()) as { errors: FieldError[] };
    throw new ApiValidationError(body.errors);
  }
  if (!res.ok) throw new ApiNetworkError();
  return (await res.json()) as T;
}

export function solve(req: SolveRequest): Promise<SolveResponse> {
  return request<SolveResponse>("/api/v1/solve", { method: "POST", body: JSON.stringify(req) });
}

export function getExamples(): Promise<ExampleOut[]> {
  return request<ExampleOut[]>("/api/v1/examples");
}

/** PDF del paso a paso (el backend arma el documento con Typst). */
export async function downloadPdf(req: SolveRequest): Promise<Blob> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/v1/report/pdf`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
  } catch {
    throw new ApiNetworkError();
  }
  if (res.status === 422) throw new ApiValidationError(((await res.json()) as { errors: FieldError[] }).errors);
  if (!res.ok) throw new ApiNetworkError();
  return res.blob();
}

export function getHealth(): Promise<{ status: string }> {
  return request<{ status: string }>("/api/v1/health");
}
