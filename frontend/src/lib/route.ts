import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { createElement } from "react";

/** Dos pantallas: la landing en "/" y la herramienta en "/app". */
export type Route = "landing" | "app";

export function routeFor(pathname: string): Route {
  return pathname === "/app" || pathname.startsWith("/app/") ? "app" : "landing";
}

/**
 * Cambia de pantalla sin recargar la página: así el problema que se estaba escribiendo
 * en /app sigue en memoria si el usuario va a la landing y vuelve.
 */
export function navigate(path: string): void {
  window.history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo(0, 0);
}

const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
};

export function useRoute(): Route {
  return useSyncExternalStore(
    subscribe,
    () => routeFor(window.location.pathname),
    () => "landing",
  );
}

/** Enlace interno: clic normal navega sin recargar; Ctrl/Cmd/Shift o botón medio se dejan al navegador. */
export function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(href);
  };
  return createElement("a", { href, onClick: handle, ...rest });
}
