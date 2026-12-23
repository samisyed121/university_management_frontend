import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  FaEnvelope,
  FaEye,
  FaEyeSlash,
  FaGraduationCap,
  FaLock,
  FaUser,
} from 'react-icons/fa'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import FormInput from '../../components/FormInput'
import ErrorMessage from '../../components/ErrorMessage'
import { EMAIL_REGEX, getApiErrorMessage } from '../../utils/helpers'

function Register() {
  const { register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const validate = () => {
    const errors = {}
    if (!form.username.trim()) {
      errors.username = 'Username is required.'
    } else if (form.username.trim().length < 3 || form.username.trim().length > 50) {
      errors.username = 'Username must be between 3 and 50 characters.'
    }

    if (!form.email.trim()) {
      errors.email = 'Email address is required.'
    } else if (!EMAIL_REGEX.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.'
    }

    if (!form.password) {
      errors.password = 'Password is required.'
    } else if (form.password.length < 8 || form.password.length > 100) {
      errors.password = 'Password must be between 8 and 100 characters.'
    }

    if (form.confirmPassword !== form.password) {
      errors.confirmPassword = 'Passwords do not match.'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      await register({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      toast.success('Account created successfully! Please sign in.')
      navigate('/login', { replace: true })
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'Could not create account.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md animate-fade-in">
        <div className="flex items-center justify-center gap-3 mb-7">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0f2342] text-white shadow-md">
            <FaGraduationCap size={22} />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">UniPortal</p>
            <p className="text-xs text-slate-500">University Management System</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/5 p-7 sm:p-9">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Create an account
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              New accounts are assigned the default <span className="font-semibold">student</span> role.
            </p>
          </div>

          {submitError && (
            <ErrorMessage
              title="Registration failed"
              message={submitError}
              className="mb-5"
            />
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormInput
              label="Username"
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="e.g. john_doe"
              icon={FaUser}
              error={fieldErrors.username}
              helperText="3 to 50 characters"
              required
            />

            <FormInput
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="john@university.edu"
              icon={FaEnvelope}
              error={fieldErrors.email}
              required
            />

            <FormInput
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              icon={FaLock}
              error={fieldErrors.password}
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

            <FormInput
              label="Confirm Password"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter password"
              icon={FaLock}
              error={fieldErrors.confirmPassword}
              required
            />

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition cursor-pointer disabled:opacity-60"
            >
              {submitting && (
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              )}
              {submitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-500">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-blue-600 hover:text-blue-700 transition"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Register
