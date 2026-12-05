import type { ApiResponse, ChatResult, RetrieverInfo } from './types'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'

export class ApiError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...init,
    })
  } catch {
    throw new ApiError('network_error', 'No se pudo conectar con el servidor')
  }

  let body: ApiResponse<T> | null = null
  try {
    body = await res.json()
  } catch {
    /* respuesta no JSON */
  }

  if (!res.ok || !body?.success || body.data === null) {
    throw new ApiError(
      body?.error?.code ?? 'unknown_error',
      body?.error?.message ?? `Error inesperado (${res.status})`,
    )
  }
  return body.data
}

export const api = {
  chat: (question: string, signal?: AbortSignal) =>
    request<ChatResult>('/chat', {
      method: 'POST',
      body: JSON.stringify({ question }),
      signal,
    }),
  retrieverInfo: () => request<RetrieverInfo>('/retriever-info'),
}
