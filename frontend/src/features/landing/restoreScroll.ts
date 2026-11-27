/**
 * Al recargar, el navegador intenta volver a la posición del scroll antes de que la landing exista
 * (se carga en un archivo aparte) y termina arriba. Guardamos la posición al salir y la restauramos
 * nosotros, pero solo si fue una recarga: una visita nueva siempre empieza en la portada.
 */
export const SCROLL_KEY = "pivote-landing-scroll";

/** A qué altura volver, o null para quedarse donde está. */
export function restoreTarget(navigationType: string | undefined, saved: string | null): number | null {
  if (navigationType !== "reload" || saved === null) return null;
  const y = Number(saved);
  return Number.isFinite(y) && y > 0 ? y : null;
}

/** Tipo de la carga actual de la página: "navigate", "reload", "back_forward"… */
export function navigationType(): string | undefined {
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return entry?.type;
}
