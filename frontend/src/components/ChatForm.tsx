import { useForm } from 'react-hook-form'
import { useChatStore } from '../store/chatStore'

interface FormValues {
  question: string
}

export default function ChatForm() {
  const sendMessage = useChatStore((s) => s.sendMessage)
  const loading = useChatStore((s) => s.loading)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm<FormValues>({ mode: 'onChange', defaultValues: { question: '' } })

  const onSubmit = handleSubmit(({ question }) => {
    reset()
    void sendMessage(question.trim())
  })

  return (
    <form onSubmit={onSubmit} className="border-t border-slate-200 bg-white p-4">
      <div className="flex gap-2">
        <textarea
          rows={1}
          placeholder="Escribe tu consulta sobre contratos de arrendamiento..."
          disabled={loading}
          className="min-h-11 flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 disabled:bg-slate-100"
          {...register('question', {
            required: true,
            minLength: { value: 3, message: 'Mínimo 3 caracteres' },
            maxLength: { value: 2000, message: 'Máximo 2000 caracteres' },
            validate: (v) => v.trim().length >= 3 || 'Mínimo 3 caracteres',
          })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void onSubmit()
            }
          }}
        />
        <button
          type="submit"
          disabled={loading || !isValid}
          className="rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Enviar
        </button>
      </div>
      {errors.question?.message && (
        <p className="mt-1 text-xs text-red-600">{errors.question.message}</p>
      )}
    </form>
  )
}
