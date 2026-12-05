import ChatPanel from './components/ChatPanel'
import DocumentsPanel from './components/DocumentsPanel'
import Sidebar from './components/Sidebar'

export default function App() {
  return (
    <div className="flex h-screen flex-col">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <h1 className="text-xl font-bold">⚖️ Asistente Legal RAG — Contratos de Arrendamiento</h1>
      </header>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
        <Sidebar />
        <ChatPanel />
        <DocumentsPanel />
      </main>
      <footer className="border-t border-slate-200 bg-white py-2 text-center text-xs text-slate-500">
        🏛️ Asistente Legal RAG · MMR + MultiQuery
      </footer>
    </div>
  )
}
