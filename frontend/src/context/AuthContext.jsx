/* oxlint-disable react/only-export-components -- provider and hook form one public context API */
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../api'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    const parsed = JSON.parse(localStorage.getItem('campusbridge_user'))
    return parsed?.id && parsed?.role ? parsed : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('campusbridge_token')))

  useEffect(() => {
    const onUnauthorized = () => {
      localStorage.removeItem('campusbridge_token')
      localStorage.removeItem('campusbridge_user')
      setUser(null)
      setLoading(false)
    }
    window.addEventListener('campusbridge:unauthorized', onUnauthorized)
    return () => window.removeEventListener('campusbridge:unauthorized', onUnauthorized)
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('campusbridge_token')) {
      setLoading(false)
      return
    }
    api.get('/auth/me')
      .then(({ data }) => {
        setUser(data.user)
        localStorage.setItem('campusbridge_user', JSON.stringify(data.user))
      })
      .catch(() => {
        localStorage.removeItem('campusbridge_token')
        localStorage.removeItem('campusbridge_user')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const persistSession = (data) => {
    localStorage.setItem('campusbridge_token', data.token)
    localStorage.setItem('campusbridge_user', JSON.stringify(data.user))
    setUser(data.user)
    setLoading(false)
  }

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    persistSession(data)
    return data.user
  }

  const signup = async (payload) => {
    const { data } = await api.post('/auth/signup', payload)
    if (data.token) persistSession(data)
    return data
  }

  const logout = () => {
    localStorage.removeItem('campusbridge_token')
    localStorage.removeItem('campusbridge_user')
    setUser(null)
  }

  const updateUser = (nextUser) => {
    setUser(nextUser)
    localStorage.setItem('campusbridge_user', JSON.stringify(nextUser))
  }

  const value = useMemo(
    () => ({ user, loading, login, signup, logout, updateUser }),
    [user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
