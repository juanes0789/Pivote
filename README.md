# Pivote — Programación lineal paso a paso

Aplicación web educativa para resolver problemas de programación lineal con métodos implementados por el
equipo — **Gran M** (tablero) y **simplex revisado** — mostrando el proceso completo con fracciones exactas.

Proyecto de Optimización — Universidad de Antioquia, Facultad de Ingeniería (2026-2).

**En línea:** https://pivote-green.vercel.app (herramienta en https://pivote-green.vercel.app/app).
El backend está en el plan gratuito de Render: la primera petición tras un rato sin uso puede tardar cerca de un minuto.

## Qué hace

- **Landing en `/`:** resuelve el problema 1 del enunciado mientras se baja (zoom al pivote, operaciones de fila,
  recorrido en el gráfico, óptimo y sensibilidad). Sus datos salen del solver (`make landing-data`) y una prueba avisa
  si quedan desactualizados. Con "reducir movimiento" se muestra como una secuencia estática. La herramienta está en `/app`.
- **Entrada general:** Max/Min, hasta 10 variables y 10 restricciones (≤, ≥, =), lados derechos de cualquier
  signo, validación campo por campo (enteros, decimales con punto y fracciones como `2/5`).
- **Métodos propios:** Gran M, simplex revisado o ambos con **comparación** de iteraciones.
  M se maneja como símbolo (a + bM) y todos los números son fracciones exactas.
- **Solución directa o paso a paso:** forma estándar (Min → Max(−Z), lados derechos negativos, S y R),
  cada iteración con la variable que entra, la prueba de la razón mínima, la que sale, el pivote, el tablero
  (o B, B⁻¹, C_B, x_B, c_B·B⁻¹, evaluadores y E en el revisado) y la justificación de cada decisión.
  Cada operación de fila se muestra aplicada: fila antes, término y fila resultante.
- **Solución óptima:** valor de cada variable, Z, holgura/exceso de cada restricción (activa o no).
- **Casos especiales:** infactible, no acotado, óptimos múltiples (con la solución alterna) y degenerado.
- **Método gráfico (n = 2):** región factible sombreada, restricciones rotuladas (y redundantes), vértices con
  su Z, recta de isoutilidad en el óptimo, regiones no acotadas o vacías, y el recorrido del simplex
  sincronizado con cada iteración. Con n > 2 avisa que no aplica.
- **Análisis de sensibilidad:** precios sombra, costos reducidos, intervalos para permanecer óptima (cⱼ) y
  factible (bᵢ), con interpretación en lenguaje natural.
- **Extras:** fracciones o decimales, guardar/abrir problemas en JSON, exportar el paso a paso a PDF,
  los 7 problemas del enunciado como ejemplos.

## Requisitos

- Python ≥ 3.12 y [uv](https://docs.astral.sh/uv/)
- Node.js 22 y npm
- (Opcional) Docker

## Ejecutar

```bash
make install   # dependencias de backend y frontend
make dev       # backend en :8000 y frontend en http://localhost:5173
make test      # pytest (backend) + vitest y tipos (frontend)
make landing-data  # regenera los datos de la landing tras cambiar el solver
make docker    # todo en Docker: http://localhost:8080
```

Sin `make`:

```bash
cd backend && uv sync && uv run uvicorn app.main:app --port 8000
cd frontend && npm install && npm run dev
```

## Desplegar

- **Backend (Render):** New → Blueprint → este repositorio (usa `render.yaml`). Definir `PIVOTE_CORS_ORIGINS`
  con la URL del frontend.
- **Frontend (Vercel):** importar el repositorio con *Root Directory* `frontend` y la variable
  `VITE_API_URL` = URL del backend en Render (el desplegado es `https://pivote-api-945d.onrender.com`).
- **Plan B en la sustentación:** `docker compose up --build` levanta todo en http://localhost:8080.

El plan gratuito de Render apaga el backend tras un rato sin uso; la interfaz muestra "Conectando con el
servidor…" mientras despierta.

## Estructura

```
backend/                     API (FastAPI). Toda la matemática vive aquí, con fracciones exactas.
  app/domain/                números exactos (Fraction), M simbólica (MValue), modelo y validación
  app/standardize/           forma estándar
  app/solvers/big_m.py       simplex de tablero con Gran M (anticiclado con Bland)
  app/solvers/revised.py     simplex revisado con B⁻¹ explícita
  app/analysis/              solución, casos especiales, sensibilidad y comparación
  app/graphical/             método gráfico exacto y su SVG
  app/report/                PDF con Typst
  app/explain/               textos de justificación en español
  app/api/                   rutas /api/v1/* y el contrato JSON
  tests/                     incluye los 7 problemas del enunciado y verificación contra scipy
frontend/                    React + TypeScript (Vite). Solo presenta; los tipos se generan de la API.
docs/capturas/               capturas de pantalla para el manual de usuario
```

## Fuentes

- Enunciado del proyecto y material de clase del curso (simplex revisado, análisis de sensibilidad).
- Hillier y Lieberman, *Introducción a la investigación de operaciones*; Taha, *Investigación de operaciones*.
- No se copió código de repositorios públicos. scipy solo se usa en las pruebas para **verificar** resultados.
