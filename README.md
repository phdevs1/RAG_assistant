# Asistente Legal RAG — Contratos de Arrendamiento

Chat que responde preguntas en lenguaje natural sobre contratos de arrendamiento y muestra los fragmentos y páginas de los que sale cada respuesta. Usa **RAG** (Retrieval-Augmented Generation): recupera los fragmentos más relevantes de una base vectorial y el LLM responde *únicamente* con ellos.

**Ejemplos de preguntas:**
- ¿Dónde se encuentra el local de María Jiménez Campos?
- ¿Cuál es la renta mensual del contrato de la plaza de garaje?
- ¿Qué fianza se entregó en cada contrato de vivienda?

## Arquitectura

| Parte | Stack | Detalle |
|---|---|---|
| **backend/** | FastAPI · LangChain · ChromaDB · OpenAI | Recuperación MMR + MultiQuery combinada (Ensemble) con similitud de coseno. Respuestas estandarizadas con Pydantic (`{success, data, error}`). Ver [backend/README.md](backend/README.md). |
| **frontend/** | React · Vite · TypeScript · Tailwind · Zustand · react-hook-form | Chat, panel de fragmentos recuperados e información del retriever. Ver [frontend/README.md](frontend/README.md). |

- **Modelos:** `gpt-5-nano` (reformulación de consultas y respuesta) y `text-embedding-3-large` (embeddings), configurables por variables de entorno.
- **Documentos indexados** (`backend/data/contratos/`): 5 contratos en PDF (2 de local de negocio, 2 de vivienda y 1 de plaza de garaje).

## Requisitos
- Una `OPENAI_API_KEY`.
- **Opción Docker:** Docker con Docker Compose.
- **Opción local:** Python 3.12 y Node 20+.

## Configuración
```bash
cp backend/.env.example backend/.env   # añade tu OPENAI_API_KEY
```

## Cómo levantar el proyecto

### Opción 1: Docker (recomendada)
```bash
docker compose up --build -d           # construir y levantar en segundo plano
docker compose ps                      # estado (backend debe estar healthy)
docker compose logs -f backend         # logs
docker compose down                    # detener
```
| Servicio | URL |
|---|---|
| Frontend (React) | http://localhost:5173 |
| Backend (FastAPI) | http://localhost:8000 |
| Swagger UI | http://localhost:8000/api/docs |

Front y back son servicios independientes: el navegador llama directamente a la API (`VITE_API_URL`) y el backend habilita CORS para `http://localhost:5173`.

### Opción 2: Sin Docker (dos terminales)
```bash
# Terminal 1 — backend
cd backend && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
fastapi dev app/main.py                # http://localhost:8000  ·  Swagger: /api/docs

# Terminal 2 — frontend
cd frontend && npm install && npm run dev   # http://localhost:5173
```

## Reindexar contratos (opcional)
`backend/data/chroma_db` ya viene indexada. Para regenerarla desde `backend/data/contratos` (consume embeddings de OpenAI):
```bash
cd backend && .venv/bin/python -m scripts.ingest
```

## API
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado del servicio |
| GET | `/api/retriever-info` | Configuración del retriever |
| POST | `/api/chat` | `{ "question": "..." }` → respuesta + fragmentos |

Documentación interactiva: Swagger UI en `/api/docs` y ReDoc en `/api/redoc`.
