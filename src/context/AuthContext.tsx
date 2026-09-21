import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import type { Session, User } from '@supabase/supabase-js'
import type { Profile } from '../types'

interface AuthState {
  user: User | null
  profile: Profile | null
  session: Session | null
  isLoading: boolean
  isAdmin: boolean
}

const initial: AuthState = { user: null, profile: null, session: null, isLoading: true, isAdmin: false }

const AuthContext = createContext<{
  state: AuthState
  setProfile: (p: Profile | null) => void
  signOut: () => Promise<void>
}>({ state: initial, setProfile: () => {}, signOut: async () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initial)

  useEffect(() => {
    let mounted = true
    if (!supabase) {
      if (mounted) setState({ ...initial, isLoading: false })
      return
    }

    async function restore() {
      const { data } = await supabase!.auth.getSession()
      const session = data.session ?? null
      if (!mounted) return
      if (!session) {
        setState({ ...initial, isLoading: false })
        return
      }

      const user = session.user
      // fetch profile row
      const { data: profileRow } = await supabase!.from('profiles').select('*').eq('id', user.id).maybeSingle()
      const isAdmin = !!profileRow && (profileRow.role === 'admin')
      setState({ user, profile: (profileRow as Profile) ?? null, session, isLoading: false, isAdmin })
    }

    restore()

    const sub = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return
      if (event === 'SIGNED_OUT') {
        setState({ ...initial, isLoading: false })
        // redirect handled by UI components
        return
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        const user = session?.user ?? null
        if (!user) { setState({ ...initial, isLoading: false }); return }
        const { data: profileRow } = await supabase!.from('profiles').select('*').eq('id', user.id).maybeSingle()
        const isAdmin = !!profileRow && (profileRow.role === 'admin')
        setState({ user, profile: (profileRow as Profile) ?? null, session: session ?? null, isLoading: false, isAdmin })
      }
    })

    return () => { mounted = false; (sub as any)?.data?.subscription?.unsubscribe?.() }
  }, [])

  const signOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setState({ ...initial, isLoading: false })
  }

  const setProfile = (p: Profile | null) => setState((s) => ({ ...s, profile: p, isAdmin: !!p && (p as any).role === 'admin' }))

  return <AuthContext.Provider value={{ state, setProfile, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  return ctx
}

export default AuthContext
