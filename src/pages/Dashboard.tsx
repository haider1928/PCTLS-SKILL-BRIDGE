import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Briefcase, HeartHandshake, Image as ImageIcon, Inbox as InboxIcon, LayoutDashboard } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import { insertOwnListing, updateOwnListing, updateOwnProfile, uploadFile } from '../lib/db'
import { triggerRefresh } from '../lib/refresh'
import { useQuery, Empty, Modal } from '../components/UI'
import type { OpportunityRequest, PortfolioItem, Service, SkillSwap } from '../types'

type Tab = 'overview' | 'services' | 'portfolio' | 'swaps' | 'inbox'

function StatusPill({ status }: { status: 'pending' | 'approved' | 'rejected' }) {
  const label = status === 'approved' ? 'Live' : status === 'rejected' ? 'Rejected' : 'Pending review'
  return <span className={`status-pill status-${status}`}>{label}</span>
}

export default function Dashboard() {
  const { state, setProfile } = useAuth()
  const user = state.user
  const { show } = useToast()
  const { search } = useLocation()
  const [tab, setTab] = useState<Tab>((new URLSearchParams(search).get('tab') as Tab) ?? 'overview')
  const [previewUrl, setPreviewUrl] = useState<string | null>(state.profile?.profile_picture_url ?? null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  useEffect(() => { setPreviewUrl(state.profile?.profile_picture_url ?? null) }, [state.profile])

  const myServices = useQuery<Service>(`my-services:${user?.id}`, () => supabase!.from('services').select('*').eq('student_id', user!.id).order('created_at', { ascending: false }))
  const myPortfolio = useQuery<PortfolioItem>(`my-portfolio:${user?.id}`, () => supabase!.from('portfolio_items').select('*').eq('student_id', user!.id).order('created_at', { ascending: false }))
  const mySwaps = useQuery<SkillSwap>(`my-swaps:${user?.id}`, () => supabase!.from('skill_swaps').select('*').eq('student_id', user!.id).order('created_at', { ascending: false }))
  const myInbox = useQuery<OpportunityRequest>(`my-inbox:${user?.id}`, () => supabase!.from('opportunity_requests').select('*, services(*), skill_swaps(*)').eq('recipient_student_id', user!.id).eq('status', 'approved').order('created_at', { ascending: false }))

  const [showServiceModal, setShowServiceModal] = useState(false)
  const [showPortfolioModal, setShowPortfolioModal] = useState(false)
  const [showSwapModal, setShowSwapModal] = useState(false)
  const [editingService, setEditingService] = useState<Service | null>(null)

  async function handleAvatarUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !user) return
    setUploadingAvatar(true)
    const res = await uploadFile(file, 'avatars', user.id)
    setUploadingAvatar(false)
    if (res.error) { show('error', res.error.message); return }
    const { error } = await updateOwnProfile(user.id, { profile_picture_url: res.publicUrl })
    if (error) { show('error', error.message); return }
    setPreviewUrl(res.publicUrl)
    setProfile({ ...(state.profile ?? { id: user.id, full_name: '' } as any), profile_picture_url: res.publicUrl })
    show('success', 'Profile picture updated.')
  }

  async function removeListing(table: 'services' | 'skill_swaps' | 'portfolio_items', id: string, label: string) {
    if (!confirm(`Delete this ${label}? This cannot be undone.`)) return
    const { error } = await supabase!.from(table).delete().eq('id', id)
    if (error) show('error', error.message)
    else { show('success', `${label[0].toUpperCase()}${label.slice(1)} deleted.`); triggerRefresh() }
  }

  async function toggleActive(table: 'services' | 'skill_swaps', row: { id: string; is_active: boolean }) {
    const { error } = await supabase!.from(table).update({ is_active: !row.is_active }).eq('id', row.id)
    if (error) show('error', error.message)
    else { show('success', row.is_active ? 'Paused.' : 'Resumed.'); triggerRefresh() }
  }

  return (
    <main className="dash-shell section">
      <aside className="dash-nav">
        <b>My SkillBridge</b>
        {([
          ['overview', 'Overview', LayoutDashboard],
          ['services', 'My services', Briefcase],
          ['portfolio', 'Portfolio', ImageIcon],
          ['swaps', 'Skill swaps', HeartHandshake],
          ['inbox', `Inbox${myInbox.data.length ? ` (${myInbox.data.length})` : ''}`, InboxIcon],
        ] as const).map(([id, label, Icon]) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={16} /> {label}</button>
        ))}
      </aside>

      <section className="dash-content">
        <span className="eyebrow">STUDENT DASHBOARD</span>
        <h1>Your professional home.</h1>

        {tab === 'overview' && (
          <>
            <div className="dash-panels">
              <article className="card">
                <h2>Your profile</h2>
                <div className="avatar-editor">
                  <div className="avatar avatar-lg">{previewUrl ? <img src={previewUrl} alt="avatar" /> : (state.profile?.full_name ?? '?')[0]}</div>
                  <div>
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleAvatarUpload} disabled={uploadingAvatar} />
                    <Link className="link-arrow" to={`/talent/${user?.id ?? ''}`} style={{ marginTop: 10 }}>View public profile <ArrowRight size={14} /></Link>
                  </div>
                </div>
              </article>
              <article className="card">
                <h2>Publish your work</h2>
                <p>Everything you add here is moderated before it appears on your public profile.</p>
                <div className="action-row">
                  <button className="btn btn-ghost" onClick={() => setShowPortfolioModal(true)}>Add portfolio</button>
                  <button className="btn btn-primary" onClick={() => setShowServiceModal(true)}>Add service</button>
                  <button className="btn btn-ghost" onClick={() => setShowSwapModal(true)}>Propose swap</button>
                </div>
              </article>
            </div>
            <div className="dash-stats">
              <div><span>Services</span><b>{myServices.data.length}</b></div>
              <div><span>Portfolio items</span><b>{myPortfolio.data.length}</b></div>
              <div><span>Skill swaps</span><b>{mySwaps.data.length}</b></div>
            </div>
          </>
        )}

        {tab === 'services' && (
          <section className="tab-panel">
            <div className="panel-head"><h2>My Services</h2><button className="btn btn-primary btn-sm" onClick={() => setShowServiceModal(true)}>Add service</button></div>
            {myServices.loading ? <p>Loading…</p> : myServices.data.length ? (
              <div className="stack-list">
                {myServices.data.map(s => (
                  <article className="list-row" key={s.id}>
                    <div className="list-icon">{s.cover_image_url ? <img src={s.cover_image_url} alt="" /> : <Briefcase />}</div>
                    <div className="list-body">
                      <div className="badge-line"><StatusPill status={s.status} />{!s.is_active && <span className="muted-line">(paused)</span>}</div>
                      <h3>{s.title}</h3>
                      <p>{s.description || 'No description provided.'}</p>
                    </div>
                    <div className="list-price">
                      <b>{s.price_amount ? `${s.currency || 'PKR'} ${s.price_amount.toLocaleString()}` : 'Negotiable'}</b>
                      <div className="row-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditingService(s)}>Edit</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => toggleActive('services', s)}>{s.is_active ? 'Pause' : 'Resume'}</button>
                        <button className="btn btn-danger btn-sm" onClick={() => removeListing('services', s.id, 'service')}>Delete</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : <Empty title="No services yet" copy="Add your first service to start receiving requests." />}
          </section>
        )}

        {tab === 'portfolio' && (
          <section className="tab-panel">
            <div className="panel-head"><h2>My Portfolio</h2><button className="btn btn-primary btn-sm" onClick={() => setShowPortfolioModal(true)}>Add item</button></div>
            {myPortfolio.loading ? <p>Loading…</p> : myPortfolio.data.length ? (
              <div className="grid-cards">
                {myPortfolio.data.map(p => (
                  <article className="card project-card" key={p.id}>
                    <StatusPill status={p.status} />
                    <h3>{p.title}</h3>
                    <p>{p.description || 'No description provided.'}</p>
                    <button className="btn btn-danger btn-sm" onClick={() => removeListing('portfolio_items', p.id, 'portfolio item')}>Delete</button>
                  </article>
                ))}
              </div>
            ) : <Empty title="No portfolio items yet" copy="Show off your proof of work." />}
          </section>
        )}

        {tab === 'swaps' && (
          <section className="tab-panel">
            <div className="panel-head"><h2>My Skill Swaps</h2><button className="btn btn-primary btn-sm" onClick={() => setShowSwapModal(true)}>Propose swap</button></div>
            {mySwaps.loading ? <p>Loading…</p> : mySwaps.data.length ? (
              <div className="grid-cards">
                {mySwaps.data.map(s => (
                  <article className="card swap-card" key={s.id}>
                    <StatusPill status={s.status} />
                    <div className="trade">
                      <div><small>OFFERS</small><b>{s.offered_skill}</b></div>
                      <ArrowRight />
                      <div><small>WANTS</small><b>{s.wanted_skill}</b></div>
                    </div>
                    <div className="row-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => toggleActive('skill_swaps', s)}>{s.is_active ? 'Pause' : 'Resume'}</button>
                      <button className="btn btn-danger btn-sm" onClick={() => removeListing('skill_swaps', s.id, 'skill swap')}>Delete</button>
                    </div>
                  </article>
                ))}
              </div>
            ) : <Empty title="No skill swaps yet" copy="Propose your first exchange." />}
          </section>
        )}

        {tab === 'inbox' && (
          <section className="tab-panel">
            <h2>Inbox</h2>
            <p className="muted-line">Requests here have already been reviewed and forwarded by a PCTLS administrator.</p>
            {myInbox.loading ? <p>Loading…</p> : myInbox.data.length ? (
              <div className="stack-list">
                {myInbox.data.map(r => (
                  <article className="list-row inbox-row" key={r.id}>
                    <div className="list-body">
                      <b>{r.sender_name}</b> {r.sender_organization && <span className="muted-line">• {r.sender_organization}</span>}
                      <p>{r.message}</p>
                      <small>{r.sender_email}{r.sender_phone ? ` • ${r.sender_phone}` : ''}</small>
                      {r.services && <small>Re: service — {r.services.title}</small>}
                      {r.skill_swaps && <small>Re: swap — {r.skill_swaps.offered_skill} ↔ {r.skill_swaps.wanted_skill}</small>}
                    </div>
                  </article>
                ))}
              </div>
            ) : <Empty title="No forwarded requests yet" copy="Approved inquiries about your services or swaps will appear here." />}
          </section>
        )}
      </section>

      {showServiceModal && <ServiceModal onClose={() => setShowServiceModal(false)} userId={user?.id} />}
      {showPortfolioModal && <PortfolioModal onClose={() => setShowPortfolioModal(false)} userId={user?.id} />}
      {showSwapModal && <SwapModal onClose={() => setShowSwapModal(false)} userId={user?.id} />}
      {editingService && <EditServiceModal service={editingService} userId={user?.id} onClose={() => setEditingService(null)} />}
    </main>
  )
}

function ServiceModal({ onClose, userId }: { onClose: () => void; userId?: string }) {
  const [loading, setLoading] = useState(false)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const { show } = useToast()
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!userId) { show('error', 'You must be signed in.'); return }
    const f = new FormData(e.currentTarget)
    const title = String(f.get('title') || '').trim()
    if (!title) { show('error', 'Title is required'); return }
    setLoading(true)
    let coverUrl: string | null = null
    if (coverFile) {
      const up = await uploadFile(coverFile, 'portfolio', userId)
      if (up.error) { show('error', up.error.message); setLoading(false); return }
      coverUrl = up.publicUrl
    }
    const price = Number(f.get('price_amount') || 0)
    const { error } = await insertOwnListing('services', {
      title,
      description: String(f.get('description') || '').trim() || null,
      category: String(f.get('category') || '').trim() || null,
      price_amount: Number.isFinite(price) && price > 0 ? price : null,
      currency: 'PKR',
      delivery_time_days: Number(f.get('delivery_time_days') || 0) || null,
      cover_image_url: coverUrl,
    }, userId)
    setLoading(false)
    if (error) show('error', error.message)
    else { show('success', 'Service submitted for review.'); triggerRefresh(); onClose() }
  }
  return (
    <Modal title="Add a service" onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <input name="title" placeholder="Service title" required />
        <input name="category" placeholder="Category" />
        <input name="price_amount" placeholder="Price (PKR)" type="number" min={0} />
        <input name="delivery_time_days" placeholder="Delivery time (days)" type="number" min={0} />
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e => setCoverFile(e.target.files?.[0] ?? null)} />
        <textarea name="description" placeholder="Description / scope of work" />
        <button className="btn btn-primary" disabled={loading}>{loading ? 'Submitting…' : 'Submit for review'}</button>
      </form>
    </Modal>
  )
}

