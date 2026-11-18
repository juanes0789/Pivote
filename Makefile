.PHONY: install dev test api-types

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
