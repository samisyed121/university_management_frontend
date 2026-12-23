export function StatusBadge({ active, activeLabel = 'Active', inactiveLabel = 'Inactive' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        active
          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-400'}`}
      />
      {active ? activeLabel : inactiveLabel}
    </span>
  )
}

export function RoleBadge({ role }) {
  const normalized = String(role || 'student').toLowerCase()
  const styles =
    normalized === 'admin'
      ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20'
      : normalized === 'teacher'
      ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20'
      : 'bg-slate-100 text-slate-700 ring-1 ring-slate-500/20'

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${styles}`}
    >
      {normalized}
    </span>
  )
}
