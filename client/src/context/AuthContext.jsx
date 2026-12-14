import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)
const USERS_KEY = 'gulbahar-demo-users-v1'
const SESSION_KEY = 'gulbahar-demo-session-v1'
// Demo-only seed so Admin is reachable without a backend. Clearly labelled
// in the UI; never a real credential.
const DEMO_ADMIN = { id: 'demo-admin', name: 'GULBAHAR Admin', email: 'admin@gulbahar.pk', password: 'admin123' }

const readUsers = () => {
  try {
    const u = JSON.parse(localStorage.getItem(USERS_KEY)) || []
    return u.some((x) => x.email === DEMO_ADMIN.email) ? u : [DEMO_ADMIN, ...u]
  } catch { return [DEMO_ADMIN] }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isSupabaseConfigured) {
      const applyUser = async (u) => {
        if (!u) { setUser(null); setLoading(false); return }
        let role = null
        try {
          const { data: profile } = await supabase.from('profiles').select('role, full_name').eq('id', u.id).maybeSingle()
          role = profile?.role || null
        } catch { /* role stays null */ }
        setUser({ id: u.id, email: u.email, name: u.user_metadata?.name || u.email, role })
        setLoading(false)
      }
      supabase.auth.getSession().then(({ data }) => applyUser(data.session?.user))
      const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => applyUser(session?.user))
      return () => sub.subscription.unsubscribe()
    }
    try {
      const email = localStorage.getItem(SESSION_KEY)
      const found = email && readUsers().find((u) => u.email === email)
      if (found) setUser({ id: found.id, name: found.name, email: found.email, demo: true })
    } catch { /* no session */ }
    setLoading(false)
  }, [])

  const value = useMemo(() => ({
    user, loading, isDemoAuth: !isSupabaseConfigured,
    async signUp(name, email, password) {
      email = email.trim().toLowerCase()
      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.signUp({ email, password, options: { data: { name } } })
        return error ? { ok: false, message: error.message } : { ok: true, message: 'Account created. Check your email to confirm, then sign in.' }
      }
      const users = readUsers()
      if (users.some((u) => u.email === email)) return { ok: false, message: 'An account with this email already exists. Sign in instead.' }
      const nu = { id: `demo-${Date.now()}`, name, email, password }
      localStorage.setItem(USERS_KEY, JSON.stringify([...users, nu]))
      localStorage.setItem(SESSION_KEY, email)
      setUser({ id: nu.id, name, email, demo: true })
      return { ok: true, message: 'Welcome to GULBAHAR (demo account, stored only in this browser).' }
    },
    async signIn(email, password) {
      email = email.trim().toLowerCase()
      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        return error ? { ok: false, message: error.message } : { ok: true, message: 'Signed in.' }
      }
      const found = readUsers().find((u) => u.email === email && u.password === password)
      if (!found) return { ok: false, message: 'Email or password is incorrect.' }
      localStorage.setItem(SESSION_KEY, email)
      setUser({ id: found.id, name: found.name, email, demo: true })
      return { ok: true, message: `Welcome back, ${found.name}.` }
    },
    async signOut() {
      if (isSupabaseConfigured) await supabase.auth.signOut()
      localStorage.removeItem(SESSION_KEY)
      setUser(null)
    }
  }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
