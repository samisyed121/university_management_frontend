import { createContext, useCallback, useContext, useState } from 'react'
import {
  FaCheckCircle,
  FaExclamationCircle,
  FaInfoCircle,
  FaTimes,
} from 'react-icons/fa'

const ToastContext = createContext(null)

let nextToastId = 1

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const addToast = useCallback(
    (message, type = 'info', duration = 4000) => {
      const id = nextToastId++
      setToasts((prev) => [...prev.slice(-4), { id, message, type }])
      if (duration > 0) {
        setTimeout(() => {
          removeToast(id)
        }, duration)
      }
      return id
    },
    [removeToast]
  )

  const value = {
    addToast,
    removeToast,
    success: (message, duration) => addToast(message, 'success', duration),
    error: (message, duration) => addToast(message, 'error', duration ?? 5500),
    info: (message, duration) => addToast(message, 'info', duration),
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((toast) => {
          const styles = {
            success: {
              wrapper: 'bg-white border-emerald-200 text-slate-800',
              icon: <FaCheckCircle className="text-emerald-600 shrink-0" size={18} />,
            },
            error: {
              wrapper: 'bg-white border-rose-200 text-slate-800',
              icon: <FaExclamationCircle className="text-rose-600 shrink-0" size={18} />,
            },
            info: {
              wrapper: 'bg-white border-blue-200 text-slate-800',
              icon: <FaInfoCircle className="text-blue-600 shrink-0" size={18} />,
            },
          }[toast.type] || {
            wrapper: 'bg-white border-slate-200 text-slate-800',
            icon: <FaInfoCircle className="text-blue-600 shrink-0" size={18} />,
          }

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3.5 shadow-lg shadow-slate-900/10 animate-slide-in ${styles.wrapper}`}
            >
              <div className="mt-0.5">{styles.icon}</div>
              <p className="text-sm font-medium leading-snug flex-1 break-words">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-slate-400 hover:text-slate-600 transition cursor-pointer mt-0.5"
                aria-label="Dismiss notification"
              >
                <FaTimes size={13} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return ctx
}
