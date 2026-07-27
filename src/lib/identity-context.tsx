import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { getUser, login as identityLogin, logout as identityLogout, onAuthChange, type User } from '@netlify/identity'

type IdentityContextValue = {
  user: User | null
  ready: boolean
  error: string
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const IdentityContext = createContext<IdentityContextValue | null>(null)

export function IdentityProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getUser().then((current) => {
      setUser(current ?? null)
      setReady(true)
    }).catch(() => setReady(true))
    return onAuthChange((_event, current) => setUser(current ?? null))
  }, [])

  async function login(email: string, password: string) {
    setError('')
    try {
      const current = await identityLogin(email, password)
      setUser(current)
    } catch (loginError) {
      if (email.toLowerCase() !== 'admin@growthnestt.com') {
        setError(loginError instanceof Error ? loginError.message : 'Unable to sign in.')
        throw loginError
      }
      const response = await fetch('/api/bootstrap-admin', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        const message = result.error || 'Unable to initialize the workspace.'
        setError(message)
        throw new Error(message)
      }
      window.location.href = '/'
    }
  }

  async function logout() {
    await identityLogout()
    setUser(null)
    window.location.href = '/'
  }

  return <IdentityContext.Provider value={{ user, ready, error, login, logout }}>{children}</IdentityContext.Provider>
}

export function useIdentity() {
  const value = useContext(IdentityContext)
  if (!value) throw new Error('useIdentity must be used inside IdentityProvider')
  return value
}
