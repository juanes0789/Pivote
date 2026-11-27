/**
 * Todo lo que conecta la landing con el scroll vive aquí (es el único archivo que usa GSAP).
 * Las escenas no animan nada por su cuenta: reciben un número de 0 a 1 (cuánto se ha bajado
 * dentro de la escena) y pintan el estado que les dice `phaseAt` en script.ts.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useState, useSyncExternalStore, type RefObject } from "react";

gsap.registerPlugin(ScrollTrigger);

const QUERY = "(prefers-reduced-motion: reduce)";
const media = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(QUERY) : null);

/** true si la persona pidió menos movimiento (o si no hay navegador, como en las pruebas). */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = media();
      m?.addEventListener("change", cb);
      return () => m?.removeEventListener("change", cb);
    },
    () => media()?.matches ?? true,
    () => true,
  );
}

/**
 * Fija la sección mientras se baja `length` (p. ej. "250%" de la altura de la ventana) y devuelve
 * el progreso dentro de ella, de 0 a 1, suavizado. Sin `enabled` devuelve 1 (escena completa).
 */
export function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  { length, enabled }: { length: string; enabled: boolean },
): number {
  const [progress, setProgress] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    const proxy = { p: 0 };
    const follow = (target: number, duration: number) =>
      gsap.to(proxy, {
        p: target,
        duration,
        ease: "power2.out",
        overwrite: true,
        onUpdate: () => setProgress(proxy.p),
      });
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: `+=${length}`,
      pin: true,
      onUpdate: (self) => follow(self.progress, 0.35),
      // Al recargar a mitad de la escena, o al recalcular posiciones, se salta directo al estado correcto.
      onRefresh: (self) => follow(self.progress, 0),
    });
    follow(st.progress, 0);
    return () => {
      gsap.killTweensOf(proxy);
      st.kill();
    };
  }, [ref, length, enabled]);

  return enabled ? progress : 1;
}
