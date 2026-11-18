import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getHealth } from "../../api/client";

/** Avisa si el servidor de cálculo tarda en responder (p. ej. el arranque en frío de Render). */
export function ServerStatus() {
  const health = useQuery({ queryKey: ["health"], queryFn: getHealth, retry: 12, retryDelay: 2500 });
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 1500);
    return () => clearTimeout(t);
  }, []);

  if (health.isSuccess) return null;
  if (health.isError)
    return (
      <p role="alert" className="border-b border-red/40 bg-red/5 px-5 py-2 text-sm text-red sm:px-7">
        No se pudo conectar con el servidor de cálculo.{" "}
        <button type="button" className="font-semibold underline" onClick={() => health.refetch()}>
          Reintentar
        </button>
      </p>
    );
  if (!slow) return null;
  return (
    <p role="status" className="border-b border-blue/30 bg-blue/5 px-5 py-2 text-sm sm:px-7">
      Conectando con el servidor de cálculo… la primera vez puede tardar unos segundos.
    </p>
  );
}
