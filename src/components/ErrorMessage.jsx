import { FaExclamationTriangle, FaRedo } from 'react-icons/fa'

function ErrorMessage({ message, title = 'Something went wrong', onRetry, className = '' }) {
  if (!message) return null

  return (
    <div
      role="alert"
      className={`rounded-xl border border-rose-200 bg-rose-50/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-3.5 ${className}`}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
        <FaExclamationTriangle size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-semibold text-rose-900">{title}</h4>
        <p className="mt-0.5 text-sm text-rose-700 leading-relaxed break-words">
          {message}
        </p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 shadow-xs hover:bg-rose-50 transition cursor-pointer shrink-0"
        >
          <FaRedo size={11} />
          Retry
        </button>
      )}
    </div>
  )
}

export default ErrorMessage
