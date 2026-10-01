import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CircleDollarSign, HeartHandshake, Search, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useQuery, Empty, VerifiedBadge, Avatar, skillsOf } from '../components/UI'
import type { Profile, Service, SkillSwap } from '../types'

const useProfiles = () => useQuery<Profile>('profiles:home', () =>
  supabase!.from('profiles').select('*').eq('is_active', true).order('created_at', { ascending: false }))
const useServices = () => useQuery<Service>('services:home', () =>
  supabase!.from('services').select('*, profiles(*)').eq('status', 'approved').eq('is_active', true))
const useSwaps = () => useQuery<SkillSwap>('swaps:home', () =>
  supabase!.from('skill_swaps').select('*, profiles(*)').eq('status', 'approved').eq('is_active', true))

function Stat({ value, label }: { value: string; label: string }) {
  return <div className="stat"><b>{value}</b><span>{label}</span></div>
}

function Pillar({ icon, title, copy }: { icon: ReactNode; title: string; copy: string }) {
  return <article className="pillar"><div className="pillar-icon">{icon}</div><h3>{title}</h3><p>{copy}</p></article>
}

function TalentCard({ profile }: { profile: Profile }) {
  const skills = skillsOf(profile)
  return (
    <Link to={`/talent/${profile.id}`} className="card talent-card">
      <div className="card-top"><Avatar profile={profile} />{profile.is_verified && <VerifiedBadge />}</div>
      <h3>{profile.full_name}</h3>
      <span className="muted-line">{profile.campus || 'PGC campus not set'}</span>
      <p>{profile.bio || 'No public bio yet.'}</p>
      {skills.length > 0 && <div className="pill-row">{skills.slice(0, 3).map(s => <span key={s} className="pill">{s}</span>)}</div>}
      <span className="card-cta">View profile <ArrowRight size={15} /></span>
    </Link>
  )
}

export default function Home() {
  const profiles = useProfiles()
  const services = useServices()
  const swaps = useSwaps()
  const [text, setText] = useState('')
  const navigate = useNavigate()
  const featured = profiles.data.filter(p => p.is_featured || p.is_verified).slice(0, 4)
  const campuses = new Set(profiles.data.map(p => p.campus).filter(Boolean)).size

  return (
    <main>
      <section className="hero">
        <div className="hero-inner">
          <span className="eyebrow">PGC STUDENT TALENT NETWORK</span>
          <h1>Where student work gets <em>seen</em>.</h1>
          <p>A verified directory, a service marketplace, and a place to trade skills — built for Punjab Group of Colleges students.</p>
          <form className="hero-search" onSubmit={(e: FormEvent) => { e.preventDefault(); navigate(`/talent?q=${encodeURIComponent(text)}`) }}>
            <Search size={18} />
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Search a student, skill, or tool…" />
            <button type="submit" className="btn btn-primary">Search</button>
          </form>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/talent">Browse talent <ArrowRight size={16} /></Link>
            <Link className="btn btn-ghost" to="/skill-swaps"><HeartHandshake size={16} /> Explore skill swaps</Link>
          </div>
        </div>
      </section>

      <section className="stat-row">
        <Stat value={profiles.loading ? '—' : String(profiles.data.filter(p => p.is_verified).length)} label="Verified students" />
        <Stat value={profiles.loading ? '—' : String(campuses)} label="Campuses connected" />
        <Stat value={services.loading ? '—' : String(services.data.length)} label="Active services" />
        <Stat value={swaps.loading ? '—' : String(swaps.data.length)} label="Active skill swaps" />
      </section>

      <section className="section">
        <div className="section-head">
          <div><span className="eyebrow">SPOTLIGHT</span><h2>People making things happen.</h2></div>
          <Link to="/talent" className="link-arrow">View the directory <ArrowRight size={15} /></Link>
        </div>
        {profiles.error
          ? <Empty title="Talent directory unavailable" copy={profiles.error} />
          : featured.length
            ? <div className="grid-cards">{featured.map(p => <TalentCard profile={p} key={p.id} />)}</div>
            : <Empty title="No featured students yet" copy="Verified student profiles will appear here." />}
      </section>

      <section className="pillar-row">
        <Pillar icon={<ShieldCheck size={22} />} title="Verified proof of work" copy="A professional home for the projects and credentials you're proud of." />
        <Pillar icon={<CircleDollarSign size={22} />} title="Monetized micro-services" copy="Turn an in-demand skill into an accessible, priced service." />
        <Pillar icon={<HeartHandshake size={22} />} title="Peer skill swaps" copy="Trade knowledge directly with other students — no price tag." />
      </section>
    </main>
  )
}
