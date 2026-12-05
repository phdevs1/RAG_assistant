import { create } from 'zustand'
import { api, ApiError } from '../api/client'
import type { RetrieverInfo, SourceDoc } from '../api/types'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  docs?: SourceDoc[]
  isError?: boolean
}

interface ChatState {
  messages: Message[]
  loading: boolean
  retrieverInfo: RetrieverInfo | null
  sendMessage: (question: string) => Promise<void>
  loadRetrieverInfo: () => Promise<void>
  clear: () => void
}

let controller: AbortController | null = null
const uid = () => crypto.randomUUID()

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  loading: false,
  retrieverInfo: null,

  sendMessage: async (question) => {
    if (get().loading) return
    controller = new AbortController()
    set((s) => ({
      loading: true,
      messages: [...s.messages, { id: uid(), role: 'user', content: question }],
    }))
    try {
      const { answer, docs } = await api.chat(question, controller.signal)
      set((s) => ({
        messages: [...s.messages, { id: uid(), role: 'assistant', content: answer, docs }],
      }))
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      const message = e instanceof ApiError ? e.message : 'Error inesperado'
      set((s) => ({
        messages: [
          ...s.messages,
          { id: uid(), role: 'assistant', content: message, isError: true },
        ],
      }))
    } finally {
      set({ loading: false })
    }
  },

  loadRetrieverInfo: async () => {
    try {
      set({ retrieverInfo: await api.retrieverInfo() })
    } catch {
      /* el sidebar muestra estado vacío */
    }
  },

  clear: () => {
    controller?.abort()
    set({ messages: [], loading: false })
  },
}))

const NO_DOCS: SourceDoc[] = [] // referencia estable: evita re-renders infinitos en Zustand 5

/** Documentos del último mensaje del asistente (panel derecho). */
export const selectLastDocs = (s: ChatState): SourceDoc[] => {
  const last = s.messages[s.messages.length - 1]
  return last?.role === 'assistant' && last.docs ? last.docs : NO_DOCS
}
