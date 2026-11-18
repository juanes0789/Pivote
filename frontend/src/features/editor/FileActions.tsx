import { useRef, useState } from "react";
import { parseProblemFile, serializeProblem } from "../../lib/problemFile";
import { useProblem } from "../../store/problem";

const button = "rounded-md border-[1.5px] border-ink bg-white px-3 py-1 text-sm font-semibold hover:bg-line";

/** Abrir y guardar el problema como archivo JSON. */
export function FileActions() {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const blob = new Blob([serializeProblem(useProblem.getState().problem)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pivote-problema.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const open = async (file: File | undefined) => {
    if (!file) return;
    const parsed = parseProblemFile(await file.text());
    if ("error" in parsed) setError(`No se pudo abrir «${file.name}»: ${parsed.error}`);
    else {
      setError(null);
      useProblem.getState().loadProblem(parsed.problem);
    }
    if (input.current) input.current.value = "";
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button type="button" className={button} onClick={() => input.current?.click()}>
          Abrir
        </button>
        <button type="button" className={button} onClick={save}>
          Guardar
        </button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Abrir problema desde un archivo JSON"
          onChange={(e) => open(e.target.files?.[0])}
        />
      </div>
      {error && (
        <p role="alert" className="max-w-md text-right text-xs text-red">
          {error}
        </p>
      )}
    </div>
  );
}
