import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.core.config import get_settings
from app.core.errors import register_exception_handlers
from app.services.rag import get_rag_system

logging.basicConfig(level=logging.INFO)
settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    get_rag_system()  # precalienta el RAG al arrancar (falla rápido si hay mala config)
    yield


app = FastAPI(
    title="Asistente Legal RAG API",
    version="1.0.0",
    description=(
        "Asistente legal RAG sobre contratos de arrendamiento.\n\n"
        "Todas las respuestas usan el envelope `{success, data, error}`."
    ),
    openapi_tags=[{"name": "legal", "description": "Consultas sobre contratos"}],
    docs_url="/api/docs",  # Swagger UI
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)
register_exception_handlers(app)
app.include_router(router)
