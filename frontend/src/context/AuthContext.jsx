import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { clearToken, getToken, setToken, setUnauthorizedHandler } from '../api/client'
import { authApi } from '../api/services'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken())
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setTokenState(null)
      setUser(null)
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  useEffect(() => {
    let active = true
    const currentToken = getToken()
    if (!currentToken) {
      setLoading(false)
      return undefined
    }

    authApi
      .profile()
      .then((res) => {
        if (!active) return
        setUser(res?.data ?? null)
      })
      .catch(() => {
        if (!active) return
        clearToken()
        setTokenState(null)
        setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await authApi.login(email, password)
    const nextToken = res?.data?.token
    const nextUser = res?.data?.user
    if (!nextToken || !nextUser) {
      throw new Error('Respons login tidak valid.')
    }
    setToken(nextToken)
    setTokenState(nextToken)
    setUser(nextUser)
    return nextUser
  }, [])

  const register = useCallback(async (payload) => authApi.register(payload), [])

  const logout = useCallback(async () => {
    try {
      if (getToken()) {
        await authApi.logout()
      }
    } catch {
      // JWT bersifat stateless; sesi lokal tetap dibersihkan meski request gagal.
    } finally {
      clearToken()
      setTokenState(null)
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      isManager: user?.role === 'manager',
      login,
      register,
      logout,
    }),
    [user, token, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider')
  }
  return ctx
}
