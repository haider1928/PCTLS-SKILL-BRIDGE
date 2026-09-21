import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { triggerRefresh } from './lib/refresh'
import { useToast } from './components/Toast'
import { useAuth } from './context/AuthContext'

export default function AdminConsole() {
  const { state } = useAuth()
  const profile = state?.profile
  const { show } = useToast()

  const [loading, setLoading] = useState(true)
  const [portfolios, setPortfolios] = useState<any[]>([])
  const [services, setServices] = useState<any[]>([])
  const [swaps, setSwaps] = useState<any[]>([])
  const [opportunities, setOpportunities] = useState<any[]>([])
  const [requests, setRequests] = useState<any[]>([])
  const [profiles, setProfiles] = useState<any[]>([])
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!profile || profile.role !== 'admin') { setLoading(false); return }
    let mounted = true
    async function load() {
      setLoading(true)
      const [pRes, sRes, swRes, oRes, rRes, prRes] = await Promise.all([
        supabase!.from('portfolio_items').select('*').eq('status', 'pending'),
        supabase!.from('services').select('*').eq('status', 'pending'),
        supabase!.from('skill_swaps').select('*').eq('status', 'pending'),
        supabase!.from('opportunities').select('*').eq('status', 'pending'),
        supabase!.from('opportunity_requests').select('*').eq('status', 'pending'),
        supabase!.from('profiles').select('*').order('created_at', { ascending: false }),
      ])
      if (!mounted) return
      setPortfolios(pRes.data ?? [])
      setServices(sRes.data ?? [])
      setSwaps(swRes.data ?? [])
      setOpportunities(oRes.data ?? [])
      setRequests(rRes.data ?? [])
      setProfiles(prRes.data ?? [])
      setLoading(false)
    }
    void load()
    return () => { mounted = false }
  }, [profile])

  if (!state) return <main className="section"><p>Checking auth…</p></main>
  if (!profile || profile.role !== 'admin') return <main className="section"><p>Access denied. Admins only.</p></main>

  const [confirm, setConfirm] = useState<{ table: string; id: any } | null>(null)

  async function updateStatus(table: string, id: any, status: string) {
    const { error } = await supabase!.from(table).update({ status }).eq('id', id)
    if (error) { show('error', error.message); return }
    show('success', `${table} ${status}`)
    triggerRefresh()
    // refetch local lists
    const res = await supabase!.from(table).select('*').eq('status', 'pending')
    if (table === 'portfolio_items') setPortfolios(res.data ?? [])
    if (table === 'services') setServices(res.data ?? [])
    if (table === 'skill_swaps') setSwaps(res.data ?? [])
    if (table === 'opportunities') setOpportunities(res.data ?? [])
  }

  async function approveAndForwardRequest(id: any) {
    const { error } = await supabase!.from('opportunity_requests').update({ status: 'approved' }).eq('id', id)
    if (error) { show('error', error.message); return }
    show('success', 'Request approved and forwarded')
    triggerRefresh()
    const r = await supabase!.from('opportunity_requests').select('*').eq('status', 'pending')
    setRequests(r.data ?? [])
  }

  async function toggleProfileFlag(id: any, flag: 'is_verified' | 'is_featured', value: boolean) {
    const payload: any = {}
    payload[flag] = value
    const { error } = await supabase!.from('profiles').update(payload).eq('id', id)
    if (error) { show('error', error.message); return }
    show('success', `Profile updated`)
    triggerRefresh()
    const pr = await supabase!.from('profiles').select('*').order('created_at', { ascending: false })
    setProfiles(pr.data ?? [])
  }

  return (
    <main className="section admin-console">
      <h1>Admin moderation</h1>
      {confirm ? (
        <div className="confirm-modal" style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(0,0,0,0.4)' }}>
          <div style={{ background: '#fff', padding: 20, borderRadius: 6, minWidth: 320 }}>
            <h3>Confirm rejection</h3>
            <p>Are you sure you want to reject this item? This action can be reversed by approving later.</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setConfirm(null)}>Cancel</button>
              <button onClick={async () => { if (confirm) { await updateStatus(confirm.table, confirm.id, 'rejected'); setConfirm(null) } }}>Reject</button>
            </div>
          </div>
        </div>
      ) : null}
      <section>
        <h2>Pending Items</h2>
        <div>
          <h3>Portfolio</h3>
          {portfolios.length ? portfolios.map(p => <article key={p.id}><b>{p.title}</b><div>{p.description}</div><button onClick={() => void updateStatus('portfolio_items', p.id, 'approved')}>Approve</button><button onClick={() => setConfirm({ table: 'portfolio_items', id: p.id })}>Reject</button></article>) : <p>No pending portfolio items.</p>}
        </div>
        <div>
          <h3>Services</h3>
          {services.length ? services.map(s => <article key={s.id}><b>{s.title}</b><div>{s.description}</div><button onClick={() => void updateStatus('services', s.id, 'approved')}>Approve</button><button onClick={() => setConfirm({ table: 'services', id: s.id })}>Reject</button></article>) : <p>No pending services.</p>}
        </div>
        <div>
          <h3>Skill swaps</h3>
          {swaps.length ? swaps.map(s => <article key={s.id}><b>{s.offered_skill} → {s.wanted_skill}</b><div>{s.description}</div><button onClick={() => void updateStatus('skill_swaps', s.id, 'approved')}>Approve</button><button onClick={() => setConfirm({ table: 'skill_swaps', id: s.id })}>Reject</button></article>) : <p>No pending swaps.</p>}
        </div>
        <div>
          <h3>Opportunities</h3>
          {opportunities.length ? opportunities.map(o => <article key={o.id}><b>{o.title}</b><div>{o.description}</div><button onClick={() => void updateStatus('opportunities', o.id, 'approved')}>Approve</button><button onClick={() => setConfirm({ table: 'opportunities', id: o.id })}>Reject</button></article>) : <p>No pending opportunities.</p>}
        </div>
      </section>

      <section>
        <h2>Opportunity Requests</h2>
        {requests.length ? requests.map(r => <article key={r.id}><b>{r.sender_name}</b><div>{r.message}</div><button onClick={() => void approveAndForwardRequest(r.id)}>Approve & Forward</button></article>) : <p>No pending requests.</p>}
      </section>

      <section>
        <h2>Student Management</h2>
        <input placeholder="Search students" value={search} onChange={e => setSearch(e.target.value)} />
        <div>
          {profiles.filter(p => !search || `${p.full_name} ${p.campus} ${p.id}`.toLowerCase().includes(search.toLowerCase())).map(p => (
            <article key={p.id} style={{ borderBottom: '1px solid #eee', padding: 8 }}>
              <b>{p.full_name}</b> <small className="muted">{p.campus}</small>
              <div>
                <label><input type="checkbox" checked={!!p.is_verified} onChange={e => void toggleProfileFlag(p.id, 'is_verified', e.target.checked)} /> Verified</label>
                <label style={{ marginLeft: 12 }}><input type="checkbox" checked={!!p.is_featured} onChange={e => void toggleProfileFlag(p.id, 'is_featured', e.target.checked)} /> Spotlight</label>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
