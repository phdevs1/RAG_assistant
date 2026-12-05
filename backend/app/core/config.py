from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore")

    openai_api_key: str = ""

    # Modelos
    embedding_model: str = "text-embedding-3-large"
    query_model: str = "gpt-5-nano"  # genera variaciones de la consulta
    generation_model: str = "gpt-5-nano"  # modelo barato; cambiar vía GENERATION_MODEL

    # Vector store
    chroma_db_path: Path = BASE_DIR / "data" / "chroma_db"
    contracts_path: Path = BASE_DIR / "data" / "contratos"

    # Retriever
    search_type: str = "mmr"
    search_k: int = 2
    mmr_diversity_lambda: float = 0.7
    mmr_fetch_k: int = 20
    enable_hybrid_search: bool = True
    similarity_threshold: float = 0.70

    # Ingesta
    chunk_size: int = 5000
    chunk_overlap: int = 1000

    # API
    cors_origins: list[str] = ["http://localhost:5173"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
