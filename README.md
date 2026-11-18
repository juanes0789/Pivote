# Pivote — Programación lineal paso a paso

Aplicación web educativa para resolver problemas de programación lineal con el **método de la Gran M**
(implementación propia, con fracciones exactas y M simbólica) y ver el proceso completo: forma estándar,
cada iteración con la variable que entra, la prueba de la razón mínima, la que sale, el pivote, el tablero
y la justificación de cada decisión.

Proyecto de Optimización — Universidad de Antioquia, Facultad de Ingeniería (2026-2).

## Qué hace (fase 1)

- Entrada general: Max/Min, hasta 10 variables y 10 restricciones (≤, ≥, =), lados derechos de cualquier signo,
  con validación campo por campo (acepta enteros, decimales con punto y fracciones como `2/5`).
- Solución **directa** o **paso a paso**, con el tablero en el formato del curso (Ec #, VB, renglón 0 = zⱼ − cⱼ).
- Solución óptima, valor de Z, holgura/exceso de cada restricción y si está activa.
- Casos especiales con mensaje claro: infactible, no acotado, óptimos múltiples (con la solución alterna) y degenerado.
- Fracciones exactas en todo el proceso, con opción de verlas en decimales.
- Los 7 problemas del enunciado se cargan como ejemplos.

## Requisitos

- Python ≥ 3.12 y [uv](https://docs.astral.sh/uv/)
- Node.js 22 y npm

## Instalación y ejecución

```bash
make install   # dependencias de backend y frontend
make dev       # backend en :8000 y frontend en http://localhost:5173
make test      # pruebas del backend (pytest) y del frontend (vitest + tipos)
```

Sin `make`:

```bash
cd backend && uv sync && uv run uvicorn app.main:app --port 8000
cd frontend && npm install && npm run dev
```

## Estructura

```
backend/                 API (FastAPI). Toda la matemática vive aquí, con fracciones exactas.
  app/domain/            números exactos (Fraction), M simbólica (MValue) y modelo del problema
  app/standardize/       forma estándar: Min → Max(−Z), lados derechos negativos, S y R
  app/solvers/big_m.py   simplex de tablero con Gran M; guarda cada iteración
  app/analysis/          solución, holguras/excesos y casos especiales
  app/explain/           textos de justificación en español
  app/api/               rutas /api/v1/solve, /api/v1/examples y el contrato JSON
  tests/                 incluye los 7 problemas del enunciado (test_golden.py)
frontend/                React + TypeScript (Vite). Solo presenta; los tipos se generan de la API.
docs/                    diseño, planes y capturas de pantalla
```

## Fuentes

- Enunciado del proyecto y material de clase del curso (simplex revisado y análisis de sensibilidad).
- Hillier y Lieberman, *Introducción a la investigación de operaciones*; Taha, *Investigación de operaciones*.
- No se copió código de repositorios públicos. Las librerías de optimización no se usan para producir resultados.
