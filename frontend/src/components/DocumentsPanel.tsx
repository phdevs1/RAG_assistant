import { useChatStore, selectLastDocs } from '../store/chatStore'

export default function DocumentsPanel() {
  const docs = useChatStore(selectLastDocs)

  return (
    <section className="w-full shrink-0 overflow-y-auto border-t border-slate-200 bg-white p-5 md:w-96 md:border-l md:border-t-0">
      <h3 className="mb-3 text-lg font-semibold">📄 Documentos Relevantes</h3>
      {docs.length === 0 && (
        <p className="text-sm text-slate-400">Los fragmentos usados aparecerán aquí.</p>
      )}
      <div className="space-y-2">
        {docs.map((d) => (
          <details key={d.fragmento} className="rounded-lg border border-slate-200 p-3 text-sm">
            <summary className="cursor-pointer font-medium">📄 Fragmento {d.fragmento}</summary>
            <p className="mt-2 text-slate-600">
              <span className="font-semibold">Fuente:</span> {d.fuente}
            </p>
            <p className="text-slate-600">
              <span className="font-semibold">Página:</span> {d.pagina}
            </p>
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded bg-slate-50 p-2 font-sans text-xs text-slate-700">
              {d.contenido}
            </pre>
          </details>
        ))}
      </div>
    </section>
  )
}
