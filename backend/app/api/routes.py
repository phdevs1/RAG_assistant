import logging

from fastapi import APIRouter

from app.core.errors import AppError
from app.schemas import (
    ApiResponse,
    ChatRequest,
    ChatResult,
    HealthStatus,
    RetrieverInfo,
)
from app.services import rag

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["legal"])


@router.get("/health", summary="Estado del servicio", response_model=ApiResponse[HealthStatus])
def health():
    return ApiResponse(data=HealthStatus(status="ok"))


@router.get(
    "/retriever-info", summary="Configuración del retriever", response_model=ApiResponse[RetrieverInfo])
def retriever_info():
    return ApiResponse(data=rag.get_retriever_info())


# `def` (no async): FastAPI lo ejecuta en un threadpool, el RAG es bloqueante.
@router.post(
    "/chat",
    summary="Consultar los contratos",
    response_model=ApiResponse[ChatResult],
    responses={
        422: {"model": ApiResponse[None], "description": "Datos de entrada inválidos"},
        502: {"model": ApiResponse[None], "description": "Fallo en el pipeline RAG"},
    },
)
def chat(body: ChatRequest):
    try:
        answer, docs = rag.query_rag(body.question)
    except Exception as exc:
        logger.exception("Fallo en el pipeline RAG")
        raise AppError("rag_error", "No se pudo procesar la consulta", 502) from exc
    return ApiResponse(data=ChatResult(answer=answer, docs=docs))
