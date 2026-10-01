import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Briefcase, ExternalLink, Github } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useQuery, Empty, VerifiedBadge, Avatar, RequestModal, ListingBadge, skillsOf } from '../components/UI'
import type { Profile, Service, SkillSwap, PortfolioItem } from '../types'

export default function ProfilePage() {
  const { id } = useParams()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'Portfolio' | 'Services' | 'Skill swaps' | 'Badges'>('Portfolio')
  const [modal, setModal] = useState<{ kind: 'hire_service'; serviceId: string; recipientId: string; label: string } | { kind: 'skill_swap'; swapId: string; recipientId: string; label: string } | null>(null)

  const portfolio = useQuery<PortfolioItem>(`portfolio:${id}`, () => supabase!.from('portfolio_items').select('*').eq('student_id', id!).eq('status', 'approved'))
  const services = useQuery<Service>(`profile-services:${id}`, () => supabase!.from('services').select('*').eq('student_id', id!).eq('status', 'approved').eq('is_active', true))
  const swaps = useQuery<SkillSwap>(`profile-swaps:${id}`, () => supabase!.from('skill_swaps').select('*').eq('student_id', id!).eq('status', 'approved').eq('is_active', true))

  useEffect(() => {
    if (!supabase || !id) { setLoading(false); return }
    let mounted = true
    supabase.from('profiles').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      if (mounted) { setProfile(data as Profile | null); setLoading(false) }
    })
    return () => { mounted = false }
  }, [id])

  if (loading) return <main className="section"><Empty title="Loading profile…" copy="" /></main>
  if (!profile) return <main className="section"><Empty title="Profile unavailable" copy="This profile may be inactive or does not exist." /></main>

  const skills = skillsOf(profile)

  return (
    <main>
      <section className="profile-hero">
        <div className="section-inner">
          <Avatar profile={profile} size={88} />
          <div className="profile-info">
            <span className="muted-line">{profile.campus || 'PGC campus not set'}</span>
            <h1>{profile.full_name}</h1>
            {profile.is_verified && <VerifiedBadge />}
            <p>{profile.bio || 'No biography has been added yet.'}</p>
            {skills.length > 0 && <div className="pill-row">{skills.map(s => <span key={s} className="pill">{s}</span>)}</div>}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="tab-bar">
          {(['Portfolio', 'Services', 'Skill swaps', 'Badges'] as const).map(t => <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}
        </div>

        {tab === 'Portfolio' && (portfolio.data.length
          ? <div className="grid-cards">{portfolio.data.map(p => (
              <article className="card project-card" key={p.id}>
                <div className="project-icon"><Briefcase /></div>
                <span className="muted-line">{p.category || 'PROOF OF WORK'}</span>
                <h3>{p.title}</h3>
                {p.role_played && <p>{p.role_played}</p>}
                {p.tools_used && p.tools_used.length > 0 && <div className="pill-row">{p.tools_used.map(t => <span key={t} className="pill">{t}</span>)}</div>}
                <div className="link-row">
                  {p.live_link && <a href={p.live_link} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Live</a>}
                  {p.github_link && <a href={p.github_link} target="_blank" rel="noreferrer"><Github size={14} /> Code</a>}
                </div>
              </article>
            ))}</div>
          : <Empty title="No approved portfolio work yet" copy="This student has not published portfolio work." />)}

        {tab === 'Services' && (services.data.length
          ? <div className="stack-list">{services.data.map(s => (
              <article className="list-row" key={s.id}>
                <div className="list-icon">{s.cover_image_url ? <img src={s.cover_image_url} alt={s.title} /> : <Briefcase />}</div>
                <div className="list-body">
                  <div className="badge-line"><span className="muted-line">{s.category || 'Service'}</span><ListingBadge isOfficial={s.is_official} campus={profile.campus} /></div>
                  <h3>{s.title}</h3>
                  <p>{s.description || 'No description provided.'}</p>
                  {s.delivery_time_days && <small>{s.delivery_time_days}-day delivery</small>}
                </div>
                <div className="list-price">
                  <b>{s.price_amount ? `${s.currency || 'PKR'} ${s.price_amount.toLocaleString()}` : 'Negotiable'}</b>
                  <button className="btn btn-primary btn-sm" onClick={() => setModal({ kind: 'hire_service', serviceId: s.id, recipientId: profile.id, label: s.title })}>Hire</button>
                </div>
              </article>
            ))}</div>
          : <Empty title="No services listed" copy="This student has not published services yet." />)}

        {tab === 'Skill swaps' && (swaps.data.length
          ? <div className="grid-cards">{swaps.data.map(s => (
              <article className="card swap-card" key={s.id}>
                <div className="trade">
                  <div><small>OFFERS</small><b>{s.offered_skill}</b></div>
                  <ArrowRight />
                  <div><small>WANTS</small><b>{s.wanted_skill}</b></div>
                </div>
                <p>{s.description || 'No exchange description provided.'}</p>
                <button className="btn btn-primary btn-sm" onClick={() => setModal({ kind: 'skill_swap', swapId: s.id, recipientId: profile.id, label: `${s.offered_skill} ↔ ${s.wanted_skill}` })}>Propose swap</button>
              </article>
            ))}</div>
          : <Empty title="No active swaps" copy="This student has no active skill swap listing." />)}

        {tab === 'Badges' && (
          <div className="achievement-card">
            <BadgeCheck size={28} />
            <div>
              <h3>{profile.is_verified ? 'PGC / PCTLS Verified Talent' : 'No verified badges yet'}</h3>
              <p>{profile.is_verified ? 'Profile and proof of work reviewed by the PCTLS admin team.' : 'Badges are shown once awarded by PCTLS.'}</p>
              {profile.achievements && profile.achievements.length > 0 && <div className="pill-row">{profile.achievements.map(a => <span key={a} className="pill">{a}</span>)}</div>}
            </div>
          </div>
        )}
      </section>

      {modal && <RequestModal target={modal} onClose={() => setModal(null)} />}
    </main>
  )
}
