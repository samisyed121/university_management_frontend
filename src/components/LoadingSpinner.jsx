function LoadingSpinner({ label = 'Loading...', fullScreen = false, size = 'md' }) {
  const sizeClasses = {
    sm: 'h-5 w-5 border-2',
    md: 'h-8 w-8 border-[3px]',
    lg: 'h-11 w-11 border-4',
  }[size] || 'h-8 w-8 border-[3px]'

  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-10">
      <div
        className={`${sizeClasses} rounded-full border-slate-200 border-t-blue-600 animate-spin`}
        role="status"
        aria-label={label}
      />
      {label && <p className="text-sm font-medium text-slate-500">{label}</p>}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="min-h-screen w-full bg-slate-100 flex items-center justify-center p-6">
        {content}
      </div>
    )
  }

  return content
}

export default LoadingSpinner
