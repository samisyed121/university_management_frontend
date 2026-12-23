import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authService } from '../services/authService'
import { setUnauthorizedHandler } from '../services/api'
import {
  STORAGE_KEYS,
  clearStoredToken,
  decodeJwtPayload,
  getStoredToken,
  isTokenExpired,
  storeToken,
} from '../utils/helpers'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionExpired, setSessionExpired] = useState(false)

  const logout = useCallback((expired = false) => {
    clearStoredToken()
    setToken(null)
    setUser(null)
    setSessionExpired(expired)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout(true)
    })
    return () => setUnauthorizedHandler(null)
  }, [logout])

  const loadCurrentUser = useCallback(async () => {
    const existingToken = getStoredToken()
    if (!existingToken) {
      setUser(null)
      setLoading(false)
      return
    }

    if (isTokenExpired(existingToken)) {
      logout(true)
      setLoading(false)
      return
    }

    try {
      const profile = await authService.getMe()
      setToken(existingToken)
      setUser(profile)
      setSessionExpired(false)
    } catch (error) {
      if (error.response?.status === 401) {
        logout(true)
      } else {
        // Keep token on transient network/CORS errors so user can retry cleanly
        setUser(null)
      }
    } finally {
      setLoading(false)
    }
  }, [logout])

  useEffect(() => {
    const id = setTimeout(() => {
      loadCurrentUser()
    }, 0)
    return () => clearTimeout(id)
  }, [loadCurrentUser])

  const login = useCallback(async (username, password, remember = true) => {
    const data = await authService.login(username, password)
    if (!data?.access_token) {
      throw new Error('Login response did not contain an access token.')
    }

    storeToken(data.access_token, remember)
    if (remember) {
      localStorage.setItem(STORAGE_KEYS.SAVED_USERNAME, username)
    } else {
      localStorage.removeItem(STORAGE_KEYS.SAVED_USERNAME)
    }

    setToken(data.access_token)
    setSessionExpired(false)

    const profile = await authService.getMe()
    setUser(profile)
    return profile
  }, [])

  const register = useCallback(async (payload) => {
    return authService.register(payload)
  }, [])

  const refreshUser = useCallback(async () => {
    const profile = await authService.getMe()
    setUser(profile)
    return profile
  }, [])

  const tokenPayload = token ? decodeJwtPayload(token) : null
  const tokenExpiresAt = tokenPayload?.exp ? new Date(tokenPayload.exp * 1000) : null
  const isAuthenticated = Boolean(token && user)
  const isAdmin = user?.role === 'admin'

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAuthenticated,
        isAdmin,
        sessionExpired,
        tokenExpiresAt,
        login,
        register,
        logout,
        refreshUser,
        clearSessionExpired: () => setSessionExpired(false),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
