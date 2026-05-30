'use client'
import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { api, type AuthResponse } from '@/services/api'

interface AuthContextType {
  user: AuthResponse | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('adminAccessToken')
    const userData = localStorage.getItem('adminUser')
    if (token && userData) {
      try {
        const parsed: AuthResponse = JSON.parse(userData)
        if (parsed.rule !== 'ADMIN') {
          localStorage.removeItem('adminAccessToken')
          localStorage.removeItem('adminUser')
        } else {
          setUser(parsed)
        }
      } catch {
        localStorage.removeItem('adminAccessToken')
        localStorage.removeItem('adminUser')
      }
    }
    setLoading(false)
  }, [])

  const login = async (email: string, password: string) => {
    const response = await api.login(email, password)
    if (response.rule !== 'ADMIN') {
      throw new Error('Acesso negado. Apenas administradores podem entrar neste painel.')
    }
    localStorage.setItem('adminAccessToken', response.accessToken)
    localStorage.setItem('adminRefreshToken', response.refreshToken)
    localStorage.setItem('adminUser', JSON.stringify(response))
    setUser(response)
  }

  const logout = () => {
    const refreshToken = localStorage.getItem('adminRefreshToken')
    if (refreshToken) api.logout(refreshToken)
    localStorage.removeItem('adminAccessToken')
    localStorage.removeItem('adminRefreshToken')
    localStorage.removeItem('adminUser')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
