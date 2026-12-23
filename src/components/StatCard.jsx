function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconBg = 'bg-blue-50 text-blue-600',
  accentBar = 'bg-blue-600',
  loading = false,
}) {
  return (
    <div className="group relative overflow-hidden bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-slate-300/80 transition-all duration-200">
      <div className={`absolute inset-x-0 top-0 h-1 ${accentBar} opacity-85`} />
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          {loading ? (
            <div className="mt-3 h-9 w-24 rounded-lg bg-slate-100 animate-pulse" />
          ) : (
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              {value}
            </p>
          )}
          {subtitle && (
            <p className="mt-1.5 text-xs font-medium text-slate-500">{subtitle}</p>
          )}
        </div>

        {Icon && (
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconBg} transition-transform duration-200 group-hover:scale-105`}
          >
            <Icon size={22} />
          </div>
        )}
      </div>
    </div>
  )
}

export default StatCard
