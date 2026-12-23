import { NavLink, useNavigate } from 'react-router-dom'
import {
  FaTachometerAlt,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaBook,
  FaClipboardList,
  FaCalendarCheck,
  FaChartBar,
  FaUsers,
  FaSignOutAlt,
  FaGraduationCap,
  FaChevronLeft,
  FaChevronRight,
  FaTimes,
} from 'react-icons/fa'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const MENU_ITEMS = [
  { name: 'Dashboard', path: '/', icon: FaTachometerAlt },
  { name: 'Students', path: '/students', icon: FaUserGraduate, adminOnly: true },
  { name: 'Teachers', path: '/teachers', icon: FaChalkboardTeacher, adminOnly: true },
  { name: 'Courses', path: '/courses', icon: FaBook, adminOnly: true },
  { name: 'Enrollment', path: '/enrollments', icon: FaClipboardList, adminOnly: true },
  { name: 'Attendance', path: '/attendance', icon: FaCalendarCheck, adminOnly: true },
  { name: 'Marks & Results', path: '/marks', icon: FaChartBar, adminOnly: true },
  { name: 'Users', path: '/users', icon: FaUsers, adminOnly: true },
]

function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const { logout, isAdmin } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout(false)
    toast.info('You have been signed out.')
    navigate('/login', { replace: true })
  }

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#0f2342] text-white select-none">
      {/* Brand Header */}
      <div
        className={`flex h-[72px] items-center border-b border-white/10 ${
          collapsed && !isMobile ? 'justify-center px-3' : 'justify-between px-5'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-950/50">
            <FaGraduationCap size={20} />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="text-base font-bold tracking-tight text-white truncate">
                UniPortal
              </p>
              <p className="text-[11px] font-medium text-blue-200/70 truncate">
                University Management
              </p>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            aria-label="Close navigation menu"
          >
            <FaTimes size={16} />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-blue-200/70 hover:bg-white/10 hover:text-white transition cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <FaChevronLeft size={12} />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && !isMobile && (
        <div className="flex justify-center pt-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-blue-200/70 hover:bg-white/10 hover:text-white transition cursor-pointer"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <FaChevronRight size={12} />
          </button>
        </div>
      )}

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {(!collapsed || isMobile) && (
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-blue-200/45">
            Administration
          </p>
        )}

        {MENU_ITEMS.map((item) => {
          const Icon = item.icon
          const locked = item.adminOnly && !isAdmin

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => isMobile && onCloseMobile?.()}
              title={collapsed && !isMobile ? item.name : undefined}
              className={({ isActive }) =>
                `group relative flex items-center rounded-xl transition-all duration-150 ${
                  collapsed && !isMobile
                    ? 'justify-center px-0 py-3'
                    : 'gap-3 px-3.5 py-2.5'
                } ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-950/40'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`
              }
            >
              <Icon size={17} className="shrink-0" />
              {(!collapsed || isMobile) && (
                <>
                  <span className="text-sm font-medium truncate flex-1">
                    {item.name}
                  </span>
                  {locked && (
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/10 text-blue-200/70">
                      Admin
                    </span>
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Logout footer */}
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed && !isMobile ? 'Logout' : undefined}
          className={`w-full flex items-center rounded-xl text-slate-300 hover:bg-rose-600 hover:text-white transition-all duration-150 cursor-pointer ${
            collapsed && !isMobile
              ? 'justify-center py-3'
              : 'gap-3 px-3.5 py-2.5'
          }`}
        >
          <FaSignOutAlt size={17} className="shrink-0" />
          {(!collapsed || isMobile) && (
            <span className="text-sm font-medium">Logout</span>
          )}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 z-30 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}

export default Sidebar
