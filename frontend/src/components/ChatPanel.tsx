import { useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import { useChatStore, type Message } from '../store/chatStore'
import ChatForm from './ChatForm'

function Bubble({ m }: { m: Message }) {
  const isUser = m.role === 'user'
  const style = isUser
    ? 'ml-auto bg-blue-600 text-white'
    : m.isError
      ? 'bg-red-50 text-red-800 border border-red-200'
      : 'bg-white text-slate-800 border border-slate-200'
  return (
    <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${style}`}>
      {isUser || m.isError ? (
        <p className="whitespace-pre-wrap">{m.content}</p>
      ) : (
        <div className="space-y-2 [&_li]:ml-4 [&_li]:list-disc [&_strong]:font-semibold">
          <ReactMarkdown>{m.content}</ReactMarkdown>
        </div>
      )}
    </div>
  )
}

export default function ChatPanel() {
  const messages = useChatStore((s) => s.messages)
  const loading = useChatStore((s) => s.loading)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <h3 className="px-6 pt-5 text-lg font-semibold">💬 Chat</h3>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-6 py-4">
        {messages.length === 0 && (
          <p className="m-auto text-sm text-slate-400">
            Pregunta sobre nombres, direcciones, importes o fechas de los contratos.
          </p>
        )}
        {messages.map((m) => (
          <Bubble key={m.id} m={m} />
        ))}
        {loading && <p className="animate-pulse text-sm text-slate-500">🔍 Analizando...</p>}
        <div ref={endRef} />
      </div>
      <ChatForm />
    </section>
  )
}
