# Backend — Asistente Legal RAG API

API REST que responde preguntas sobre contratos de arrendamiento usando **RAG** (Retrieval-Augmented Generation): busca los fragmentos más relevantes en una base vectorial y le pide a un LLM que responda *únicamente* con ellos.

## Tecnologías

| Área | Herramienta | Para qué se usa |
|---|---|---|
| Framework web | **FastAPI** + Uvicorn | API REST, docs automáticas en `/api/docs` |
| Validación | **Pydantic v2** | Validación de entrada y envelope de respuesta estándar |
| Configuración | **pydantic-settings** | Variables de entorno tipadas desde `.env` |
| Orquestación LLM | **LangChain** (`langchain`, `langchain-classic`, `langchain-core`) | Retrievers, prompts y cadena de generación |
| LLM / Embeddings | **OpenAI** (`langchain-openai`) | `text-embedding-3-large`, `gpt-5-nano` |
| Base vectorial | **ChromaDB** (`langchain-chroma`) | Almacén persistente de embeddings |
| Carga de PDFs | **pypdf** + `PyPDFDirectoryLoader` | Lectura de los contratos |
| Chunking | `RecursiveCharacterTextSplitter` | Chunks de 5000 caracteres, solape 1000 |
| Contenedor | **Docker** (python:3.12-slim) | Despliegue reproducible |

## Flujo de una consulta

```mermaid
sequenceDiagram
    autonumber
    participant UI as Frontend (React)
    participant API as FastAPI /api/chat
    participant MQ as MultiQueryRetriever
    participant LLMq as LLM consultas (gpt-5-nano)
    participant DB as ChromaDB
    participant LLMg as LLM respuesta (gpt-5-nano)

    UI->>API: POST {question}
    API->>API: Pydantic valida (3–2000 chars)
    API->>MQ: invoke(question)
    MQ->>LLMq: genera 3 variaciones de la consulta
    LLMq-->>MQ: consultas alternativas
    MQ->>DB: búsqueda MMR por cada consulta
    DB-->>MQ: fragmentos (diversos)
    Note over API,DB: Ensemble: MMR+MultiQuery (0.7) + Similarity (0.3)
    API->>API: format_docs → contexto
    API->>LLMg: prompt (contexto + pregunta)
    LLMg-->>API: respuesta
    API-->>UI: {success, data:{answer, docs}, error:null}
```

**Ingesta (una sola vez):** `PDFs → PyPDFDirectoryLoader → TextSplitter → embeddings → Chroma`.

### Estrategia de recuperación
- **MMR (Maximal Marginal Relevance):** equilibra relevancia y diversidad (`MMR_DIVERSITY_LAMBDA`, `MMR_FETCH_K`).
- **MultiQuery:** el LLM reformula la pregunta (nombres, sinónimos legales) para mejorar el recall.
- **Ensemble:** `EnsembleRetriever` combina MMR+MultiQuery (peso 0.7) con similitud de coseno (0.3). Ambos son búsquedas densas (embeddings) sobre el mismo Chroma; no incluye búsqueda léxica tipo BM25. Se desactiva con `ENABLE_HYBRID_SEARCH=false`.

## Estructura
```
backend/
├── app/
│   ├── main.py            # app FastAPI, CORS, lifespan (precalienta el RAG)
│   ├── api/routes.py      # endpoints
│   ├── core/config.py     # Settings (pydantic-settings)
│   ├── core/errors.py     # AppError + manejadores globales de excepciones
│   ├── schemas.py         # ApiResponse[T], ChatRequest, ChatResult, ...
│   └── services/
│       ├── rag.py         # retrievers, cadena y query_rag
│       └── prompts.py     # prompts (RAG, MultiQuery, ...)
├── scripts/ingest.py      # indexa los PDFs en Chroma
├── data/contratos/        # PDFs fuente
├── data/chroma_db/        # base vectorial persistente
├── Dockerfile
└── .env.example
```

## Contrato de la API
Todas las respuestas usan el mismo envelope:
```json
{ "success": true,  "data": { ... }, "error": null }
{ "success": false, "data": null, "error": { "code": "validation_error", "message": "...", "details": [{"field": "question", "message": "..."}] } }
```
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado del servicio |
| GET | `/api/retriever-info` | Tipo de retriever y modelos |
| POST | `/api/chat` | `{ "question": "..." }` → `{ answer, docs[] }` |

Códigos de error: `validation_error` (422), `http_error`, `rag_error` (502), `internal_error` (500).

## Cómo levantarlo
**Local (desarrollo, con recarga automática):**
```bash
cd backend
cp .env.example .env                       # añade tu OPENAI_API_KEY
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
fastapi dev app/main.py                    # http://localhost:8000
# alternativa: uvicorn app.main:app --reload --port 8000
```
**Reindexar contratos (opcional, consume embeddings):**
```bash
python -m scripts.ingest
```
**Con Docker (solo backend):**
```bash
docker build -t legal-backend .
docker run --rm -p 8000:8000 --env-file .env -v "$PWD/data:/srv/data" legal-backend
```
**Probar rápido:**
```bash
curl http://localhost:8000/api/health
curl -X POST http://localhost:8000/api/chat -H 'Content-Type: application/json' \
  -d '{"question":"¿Dónde se encuentra el local de María Jiménez Campos?"}'
```

## Documentación interactiva (Swagger)
| URL | Descripción |
|---|---|
| http://localhost:8000/api/docs | Swagger UI (probar endpoints desde el navegador) |
| http://localhost:8000/api/redoc | ReDoc |
| http://localhost:8000/api/openapi.json | Esquema OpenAPI |

Con Docker Compose es la misma URL (el puerto 8000 está publicado).

## Variables de entorno
| Variable | Defecto | Descripción |
|---|---|---|
| `OPENAI_API_KEY` | — | Credencial de OpenAI |
| `EMBEDDING_MODEL` | `text-embedding-3-large` | Debe coincidir con el usado al indexar |
| `QUERY_MODEL` | `gpt-5-nano` | Genera variaciones de la consulta |
| `GENERATION_MODEL` | `gpt-5-nano` | Genera la respuesta final |
| `SEARCH_TYPE` | `mmr` | `mmr` o `similarity` |
| `SEARCH_K` | `2` | Fragmentos devueltos |
| `MMR_DIVERSITY_LAMBDA` | `0.7` | 0 = máxima diversidad, 1 = máxima relevancia |
| `MMR_FETCH_K` | `20` | Candidatos previos al re-ranking MMR |
| `ENABLE_HYBRID_SEARCH` | `true` | Activa el ensemble |
| `CORS_ORIGINS` | `["http://localhost:5173"]` | Orígenes permitidos (JSON) |

> Si cambias `EMBEDDING_MODEL`, hay que reindexar con `scripts.ingest`.
