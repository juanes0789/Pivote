import { useMutation } from "@tanstack/react-query";
import { ApiValidationError, solve, type FieldError, type ProblemIn } from "../../api/client";
import { validateNumber } from "../../lib/problemText";
import { useProblem, type Method, type Mode } from "../../store/problem";

function localErrors(p: ProblemIn): FieldError[] {
  const errors: FieldError[] = [];
  p.objective.forEach((v, j) => {
    const msg = validateNumber(v);
    if (msg) errors.push({ path: ["objective", j], message: msg });
  });
  p.constraints.forEach((c, i) => {
    c.coefficients.forEach((v, j) => {
      const msg = validateNumber(v);
      if (msg) errors.push({ path: ["constraints", i, "coefficients", j], message: msg });
    });
    const msg = validateNumber(c.rhs);
    if (msg) errors.push({ path: ["constraints", i, "rhs"], message: msg });
  });
  return errors;
}

/** Valida en el navegador y, si todo está bien, pide la solución al backend. */
export function useSolve() {
  const { setFieldErrors, setResult } = useProblem.getState();
  const mutation = useMutation({
    // Se resuelve una copia fija del problema: si el usuario edita mientras llega la respuesta,
    // el resultado queda asociado a la versión que se envió y se marca como desactualizado.
    mutationFn: async (vars: { problem: ProblemIn; mode: Mode; method: Method }) => ({
      result: await solve({ problem: vars.problem, mode: vars.mode, method: vars.method }),
      vars,
    }),
    onSuccess: ({ result, vars }) => setResult(result, vars.problem, vars.mode, vars.method),
    onError: (err) => {
      if (err instanceof ApiValidationError) setFieldErrors(err.errors);
    },
  });

  const run = () => {
    const errors = localErrors(useProblem.getState().problem);
    if (errors.length) {
      setFieldErrors(errors);
      return;
    }
    const { problem, mode, method } = useProblem.getState();
    mutation.mutate({ problem: structuredClone(problem), mode, method });
  };

  const networkError =
    mutation.error && !(mutation.error instanceof ApiValidationError) ? mutation.error.message : null;
  return { run, pending: mutation.isPending, networkError };
}
