import { lazy, Suspense } from "react";
import { useRoute } from "./lib/route";

// Cada pantalla en su propio archivo JS: la herramienta no descarga la animación de la landing.
const App = lazy(() => import("./App"));
const Landing = lazy(() => import("./features/landing/Landing"));

export default function Root() {
  const route = useRoute();
  return (
    <Suspense fallback={<div className="min-h-screen bg-board" />}>{route === "app" ? <App /> : <Landing />}</Suspense>
  );
}
