import { useEffect } from 'react'
import { useChatStore } from '../store/chatStore'

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <div className="whitespace-pre-line rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">{value}</div>
    </div>
  )
}

export default function Sidebar() {
  const info = useChatStore((s) => s.retrieverInfo)
  const load = useChatStore((s) => s.loadRetrieverInfo)
  const clear = useChatStore((s) => s.clear)
  const hasMessages = useChatStore((s) => s.messages.length > 0)

  useEffect(() => {
    load()
  }, [load])

  return (
    <aside className="flex w-full shrink-0 flex-col gap-5 border-b border-slate-200 bg-white p-5 md:w-64 md:border-b-0 md:border-r">
      <h2 className="text-sm font-semibold text-slate-700">📋 Información del Sistema</h2>

      {info ? (
        <>
          <InfoCard label="🔍 Retriever" value={info.tipo} />
          <InfoCard
            label="🤖 Modelos"
            value={`Consultas: ${info.modelo_consultas}\nRespuestas: ${info.modelo_respuestas}`}
          />
        </>
      ) : (
        <p className="text-sm text-slate-400">Cargando…</p>
      )}

      <button
        type="button"
        onClick={clear}
        disabled={!hasMessages}
        className="mt-auto rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        🗑️ Limpiar chat
      </button>
    </aside>
  )
}