function EditServiceModal({ service, userId, onClose }: { service: Service; userId?: string; onClose: () => void }) {
  const [loading, setLoading] = useState(false)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const { show } = useToast()
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!userId) { show('error', 'You must be signed in.'); return }
    setLoading(true)
    let coverUrl = service.cover_image_url
    if (coverFile) {
      const up = await uploadFile(coverFile, 'portfolio', userId)
      if (up.error) { show('error', up.error.message); setLoading(false); return }
      coverUrl = up.publicUrl
    }
    const f = new FormData(e.currentTarget)
    const price = Number(f.get('price_amount') || 0)
    const { error } = await updateOwnListing('services', service.id, {
      title: String(f.get('title') || '').trim(),
      description: String(f.get('description') || '').trim() || null,
      price_amount: Number.isFinite(price) && price > 0 ? price : null,
      delivery_time_days: Number(f.get('delivery_time_days') || 0) || null,
      cover_image_url: coverUrl,
    })
    setLoading(false)
    if (error) show('error', error.message)
    else { show('success', 'Service updated — sent back for review.'); triggerRefresh(); onClose() }
  }
  return (
    <Modal title="Edit service" onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <input name="title" defaultValue={service.title} placeholder="Service title" required />
        <input name="price_amount" defaultValue={service.price_amount ?? ''} placeholder="Price (PKR)" type="number" min={0} />
        <input name="delivery_time_days" defaultValue={service.delivery_time_days ?? ''} placeholder="Delivery time (days)" type="number" min={0} />
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e => setCoverFile(e.target.files?.[0] ?? null)} />
        <textarea name="description" defaultValue={service.description ?? ''} placeholder="Description" />
        <button className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : 'Save changes'}</button>
      </form>
    </Modal>
  )
}

