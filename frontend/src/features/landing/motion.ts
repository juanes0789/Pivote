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
const SCROLL_KEY = "pivote-landing-scroll";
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
 * el progreso dentro de ella, de 0 a 1, suavizado. Con `pin: false` la sección no se fija: el progreso
 * va de 0 (su borde superior entra por abajo) a 1 (llega al tercio superior). Sin `enabled` devuelve 1.
 */
export function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  { length = "100%", enabled, pin = true }: { length?: string; enabled: boolean; pin?: boolean },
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
      start: pin ? "top top" : "top 85%",
      end: pin ? `+=${length}` : "top 30%",
      pin,
      onUpdate: (self) => follow(self.progress, 0.35),
      // Al recargar a mitad de la escena, o al recalcular posiciones, se salta directo al estado correcto.
      onRefresh: (self) => follow(self.progress, 0),
    });
    follow(st.progress, 0);
    return () => {
      gsap.killTweensOf(proxy);
      st.kill();
    };
  }, [ref, length, enabled, pin]);

  return enabled ? progress : 1;
}

/**
 * Parallax: cada elemento con data-speed sube más rápido o más lento que el scroll
 * (0.2 la cuadrícula, 0.5 el contenido, 1 las notas a mano), dentro de su sección.
 */
export function useParallax(root: RefObject<HTMLElement | null>, enabled: boolean): void {
  useLayoutEffect(() => {
    const el = root.current;
    if (!enabled || !el) return;
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>("[data-speed]").forEach((layer) => {
        const speed = Number(layer.dataset.speed);
        gsap.to(layer, {
          yPercent: -speed * 30,
          ease: "none",
          scrollTrigger: { trigger: layer.closest("section") ?? layer, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
    }, el);
    // Las fuentes (Kalam) cambian la altura de las escenas: hay que recalcular dónde empieza cada una.
    const refresh = () => ScrollTrigger.refresh();
    // Al recargar, el navegador intenta volver a la posición antes de que la landing exista (se carga
    // aparte) y termina arriba. Se guarda la posición y se restaura cuando las escenas ya están medidas.
    const saved = Number(sessionStorage.getItem(SCROLL_KEY) ?? 0);
    const save = () => sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
    window.addEventListener("pagehide", save);
    document.fonts?.ready.then(() => {
      refresh();
      if (saved > 0 && window.scrollY === 0) window.scrollTo(0, saved);
    });
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pagehide", save);
      save(); // al ir a /app y volver, se regresa al mismo punto
      window.clearTimeout(timer);
      ctx.revert();
    };
  }, [root, enabled]);
}
