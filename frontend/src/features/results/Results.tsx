import { useProblem } from "../../store/problem";

export function Results() {
  const result = useProblem((s) => s.result);
  return <div className="p-7">{result?.message}</div>;
}
