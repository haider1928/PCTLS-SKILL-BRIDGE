import { useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Avatar, Wordmark } from './UI'

const NAV: [string, string][] = [
  ['/talent', 'Talent'],
  ['/services', 'Services'],
  ['/skill-swaps', 'Skill Swaps'],
  ['/opportunities', 'Opportunities'],
  ['/about', 'About'],
]

export default function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const { state, signOut } = useAuth()

  return (
    <div className="shell">
      <header className="site-header">
        <Link to="/" className="brand"><Wordmark /></Link>
        <button className="menu-toggle" onClick={() => setOpen(o => !o)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
        <nav className={`site-nav ${open ? 'is-open' : ''}`}>
          {NAV.map(([to, label]) => <NavLink key={to} to={to} onClick={() => setOpen(false)}>{label}</NavLink>)}
          {state.isAdmin && <NavLink to="/admin" onClick={() => setOpen(false)}>Admin</NavLink>}
          <div className="nav-auth">
            {state.user ? (
              <>
                <Link to="/dashboard" className="btn btn-ghost" onClick={() => setOpen(false)}>Dashboard</Link>
                <div className="nav-user">
                  <Avatar profile={state.profile} size={32} />
                  <button className="btn btn-text" onClick={() => void signOut()}>Sign out</button>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost" onClick={() => setOpen(false)}>Sign in</Link>
                <Link to="/register" className="btn btn-primary" onClick={() => setOpen(false)}>Join</Link>
              </>
            )}
          </div>
        </nav>
      </header>
      {children}
      <footer className="site-footer">
        <Wordmark />
        <p>A student talent network for Punjab Group of Colleges.</p>
        <span>© {new Date().getFullYear()} PCTLS SkillBridge</span>
      </footer>
    </div>
  )
}
