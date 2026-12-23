import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  FaBars,
  FaBell,
  FaSearch,
  FaShieldAlt,
  FaClock,
  FaServer,
  FaSignOutAlt,
} from 'react-icons/fa'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { API_BASE_URL } from '../services/api'
import { getInitials } from '../utils/helpers'

const PAGE_META = {
  '/': {
    title: 'Dashboard',
    subtitle: 'Real-time overview of your university records',
  },
  '/students': {
    title: 'Students',
    subtitle: 'Manage student profiles, departments, and semesters',
  },
  '/teachers': {
    title: 'Teachers',
    subtitle: 'Manage faculty directory and designations',
  },
  '/courses': {
    title: 'Courses',
    subtitle: 'Manage course catalog and credit hours',
  },
  '/enrollments': {
    title: 'Enrollment',
    subtitle: 'Assign students to courses and review rosters',
  },
  '/attendance': {
    title: 'Attendance',
    subtitle: 'Mark daily attendance and inspect student reports',
  },
  '/marks': {
    title: 'Marks & Results',
    subtitle: 'Record exam scores, percentages, and grades',
  },
  '/users': {
    title: 'Users',
    subtitle: 'Manage system accounts and review roles',
  },
}

function Navbar({ onOpenMobileMenu }) {
  const { user, isAdmin, tokenExpiresAt, logout } = useAuth()
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const notifRef = useRef(null)
  const profileRef = useRef(null)

  const meta = PAGE_META[location.pathname] || {
    title: 'University Management',
    subtitle: 'Administration portal',
  }

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    const searchablePaths = ['/students', '/teachers', '/courses', '/users']
    const targetPath = searchablePaths.includes(location.pathname)
      ? location.pathname
      : '/students'
    navigate(`${targetPath}?q=${encodeURIComponent(trimmed)}`)
  }

  const handleLogout = () => {
    logout(false)
    toast.info('You have been signed out.')
    navigate('/login', { replace: true })
  }

  const formattedExpiry = tokenExpiresAt
    ? tokenExpiresAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : 'N/A'

  return (
    <header className="sticky top-0 z-20 h-[72px] bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile toggle + Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
          aria-label="Open navigation menu"
        >
          <FaBars size={17} />
        </button>

        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate leading-tight">
            {meta.title}
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 truncate mt-0.5">
            {meta.subtitle}
          </p>
        </div>
      </div>

      {/* Right: Search, notifications, profile */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <form onSubmit={handleSearchSubmit} className="hidden md:block relative">
          <FaSearch
            size={13}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Quick search students..."
            className="w-52 lg:w-64 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3.5 text-sm text-slate-700 placeholder:text-slate-400 outline-none transition focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          />
        </form>

        {/* Notification popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev)
              setProfileOpen(false)
            }}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-blue-600 transition cursor-pointer"
            aria-label="Session and system info"
          >
            <FaBell size={16} />
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 p-4 animate-fade-in">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Session Details
              </p>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <FaShieldAlt className="text-blue-600 mt-0.5 shrink-0" size={14} />
                  <div>
                    <p className="font-medium text-slate-800">
                      {isAdmin ? 'Administrator Privileges' : 'Standard User Role'}
                    </p>
                    <p className="text-xs text-slate-500">
                      Role: <span className="capitalize">{user?.role || 'unknown'}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <FaClock className="text-amber-500 mt-0.5 shrink-0" size={14} />
                  <div>
                    <p className="font-medium text-slate-800">Token Expiration</p>
                    <p className="text-xs text-slate-500">
                      Session valid until {formattedExpiry}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <FaServer className="text-emerald-600 mt-0.5 shrink-0" size={14} />
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800">Backend API</p>
                    <p className="text-xs text-slate-500 truncate">{API_BASE_URL}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Profile dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev)
              setNotifOpen(false)
            }}
            className="flex items-center gap-2.5 rounded-xl p-1.5 pr-2.5 hover:bg-slate-50 transition cursor-pointer"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f2342] text-white text-xs font-bold shadow-xs">
              {getInitials(user?.username)}
            </div>
            <div className="hidden sm:block text-left min-w-0">
              <p className="text-sm font-semibold text-slate-800 leading-tight truncate max-w-[130px]">
                {user?.username || 'User'}
              </p>
              <p className="text-[11px] font-medium text-slate-500 capitalize">
                {user?.role || 'Member'}
              </p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 py-2 animate-fade-in">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {user?.username}
                </p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 transition cursor-pointer"
              >
                <FaSignOutAlt size={14} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default Navbar
