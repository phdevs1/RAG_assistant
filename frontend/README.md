# Frontend — Asistente Legal RAG

Interfaz de chat en React para consultar los contratos de arrendamiento a través de la API del backend.

## Tecnologías

| Área | Herramienta | Para qué se usa |
|---|---|---|
| UI | **React 19** + **TypeScript** | Componentes tipados |
| Build / dev server | **Vite** | Dev server con HMR y build de producción |
| Estilos | **Tailwind CSS 4** (`@tailwindcss/vite`) | Utility-first, diseño responsive |
| Estado global | **Zustand** | Mensajes, carga, errores, info del retriever |
| Formularios | **react-hook-form** | Formulario de consulta con validación |
| Markdown | **react-markdown** | Renderiza las respuestas del asistente |

## Arquitectura
```
src/
├── api/
│   ├── client.ts        # fetch tipado: desempaqueta el envelope {success,data,error} y lanza ApiError
│   └── types.ts         # tipos que reflejan los schemas Pydantic del backend
├── store/chatStore.ts   # Zustand: sendMessage, clear (cancela con AbortController), selectLastDocs
├── components/
│   ├── Sidebar.tsx      # info del sistema + limpiar chat
│   ├── ChatPanel.tsx    # historial, scroll automático, estado "Analizando..."
│   ├── ChatForm.tsx     # react-hook-form (3–2000 caracteres, Enter envía, Shift+Enter salto)
│   └── DocumentsPanel.tsx # fragmentos de la última respuesta
├── App.tsx
└── main.tsx
```

Decisiones de diseño:
- Las validaciones del formulario reflejan las del backend (Pydantic), pero el servidor sigue siendo la fuente de verdad.
- Los errores de la API (`error.message`) se muestran como burbuja de error en el chat.
- Front y back son independientes: el cliente llama directo a `VITE_API_URL` (por defecto `http://localhost:8000/api`) y el backend habilita CORS para el origen del front.

## Cómo levantarlo
Requiere el backend corriendo en `http://localhost:8000` (ver `backend/README.md`) y Node 20+.
```bash
npm install
npm run dev        # http://localhost:5173  (llama a http://localhost:8000/api)
npm run build      # build de producción en dist/
npm run preview    # sirve el build localmente
```
Variable opcional: `VITE_API_URL` (base de la API; ver `.env.example`). Si el front corre en otro origen, agrégalo a `CORS_ORIGINS` del backend.

## Docker
Desde la raíz del repo (levanta front y back):
```bash
docker compose up --build    # front http://localhost:5173 · API http://localhost:8000
```
