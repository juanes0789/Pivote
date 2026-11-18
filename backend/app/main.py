import os

from fastapi import FastAPI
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
