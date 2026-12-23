import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  FaEye,
  FaEyeSlash,
  FaGraduationCap,
  FaLock,
  FaShieldAlt,
  FaUser,
  FaChartLine,
  FaUsers,
  FaCheckCircle,
} from 'react-icons/fa'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import FormInput from '../../components/FormInput'
import ErrorMessage from '../../components/ErrorMessage'
import { STORAGE_KEYS, getApiErrorMessage } from '../../utils/helpers'

function Login() {
  const { login, isAuthenticated, loading: authLoading, sessionExpired, clearSessionExpired } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const savedUsername = localStorage.getItem(STORAGE_KEYS.SAVED_USERNAME) || ''

  const [username, setUsername] = useState(savedUsername)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(
    localStorage.getItem(STORAGE_KEYS.REMEMBER_ME) !== 'false'
  )
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!authLoading && isAuthenticated) {
    const redirectTo = location.state?.from?.pathname || '/'
    return <Navigate to={redirectTo} replace />
  }

  const validate = () => {
    const errors = {}
    if (!username.trim()) {
      errors.username = 'Username is required.'
    } else if (username.trim().length < 3) {
      errors.username = 'Username must be at least 3 characters.'
    }

    if (!password) {
      errors.password = 'Password is required.'
    } else if (password.length < 4) {
      errors.password = 'Please enter a valid password.'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    clearSessionExpired()

    if (!validate()) return

    setSubmitting(true)
    try {
      const profile = await login(username.trim(), password, rememberMe)
      toast.success(`Welcome back, ${profile.username}!`)
      const redirectTo = location.state?.from?.pathname || '/'
      navigate(redirectTo, { replace: true })
    } catch (error) {
      setSubmitError(
        getApiErrorMessage(error, 'Invalid username or password. Please try again.')
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Left brand panel */}
      <div className="hidden lg:flex lg:w-[46%] xl:w-[44%] relative overflow-hidden bg-[#0f2342] text-white p-12 flex-col justify-between">
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-sky-400/15 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-950/50">
              <FaGraduationCap size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">UniPortal</h1>
              <p className="text-xs text-blue-200/75">
                University Management System
              </p>
            </div>
          </div>

          <div className="mt-16 max-w-md">
            <h2 className="text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight">
              Academic administration, streamlined in one workspace.
            </h2>
            <p className="mt-4 text-sm text-blue-100/75 leading-relaxed">
              Manage students, faculty, courses, enrollments, daily attendance,
              and examination results through a secure JWT-authenticated portal
              connected directly to your FastAPI backend.
            </p>
          </div>

          <div className="mt-10 space-y-4 max-w-sm">
            {[
              {
                icon: FaUsers,
                title: 'Student & Faculty Records',
                desc: 'Full lifecycle CRUD with validation and instant search.',
              },
              {
                icon: FaChartLine,
                title: 'Live Attendance & Marks',
                desc: 'Automated percentages, grade calculation, and reports.',
              },
              {
                icon: FaShieldAlt,
                title: 'Role-Based Security',
                desc: 'OAuth2 password flow with JWT bearer authorization.',
              },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/20 text-blue-300">
                    <Icon size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-blue-200/70 mt-0.5">{item.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-blue-200/60">
          <FaCheckCircle className="text-emerald-400" size={13} />
          <span>Connected to FastAPI • SQLAlchemy • JWT Auth</span>
        </div>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md animate-fade-in">
          {/* Mobile brand mark */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0f2342] text-white shadow-md">
              <FaGraduationCap size={22} />
            </div>
            <div>
              <p className="text-xl font-bold text-slate-900">UniPortal</p>
              <p className="text-xs text-slate-500">University Management System</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/5 p-7 sm:p-9">
            <div className="mb-7">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Sign in to your account
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter your username and password to access the portal.
              </p>
            </div>

            {sessionExpired && !submitError && (
              <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
                Your session has expired. Please sign in again to continue.
              </div>
            )}

            {submitError && (
              <ErrorMessage
                title="Sign in failed"
                message={submitError}
                className="mb-5"
              />
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <FormInput
                label="Username"
                name="username"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value)
                  if (fieldErrors.username) {
                    setFieldErrors((prev) => ({ ...prev, username: '' }))
                  }
                }}
                placeholder="Enter your username"
                icon={FaUser}
                error={fieldErrors.username}
                autoComplete="username"
                required
              />

              <FormInput
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: '' }))
                  }
                }}
                placeholder="Enter your password"
                icon={FaLock}
                error={fieldErrors.password}
                autoComplete="current-password"
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
                  </button>
                }
              />

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  Remember me
                </label>
                <span className="text-xs text-slate-400">
                  OAuth2 JWT • 30 min session
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting && (
                  <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                )}
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center">
              <p className="text-sm text-slate-500">
                Don&apos;t have an account?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-blue-600 hover:text-blue-700 transition"
                >
                  Create account
                </Link>
              </p>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-slate-400">
            Admin privileges are required for management modules.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
