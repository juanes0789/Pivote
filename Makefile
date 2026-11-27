.PHONY: install dev test api-types landing-data docker

install:
	cd backend && uv sync
	cd frontend && npm install

dev:
	./scripts/dev.sh

test:
	cd backend && uv run pytest -q
	cd frontend && npm test && npx tsc -b --noEmit

# Regenera los tipos del frontend desde la API (con el backend corriendo).
api-types:
	cd frontend && npm run gen:api

# Regenera los datos de la landing con el solver real.
landing-data:
	cd backend && uv run python -m app.examples.landing ../frontend/src/features/landing/landing.json

# Todo en Docker (plan B para la sustentación): http://localhost:8080
docker:
	docker compose up --build
