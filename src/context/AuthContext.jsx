import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

const BASE_URL = 'http://localhost:8081'; 

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [token,   setToken]   = useState(null)
  const [loading, setLoading] = useState(true)

  // ── Restore session on page load ──────────────────────────
  useEffect(() => {
    const storedToken = localStorage.getItem('jwt_token')
    const storedUser  = localStorage.getItem('user_data')
    if (storedToken && storedUser) {
      setToken(storedToken)
      setUser(JSON.parse(storedUser))
      // Mark user as online on page load / refresh
      api.post('/users/online').catch(() => {})
    }
    setLoading(false)
  }, [])

  // ── Mark offline when tab closes / navigates away ────────
  useEffect(() => {
    const handleUnload = () => {
      if (localStorage.getItem('jwt_token')) {
        // Fix: Use absolute URL for beacon to ensure success
        const logoutUrl = `${BASE_URL}/api/users/logout`;
        if (navigator.sendBeacon) {
          navigator.sendBeacon(logoutUrl);
        } else {
          api.post('/users/logout').catch(() => {});
        }
      }
    }
    window.addEventListener('beforeunload', handleUnload)
    return () => window.removeEventListener('beforeunload', handleUnload)
  }, [])

  const login = (userData, jwtToken) => {
    setUser(userData)
    setToken(jwtToken)
    localStorage.setItem('jwt_token', jwtToken)
    localStorage.setItem('user_data', JSON.stringify(userData))
    // Mark online immediately after login
    api.post('/users/online').catch(() => {})
  }

  const logout = async () => {
    // Mark offline + record lastSeen before clearing token
    try { await api.post('/users/logout') } catch {}
    setUser(null)
    setToken(null)
    localStorage.removeItem('jwt_token')
    localStorage.removeItem('user_data')
  }

  const updateProfile = (updates) => {
    const updated = { ...user, ...updates }
    setUser(updated)
    localStorage.setItem('user_data', JSON.stringify(updated))
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, updateProfile, isAuthenticated: !!token, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}