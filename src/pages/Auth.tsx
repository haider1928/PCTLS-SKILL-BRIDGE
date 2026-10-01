import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Auth({ register = false }: { register?: boolean }) {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const redirectTo = params.get('redirectTo') || '/dashboard'

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!supabase) { setMessage('Database is not configured.'); return }
    setLoading(true); setMessage('')
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email') || '')
    const password = String(f.get('password') || '')

    if (register) {
      const fullName = String(f.get('full_name') || '')
      const campus = String(f.get('campus') || '')
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName, campus } } })
      setLoading(false)
      if (error) { setMessage(error.message); return }
      setMessage('Account created. Check your email to confirm, then sign in.')
      return
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) { setMessage(error.message); return }
    navigate(redirectTo, { replace: true })
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <span className="eyebrow">{register ? 'JOIN SKILLBRIDGE' : 'WELCOME BACK'}</span>
        <h1>{register ? 'Create your account.' : 'Sign in.'}</h1>
        <p>{register ? 'Set up your PGC SkillBridge profile in a minute.' : 'Access your dashboard and listings.'}</p>
        <form onSubmit={submit}>
          {register && <input name="full_name" placeholder="Full name" required />}
          {register && <input name="campus" placeholder="PGC campus (e.g. PGC Lahore)" />}
          <input name="email" type="email" placeholder="Email address" required />
          <input name="password" type="password" placeholder="Password" minLength={6} required />
          <button className="btn btn-primary" disabled={loading}>{loading ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
        </form>
        {message && <div className="form-message">{message}</div>}
        <p className="muted-line" style={{ marginTop: 16 }}>
          {register ? <>Already have an account? <Link to="/login">Sign in</Link></> : <>New to SkillBridge? <Link to="/register">Create an account</Link></>}
        </p>
      </div>
    </main>
  )
}
