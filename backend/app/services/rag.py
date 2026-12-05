"""Sistema RAG: MMR + MultiQuery (+ Ensemble híbrido con similarity)."""

import logging
import os
from dataclasses import dataclass

from langchain_chroma import Chroma
from langchain_classic.retrievers.ensemble import EnsembleRetriever
from langchain_classic.retrievers.multi_query import MultiQueryRetriever
from langchain_core.documents import Document
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import PromptTemplate
from langchain_core.retrievers import BaseRetriever
from langchain_openai import ChatOpenAI, OpenAIEmbeddings

from app.core.config import Settings, get_settings
from app.services.prompts import MULTI_QUERY_PROMPT, RAG_TEMPLATE

logger = logging.getLogger(__name__)


@dataclass
class RagSystem:
    retriever: BaseRetriever
    chain: object  # prompt | llm | parser
    settings: Settings


def _chat_model(model: str, api_key: str, temperature: float = 0) -> ChatOpenAI:
    # Los modelos de razonamiento (gpt-5*) solo admiten temperatura por defecto.
    if model.startswith("gpt-5"):
        return ChatOpenAI(model=model, api_key=api_key)
    return ChatOpenAI(model=model, api_key=api_key, temperature=temperature)


def format_docs(docs: list[Document]) -> str:
    """Pre-procesa los fragmentos recuperados para el contexto del prompt."""
    formatted = []
    for i, doc in enumerate(docs, 1):
        header = f"[Fragmento {i}]"
        if "source" in doc.metadata:
            header += f" - Fuente: {os.path.basename(doc.metadata['source'])}"
        if "page" in doc.metadata:
            header += f" - Pagina: {doc.metadata['page']}"
        formatted.append(f"{header}\n{doc.page_content.strip()}")
    return "\n\n".join(formatted)


def build_rag_system(settings: Settings) -> RagSystem:
    vectorstore = Chroma(
        embedding_function=OpenAIEmbeddings(
            model=settings.embedding_model, api_key=settings.openai_api_key
        ),
        persist_directory=str(settings.chroma_db_path),
    )
    logger.info(
        "Chroma: %s (%d chunks)",
        settings.chroma_db_path,
        vectorstore._collection.count(),
    )

    llm_queries = _chat_model(settings.query_model, settings.openai_api_key)
    llm_generation = _chat_model(settings.generation_model, settings.openai_api_key)

    # Retriever MMR (Maximal Marginal Relevance)
    base_retriever = vectorstore.as_retriever(
        search_type=settings.search_type,
        search_kwargs={
            "k": settings.search_k,
            "lambda_mult": settings.mmr_diversity_lambda,
            "fetch_k": settings.mmr_fetch_k,
        },
    )

    # Retriever adicional por similitud de coseno
    similarity_retriever = vectorstore.as_retriever(
        search_type="similarity", search_kwargs={"k": settings.search_k}
    )

    mmr_multi_retriever = MultiQueryRetriever.from_llm(
        retriever=base_retriever,
        llm=llm_queries,
        prompt=PromptTemplate.from_template(MULTI_QUERY_PROMPT),
    )

    if settings.enable_hybrid_search:
        retriever: BaseRetriever = EnsembleRetriever(
            retrievers=[mmr_multi_retriever, similarity_retriever],
            weights=[0.7, 0.3],  # mayor peso a MMR
        )
    else:
        retriever = mmr_multi_retriever

    chain = PromptTemplate.from_template(RAG_TEMPLATE) | llm_generation | StrOutputParser()
    return RagSystem(retriever=retriever, chain=chain, settings=settings)


_system: RagSystem | None = None


def get_rag_system() -> RagSystem:
    """Singleton perezoso (equivalente al st.cache_resource original)."""
    global _system
    if _system is None:
        _system = build_rag_system(get_settings())
    return _system


def query_rag(question: str) -> tuple[str, list[dict]]:
    system = get_rag_system()
    docs = system.retriever.invoke(question)  # se recupera una sola vez
    answer = system.chain.invoke({"context": format_docs(docs), "question": question})

    docs_info = []
    for i, doc in enumerate(docs[: system.settings.search_k], 1):
        content = doc.page_content
        docs_info.append(
            {
                "fragmento": i,
                "contenido": content[:1000] + "..." if len(content) > 1000 else content,
                "fuente": os.path.basename(doc.metadata.get("source", "No especificada")),
                "pagina": doc.metadata.get("page", "No especificada"),
            }
        )
    return answer, docs_info


def get_retriever_info() -> dict:
    s = get_settings()
    return {
        "tipo": f"{s.search_type.upper()} + MultiQuery"
        + (" + Hybrid" if s.enable_hybrid_search else ""),
        "documentos": s.search_k,
        "diversidad": s.mmr_diversity_lambda,
        "candidatos": s.mmr_fetch_k,
        "umbral": s.similarity_threshold if s.enable_hybrid_search else None,
        "modelo_consultas": s.query_model,
        "modelo_respuestas": s.generation_model,
    }
