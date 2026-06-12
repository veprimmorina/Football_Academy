import { createContext, useContext, useEffect, useState } from 'react'
import { authApi } from '../api/endpoints'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('kfm_user')
    return raw ? JSON.parse(raw) : null
  })
  const [loading, setLoading] = useState(false)

  const persist = (auth) => {
    localStorage.setItem('kfm_token', auth.token)
    const u = {
      id: auth.userId,
      email: auth.email,
      fullName: auth.fullName,
      roles: auth.roles,
      photoUrl: auth.photoUrl || null,
    }
    localStorage.setItem('kfm_user', JSON.stringify(u))
    setUser(u)
    return u
  }

  const login = async (email, password) => {
    setLoading(true)
    try {
      const auth = await authApi.login({ email, password })
      return persist(auth)
    } finally { setLoading(false) }
  }

  const register = async (data) => {
    setLoading(true)
    try {
      const auth = await authApi.register(data)
      return persist(auth)
    } finally { setLoading(false) }
  }

  const logout = () => {
    localStorage.removeItem('kfm_token')
    localStorage.removeItem('kfm_user')
    setUser(null)
  }

  // Updates photo in localStorage + state after upload.
  const updatePhoto = (photoUrl) => {
    setUser((prev) => {
      if (!prev) return prev
      const updated = { ...prev, photoUrl }
      localStorage.setItem('kfm_user', JSON.stringify(updated))
      return updated
    })
  }

  const hasRole = (...roles) => user?.roles?.some((r) => roles.includes(r))

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'kfm_user') setUser(e.newValue ? JSON.parse(e.newValue) : null)
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, hasRole, updatePhoto }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