function PortfolioModal({ onClose, userId }: { onClose: () => void; userId?: string }) {
  const [loading, setLoading] = useState(false)
  const { show } = useToast()
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!userId) { show('error', 'You must be signed in.'); return }
    const f = new FormData(e.currentTarget)
    const title = String(f.get('title') || '').trim()
    if (!title) { show('error', 'Title is required'); return }
    setLoading(true)
    const { error } = await insertOwnListing('portfolio_items', {
      title,
      description: String(f.get('description') || '').trim() || null,
      role_played: String(f.get('role_played') || '').trim() || null,
      category: String(f.get('category') || '').trim() || null,
      tools_used: String(f.get('tools_used') || '').split(',').map(s => s.trim()).filter(Boolean),
      live_link: String(f.get('live_link') || '').trim() || null,
      github_link: String(f.get('github_link') || '').trim() || null,
    }, userId)
    setLoading(false)
    if (error) show('error', error.message)
    else { show('success', 'Portfolio item submitted for review.'); triggerRefresh(); onClose() }
  }
  return (
    <Modal title="Add portfolio item" onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <input name="title" placeholder="Project title" required />
        <input name="role_played" placeholder="Your role" />
        <input name="category" placeholder="Category" />
        <input name="tools_used" placeholder="Tools (comma separated)" />
        <input name="live_link" placeholder="Live URL" />
        <input name="github_link" placeholder="GitHub URL" />
        <textarea name="description" placeholder="Description" />
        <button className="btn btn-primary" disabled={loading}>{loading ? 'Submitting…' : 'Submit for review'}</button>
      </form>
    </Modal>
  )
}

function SwapModal({ onClose, userId }: { onClose: () => void; userId?: string }) {
  const [loading, setLoading] = useState(false)
  const { show } = useToast()
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!userId) { show('error', 'You must be signed in.'); return }
    const f = new FormData(e.currentTarget)
    const offered = String(f.get('offered_skill') || '').trim()
    const wanted = String(f.get('wanted_skill') || '').trim()
    if (!offered || !wanted) { show('error', 'Both offered and wanted skills are required'); return }
    setLoading(true)
    const { error } = await insertOwnListing('skill_swaps', { offered_skill: offered, wanted_skill: wanted, description: String(f.get('description') || '').trim() || null }, userId)
    setLoading(false)
    if (error) show('error', error.message)
    else { show('success', 'Skill swap submitted for review.'); triggerRefresh(); onClose() }
  }
  return (
    <Modal title="Propose a skill swap" onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <input name="offered_skill" placeholder="Offered skill" required />
        <input name="wanted_skill" placeholder="Wanted skill" required />
        <textarea name="description" placeholder="Description" />
        <button className="btn btn-primary" disabled={loading}>{loading ? 'Submitting…' : 'Submit for review'}</button>
      </form>
    </Modal>
  )
}
