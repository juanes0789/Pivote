# syntax=docker/dockerfile:1
# --- Dependencias: uv instala el entorno virtual a partir de uv.lock (sin dependencias de desarrollo) ---
FROM ghcr.io/astral-sh/uv:0.11.8 AS uv

FROM python:3.12-slim AS builder
COPY --from=uv /uv /usr/local/bin/uv
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --frozen --no-dev --no-install-project
COPY app ./app

# --- Ejecución: solo Python, el entorno virtual y el código; usuario sin privilegios ---
FROM python:3.12-slim AS runtime
RUN useradd --create-home --uid 10001 pivote
WORKDIR /app
COPY --from=builder /app/.venv /app/.venv
COPY --chown=pivote:pivote app ./app
ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1 PORT=8000
USER pivote
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\", \"8000\")}/api/v1/health')"
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
