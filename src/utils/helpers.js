export const STORAGE_KEYS = {
  TOKEN: 'ums_access_token',
  REMEMBER_ME: 'ums_remember_me',
  SAVED_USERNAME: 'ums_saved_username',
}

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback

  if (error.code === 'ERR_NETWORK' || (!error.response && error.request)) {
    return 'Unable to reach the backend server at http://127.0.0.1:8000. Ensure FastAPI is running and CORS is enabled for this origin.'
  }

  const detail = error.response?.data?.detail

  if (typeof detail === 'string' && detail.trim()) {
    return detail
  }

  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        const field = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : ''
        return field ? `${formatFieldName(field)}: ${item.msg}` : item.msg
      })
      .join(' | ')
  }

  if (error.response?.status === 401) {
    return 'Your session has expired or credentials are invalid. Please sign in again.'
  }

  if (error.response?.status === 403) {
    return 'Admin access is required to perform this action.'
  }

  if (error.response?.status === 404) {
    return 'The requested record was not found.'
  }

  if (typeof error.message === 'string' && error.message.trim()) {
    return error.message
  }

  return fallback
}

export function formatFieldName(field) {
  return String(field)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function getStoredToken() {
  return (
    localStorage.getItem(STORAGE_KEYS.TOKEN) ||
    sessionStorage.getItem(STORAGE_KEYS.TOKEN) ||
    null
  )
}

export function storeToken(token, remember = true) {
  clearStoredToken()
  if (remember) {
    localStorage.setItem(STORAGE_KEYS.TOKEN, token)
    localStorage.setItem(STORAGE_KEYS.REMEMBER_ME, 'true')
  } else {
    sessionStorage.setItem(STORAGE_KEYS.TOKEN, token)
    localStorage.removeItem(STORAGE_KEYS.REMEMBER_ME)
  }
}

export function clearStoredToken() {
  localStorage.removeItem(STORAGE_KEYS.TOKEN)
  sessionStorage.removeItem(STORAGE_KEYS.TOKEN)
}

export function decodeJwtPayload(token) {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

export function isTokenExpired(token) {
  if (!token) return true
  const payload = decodeJwtPayload(token)
  if (!payload || !payload.exp) return false
  return Date.now() >= payload.exp * 1000
}

export function getTodayISO() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '0'
  return Number(value).toLocaleString('en-US')
}

export function getInitials(name) {
  if (!name) return 'U'
  const parts = String(name).trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function getGradeBadgeClass(grade) {
  switch (grade) {
    case 'A+':
    case 'A':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
    case 'B':
      return 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20'
    case 'C':
      return 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20'
    case 'D':
      return 'bg-orange-50 text-orange-700 ring-1 ring-orange-600/20'
    case 'F':
    default:
      return 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20'
  }
}

export function getStatusBadgeClass(status) {
  switch (status) {
    case 'Present':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
    case 'Late':
      return 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20'
    case 'Absent':
      return 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20'
    default:
      return 'bg-slate-100 text-slate-700 ring-1 ring-slate-600/10'
  }
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const COMMON_DEPARTMENTS = [
  'Computer Science',
  'Software Engineering',
  'Information Technology',
  'Electrical Engineering',
  'Mathematics',
  'Physics',
  'Business Administration',
  'Economics',
  'English Literature',
  'Data Science',
]

export const EXAM_TYPES = [
  'Quiz 1',
  'Quiz 2',
  'Assignment 1',
  'Assignment 2',
  'Midterm',
  'Final',
  'Lab Exam',
  'Project',
]
