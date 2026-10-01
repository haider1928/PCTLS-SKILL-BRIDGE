import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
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
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}>({ state: initial, setProfile: () => {}, refreshProfile: async () => {}, signOut: async () => {} })

async function loadProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase!.from('profiles').select('*').eq('id', userId).maybeSingle()
  return (data as Profile) ?? null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initial)

  useEffect(() => {
    let mounted = true
    if (!supabase) { setState({ ...initial, isLoading: false }); return }

    async function restore() {
      const { data } = await supabase!.auth.getSession()
      const session = data.session ?? null
      if (!mounted) return
      if (!session) { setState({ ...initial, isLoading: false }); return }
      const profile = await loadProfile(session.user.id)
      if (!mounted) return
      setState({ user: session.user, profile, session, isLoading: false, isAdmin: profile?.role === 'admin' })
    }
    restore()

    const sub = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return
      if (event === 'SIGNED_OUT') { setState({ ...initial, isLoading: false }); return }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        const user = session?.user ?? null
        if (!user) { setState({ ...initial, isLoading: false }); return }
        const profile = await loadProfile(user.id)
        if (!mounted) return
        setState({ user, profile, session: session ?? null, isLoading: false, isAdmin: profile?.role === 'admin' })
      }
    })

    return () => { mounted = false; sub.data.subscription.unsubscribe() }
  }, [])

  const signOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setState({ ...initial, isLoading: false })
  }

  const setProfile = (p: Profile | null) => setState(s => ({ ...s, profile: p, isAdmin: p?.role === 'admin' }))

  const refreshProfile = async () => {
    if (!supabase || !state.user) return
    const profile = await loadProfile(state.user.id)
    setState(s => ({ ...s, profile, isAdmin: profile?.role === 'admin' }))
  }

  return (
    <AuthContext.Provider value={{ state, setProfile, refreshProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() { return useContext(AuthContext) }
export default AuthContext
