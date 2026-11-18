import os

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router


def _cors_origins() -> list[str]:
    extra = os.environ.get("PIVOTE_CORS_ORIGINS", "")
    return ["http://localhost:5173"] + [o.strip() for o in extra.split(",") if o.strip()]


app = FastAPI(title="Pivote API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router)


_PYDANTIC_MESSAGES = {
    "missing": "Este campo es obligatorio.",
    "literal_error": "Valor no permitido.",
    "string_type": "Debe ser texto con un número (ej. \"3\" o \"1/2\").",
    "list_type": "Debe ser una lista.",
}


@app.exception_handler(RequestValidationError)
async def _validation_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    errors = []
    for err in exc.errors():
        loc = [p for p in err["loc"] if p not in ("body",)]
        if loc and loc[0] == "problem":
            loc = loc[1:]
        errors.append(
            {"path": loc, "message": _PYDANTIC_MESSAGES.get(err["type"], "Valor inválido.")}
        )
    return JSONResponse(status_code=422, content={"errors": errors})
