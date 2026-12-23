import { FaShieldAlt } from 'react-icons/fa'
import { useAuth } from '../context/AuthContext'

function AdminGuard({ children, pageName = 'this module' }) {
  const { isAdmin, user } = useAuth()

  if (isAdmin) return children

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-8 sm:p-12 text-center max-w-xl mx-auto mt-8 animate-fade-in">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 mb-5">
        <FaShieldAlt size={28} />
      </div>
      <h3 className="text-xl font-bold text-slate-900">Admin Access Required</h3>
      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
        You are signed in as{' '}
        <span className="font-semibold text-slate-800">{user?.username}</span>{' '}
        with the <span className="font-semibold capitalize">{user?.role}</span>{' '}
        role. The FastAPI backend restricts {pageName} to administrator accounts only.
      </p>
      <p className="mt-4 text-xs text-slate-400">
        Contact an administrator to upgrade your account role if you need access.
      </p>
    </div>
  )
}

export default AdminGuard
