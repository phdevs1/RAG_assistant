from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict, Field

T = TypeVar("T")


# ---------- Envelope estándar ----------
class ErrorDetail(BaseModel):
    code: str
    message: str
    details: list[dict] | None = None


class ApiResponse(BaseModel, Generic[T]):
    """Todas las respuestas de la API usan este formato."""

    success: bool = True
    data: T | None = None
    error: ErrorDetail | None = None


# ---------- Modelos de dominio ----------
class ChatRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    question: str = Field(
        min_length=3,
        max_length=2000,
        description="Pregunta sobre los contratos de arrendamiento",
        examples=["¿Dónde se encuentra el local del contrato de María Jiménez Campos?"],
    )


class DocumentOut(BaseModel):
    fragmento: int
    contenido: str
    fuente: str
    pagina: int | str


class ChatResult(BaseModel):
    answer: str
    docs: list[DocumentOut]


class RetrieverInfo(BaseModel):
    tipo: str
    documentos: int
    diversidad: float
    candidatos: int
    umbral: float | None
    modelo_consultas: str
    modelo_respuestas: str


class HealthStatus(BaseModel):
    status: str
