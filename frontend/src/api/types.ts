export interface ApiErrorBody {
  code: string
  message: string
  details?: { field: string; message: string }[] | null
}

export interface ApiResponse<T> {
  success: boolean
  data: T | null
  error: ApiErrorBody | null
}

export interface SourceDoc {
  fragmento: number
  contenido: string
  fuente: string
  pagina: number | string
}

export interface ChatResult {
  answer: string
  docs: SourceDoc[]
}

export interface RetrieverInfo {
  tipo: string
  documentos: number
  diversidad: number
  candidatos: number
  umbral: number | null
  modelo_consultas: string
  modelo_respuestas: string
}
