import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { Empty, Modal } from '../components/UI'
import type { Opportunity, OpportunityRequest, PortfolioItem, Profile, Service, SkillSwap } from '../types'

type ModeratedTable = 'services' | 'portfolio_items' | 'skill_swaps'
type AdminTab = 'queue' | 'requests' | 'students' | 'opportunities'

export default function AdminConsole() {
  const { state } = useAuth()
  const { show } = useToast()
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<AdminTab>('queue')
  const [showPostOpportunity, setShowPostOpportunity] = useState(false)
  const [search, setSearch] = useState('')

  const [services, setServices] = useState<Service[]>([])
  const [portfolios, setPortfolios] = useState<PortfolioItem[]>([])
  const [swaps, setSwaps] = useState<SkillSwap[]>([])
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [requests, setRequests] = useState<OpportunityRequest[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])

  async function loadAll() {
    setLoading(true)
    const [sRes, pRes, swRes, oRes, rRes, prRes] = await Promise.all([
      supabase!.from('services').select('*').eq('status', 'pending'),
      supabase!.from('portfolio_items').select('*').eq('status', 'pending'),
      supabase!.from('skill_swaps').select('*').eq('status', 'pending'),
      supabase!.from('opportunities').select('*').order('created_at', { ascending: false }),
      supabase!.from('opportunity_requests').select('*, services(*), skill_swaps(*)').eq('status', 'pending').order('created_at', { ascending: false }),
      supabase!.from('profiles').select('*').order('created_at', { ascending: false }),
    ])
    setServices(sRes.data ?? []); setPortfolios(pRes.data ?? []); setSwaps(swRes.data ?? [])
    setOpportunities(oRes.data ?? []); setRequests(rRes.data ?? []); setProfiles(prRes.data ?? [])
    setLoading(false)
  }
  useEffect(() => { void loadAll() }, [])

  async function setStatus(table: ModeratedTable, id: string, status: 'approved' | 'rejected') {
    const { error } = await supabase!.from(table).update({ status }).eq('id', id)
    if (error) { show('error', error.message); return }
    show('success', status === 'approved' ? 'Approved.' : 'Rejected.')
    void loadAll()
  }

  async function approveRequest(id: string) {
    const { error } = await supabase!.from('opportunity_requests').update({ status: 'approved' }).eq('id', id)
    if (error) { show('error', error.message); return }
    show('success', 'Approved and forwarded.')
    void loadAll()
  }

  async function rejectRequest(id: string) {
    const { error } = await supabase!.from('opportunity_requests').update({ status: 'rejected' }).eq('id', id)
    if (error) { show('error', error.message); return }
    show('success', 'Rejected.')
    void loadAll()
  }

  async function toggleFlag(id: string, flag: 'is_verified' | 'is_featured', value: boolean) {
    const { error } = await supabase!.from('profiles').update({ [flag]: value }).eq('id', id)
    if (error) { show('error', error.message); return }
    void loadAll()
  }

  async function postOpportunity(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const title = String(f.get('title') || '').trim()
    if (!title) { show('error', 'Title is required'); return }
    const payload = {
      title,
      organization_name: String(f.get('organization_name') || '').trim() || null,
      type: String(f.get('type') || '') || null,
      description: String(f.get('description') || '').trim() || null,
      eligibility: String(f.get('eligibility') || '').trim() || null,
      deadline: String(f.get('deadline') || '') || null,
      compensation: String(f.get('compensation') || '') || null,
      pay_details: String(f.get('pay_details') || '').trim() || null,
      required_skills: String(f.get('required_skills') || '').split(',').map(s => s.trim()).filter(Boolean),
      status: 'approved',
      is_open: true,
      posted_by: state.user?.id ?? null,
    }
    const { error } = await supabase!.from('opportunities').insert(payload)
    if (error) { show('error', error.message); return }
    show('success', 'Opportunity posted.')
    setShowPostOpportunity(false)
    void loadAll()
  }

  async function setOpportunityOpen(id: string, is_open: boolean) {
    const { error } = await supabase!.from('opportunities').update({ is_open }).eq('id', id)
    if (error) { show('error', error.message); return }
    void loadAll()
  }

  async function deleteOpportunity(id: string) {
    if (!confirm('Delete this opportunity?')) return
    const { error } = await supabase!.from('opportunities').delete().eq('id', id)
    if (error) { show('error', error.message); return }
    void loadAll()
  }

  if (loading) return <main className="section"><Empty title="Loading admin console…" copy="" /></main>

  const filteredProfiles = profiles.filter(p => !search || p.full_name.toLowerCase().includes(search.toLowerCase()))
  const queueCount = services.length + portfolios.length + swaps.length

  return (
    <main className="section">
      <span className="eyebrow">PCTLS ADMIN</span>
      <h1>Moderation console</h1>
      <p className="muted-line">Signed in as {state.profile?.full_name}.</p>

      <div className="tab-bar" style={{ marginTop: 20 }}>
        <button className={tab === 'queue' ? 'active' : ''} onClick={() => setTab('queue')}>Approval queue ({queueCount})</button>
        <button className={tab === 'requests' ? 'active' : ''} onClick={() => setTab('requests')}>Requests ({requests.length})</button>
        <button className={tab === 'students' ? 'active' : ''} onClick={() => setTab('students')}>Students</button>
        <button className={tab === 'opportunities' ? 'active' : ''} onClick={() => setTab('opportunities')}>Opportunities ({opportunities.length})</button>
      </div>

      {tab === 'queue' && (
        <div className="admin-table">
          {[
            ...services.map(s => ({ id: s.id, title: s.title, label: 'Service', created_at: s.created_at, table: 'services' as ModeratedTable })),
            ...portfolios.map(p => ({ id: p.id, title: p.title, label: 'Portfolio item', created_at: p.created_at, table: 'portfolio_items' as ModeratedTable })),
            ...swaps.map(s => ({ id: s.id, title: `${s.offered_skill} ↔ ${s.wanted_skill}`, label: 'Skill swap', created_at: s.created_at, table: 'skill_swaps' as ModeratedTable })),
          ].map(item => (
            <div key={`${item.table}-${item.id}`}>
              <div><b>{item.title}</b><span>{item.label}{item.created_at ? ` • submitted ${new Date(item.created_at).toLocaleDateString()}` : ''}</span></div>
              <div className="row-actions">
                <button className="btn btn-primary btn-sm" onClick={() => setStatus(item.table, item.id, 'approved')}>Approve</button>
                <button className="btn btn-danger btn-sm" onClick={() => setStatus(item.table, item.id, 'rejected')}>Reject</button>
              </div>
            </div>
          ))}
          {queueCount === 0 && <Empty title="Queue is clear" copy="Nothing pending review right now." />}
        </div>
      )}

      {tab === 'requests' && (
        <div className="admin-table">
          {requests.map(r => (
            <div key={r.id}>
              <div>
                <b>{r.sender_name}</b> — {r.request_type.replace('_', ' ')}
                <span>{r.sender_email}{r.sender_organization ? ` • ${r.sender_organization}` : ''}</span>
                <span>{r.message}</span>
                {r.services && <span>Re: service — {r.services.title}</span>}
                {r.skill_swaps && <span>Re: swap — {r.skill_swaps.offered_skill} ↔ {r.skill_swaps.wanted_skill}</span>}
              </div>
              <div className="row-actions">
                <button className="btn btn-primary btn-sm" onClick={() => approveRequest(r.id)}>Approve & forward</button>
                <button className="btn btn-danger btn-sm" onClick={() => rejectRequest(r.id)}>Reject</button>
              </div>
            </div>
          ))}
          {requests.length === 0 && <Empty title="No pending requests" copy="Inquiries and hire requests will appear here." />}
        </div>
      )}

      {tab === 'students' && (
        <>
          <div className="search-bar" style={{ marginTop: 20 }}><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search students…" /></div>
          <div className="admin-table">
            {filteredProfiles.map(p => (
              <div key={p.id}>
                <div><b>{p.full_name}</b><span>{p.campus || 'No campus set'} • {p.role}</span></div>
                <div className="row-actions">
                  <label className="checkbox-row small"><input type="checkbox" checked={!!p.is_verified} onChange={e => toggleFlag(p.id, 'is_verified', e.target.checked)} /> Verified</label>
                  <label className="checkbox-row small"><input type="checkbox" checked={!!p.is_featured} onChange={e => toggleFlag(p.id, 'is_featured', e.target.checked)} /> Featured</label>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'opportunities' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
            <button className="btn btn-primary btn-sm" onClick={() => setShowPostOpportunity(true)}>Post opportunity</button>
          </div>
          <div className="admin-table">
            {opportunities.map(o => (
              <div key={o.id}>
                <div><b>{o.title}</b><span>{o.organization_name || 'PCTLS'} • {o.status} • {o.is_open ? 'open' : 'closed'}</span></div>
                <div className="row-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => setOpportunityOpen(o.id, !o.is_open)}>{o.is_open ? 'Close' : 'Reopen'}</button>
                  <button className="btn btn-danger btn-sm" onClick={() => deleteOpportunity(o.id)}>Delete</button>
                </div>
              </div>
            ))}
            {opportunities.length === 0 && <Empty title="No opportunities yet" copy="Post the first campus or client opportunity." />}
          </div>
        </>
      )}

      {showPostOpportunity && (
        <Modal title="Post an opportunity" onClose={() => setShowPostOpportunity(false)}>
          <form onSubmit={postOpportunity} className="form-grid">
            <input name="title" placeholder="Title" required />
            <input name="organization_name" placeholder="Organization" />
            <select name="type" defaultValue="">
              <option value="" disabled>Type</option>
              <option value="internship">Internship</option>
              <option value="collaboration">Collaboration</option>
              <option value="pctls_project">PCTLS Project</option>
              <option value="competition">Competition</option>
              <option value="volunteer">Volunteer</option>
              <option value="paid_project">Paid Project</option>
              <option value="mentoring">Mentoring</option>
            </select>
            <select name="compensation" defaultValue="">
              <option value="" disabled>Compensation</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
              <option value="barter">Barter</option>
              <option value="negotiable">Negotiable</option>
            </select>
            <input name="deadline" type="date" />
            <input name="pay_details" placeholder="Pay details (optional)" />
            <input name="eligibility" placeholder="Eligibility" />
            <input name="required_skills" placeholder="Required skills (comma separated)" />
            <textarea name="description" placeholder="Description" />
            <button className="btn btn-primary">Publish opportunity</button>
          </form>
        </Modal>
      )}
    </main>
  )
}
