import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Route, Routes, useNavigate, useParams, Navigate, useLocation } from 'react-router-dom'
import { ArrowRight, BadgeCheck, BriefcaseBusiness, Building2, Check, ChevronRight, CircleDollarSign, HeartHandshake, LayoutDashboard, Menu, Search, Send, ShieldCheck, Sparkles, X } from 'lucide-react'
import AdminConsole from './AdminConsole'
import { supabase } from './lib/supabase'
import db from './lib/db'
import { subscribeRefresh, triggerRefresh } from './lib/refresh'
import { AuthProvider, useAuth } from './context/AuthContext'
import { useToast } from './components/Toast'
import ProtectedRoute from './components/ProtectedRoute'
import type { Opportunity, Profile, Service, SkillSwap } from './types'

function mapProfileRow(row: any): Profile {
    return {
        id: String(row.id),
        full_name: row.full_name || row.fullName || row.name || '',
        campus: row.campus || row.school || null,
        avatar_url: row.avatar_url || row.profile_picture_url || row.avatarUrl || null,
        headline: row.headline || row.bio || null,
        bio: row.bio || row.headline || null,
        skills: (row.skills && Array.isArray(row.skills) ? row.skills : [])
            .concat(Array.isArray(row.primary_skills) ? row.primary_skills : [])
            .concat(Array.isArray(row.secondary_skills) ? row.secondary_skills : [])
            .concat(Array.isArray(row.tools) ? row.tools : []),
        verified: typeof row.verified !== 'undefined' ? Boolean(row.verified) : Boolean(row.is_verified),
        featured: typeof row.featured !== 'undefined' ? Boolean(row.featured) : Boolean(row.is_featured),
        availability: row.availability || row.availabilty || row.available || null,
        level: row.level || row.skill_level || null,
    }
}

type State<T> = { data: T[]; loading: boolean; error: string | null }
function useQuery<T>(key: string, query: () => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): State<T> {
 const [state, setState] = useState<State<T>>({ data: [], loading: true, error: null })
 useEffect(() => {
     let mounted = true
     if (!supabase) { setState({ data: [], loading: false, error: 'Database is not configured.' }); return }
     let cancelled = false
     async function run() {
         const res = await query()
         if (mounted && !cancelled) setState({ data: res.data ?? [], loading: false, error: res.error?.message ?? null })
     }
     run()
     const unsub = subscribeRefresh(() => { setState(s => ({ ...s, loading: true })); run() })
     return () => { mounted = false; cancelled = true; unsub() }
 }, [key]); return state
}
const profilesQuery = async () => {
    const res = await supabase!.from('profiles').select('*').order('created_at', { ascending: false })
    if (res.error) return res as any
    const mapped = (res.data ?? []).map(mapProfileRow)
    return { data: mapped, error: res.error }
}
const servicesQuery = () => supabase!.from('services').select('*, profiles(*)').order('created_at', { ascending: false })
const swapsQuery = () => supabase!.from('skill_swaps').select('*, profiles(*)').order('created_at', { ascending: false })
const opportunitiesQuery = () => supabase!.from('opportunities').select('*').order('deadline', { ascending: true })
const useProfiles = () => useQuery<Profile>('profiles', profilesQuery)
const useServices = () => useQuery<Service>('services', servicesQuery)
const useSwaps = () => useQuery<SkillSwap>('swaps', swapsQuery)
const useOpportunities = () => useQuery<Opportunity>('opportunities', opportunitiesQuery)

const IconLogo = () => <div className="logo-mark"><span>P</span></div>
const Badge = () => <span className="verified"><BadgeCheck size={15} /> PGC Verified</span>
function Avatar({ profile, large = false }: { profile?: Profile; large?: boolean }) { const initials = (profile?.full_name ?? '?').split(' ').map(n => n[0]).slice(0, 2).join(''); return <div className={`avatar ${large ? 'avatar-lg' : ''}`}>{profile?.avatar_url ? <img src={profile.avatar_url} alt={profile.full_name} /> : initials}</div> }
function Layout({ children }: { children: ReactNode }) {
    const [open, setOpen] = useState(false)
    const nav = [['/talent', 'Explore Talent'], ['/services', 'Services Marketplace'], ['/skill-swaps', 'Skill Swaps'], ['/opportunities', 'Opportunities'], ['/about', 'About PGC PCTLS']]
    const { state, signOut } = useAuth()
    const user = state?.user ?? null
    const profile = state?.profile ?? null
    const userName = profile?.full_name ?? user?.email?.split('@')[0] ?? ''
    return <>
        <div className="topbar"><Building2 size={14} /> Punjab Group of Colleges <span>— Official Talent Network</span></div>
        <header>
            <Link to="/" className="brand"><IconLogo /><span>PCTLS <b>SkillBridge</b><small>A Punjab Group of Colleges Initiative</small></span></Link>
            <button className="menu-btn" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
            <nav className={open ? 'open' : ''}>{nav.map(([to, name]) => <NavLink key={to} to={to} onClick={() => setOpen(false)}>{name}</NavLink>)}</nav>
            <div className="header-actions">
                <Link to={state?.session ? "/dashboard" : "/login?redirectTo=/dashboard"} className="text-action">Post your work</Link>
                {user ? (
                    <>
                        <Link to={state?.session ? "/dashboard" : "/login?redirectTo=/dashboard"} className="btn btn-outline">Dashboard</Link>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div className="avatar">{(userName || 'U').slice(0,2).toUpperCase()}</div>
                            <span style={{ fontWeight: 700, color: '#0f2c59' }}>{userName}</span>
                            <button className="btn" onClick={() => void signOut()}>Logout</button>
                        </div>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="btn btn-outline">Sign in</Link>
                        <Link to="/register" className="btn">Join SkillBridge</Link>
                    </>
                )}
            </div>
        </header>
        {children}
        <footer><div className="footer-brand"><IconLogo /><div><b>PCTLS SkillBridge</b><p>Made for ambitious PGC students.</p></div></div><span>© {new Date().getFullYear()} Punjab Group of Colleges</span></footer>
    </>
}
function Empty({ title, copy }: { title: string; copy: string }) { return <div className="empty"><Sparkles /><h3>{title}</h3><p>{copy}</p></div> }
function PageHero({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) { return <section className="page-hero"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{copy}</p></section> }
function RequestModal({ context, onClose }: { context: string; onClose: () => void }) {
    const [message, setMessage] = useState('')
    const { state } = useAuth()
    const user = state?.user ?? null
    const { show } = useToast()
    const submit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!supabase) { show('error', 'Database is not configured.'); return }
        const f = new FormData(e.currentTarget)
        const payload: any = {
            sender_name: f.get('name'),
            organization: f.get('organization'),
            email: f.get('email'),
            phone: f.get('phone'),
            request_type: f.get('type'),
            budget: f.get('budget'),
            message: f.get('message'),
            context,
            status: 'pending',
        }
        if (user) payload.student_id = user.id
        let { error } = (await db.insertWithUser('opportunity_requests', payload, user?.id)) as any
        // If the insert failed because the remote schema cache is missing a column
        // (eg. 'budget'), retry without that key so form still works.
        if (error && /Could not find the|'schema cache'|could not find/i.test(error.message || '')) {
            const fallback = { ...payload }
            delete fallback.budget
            const res = await db.insertWithUser('opportunity_requests', fallback, user?.id) as any
            error = res.error
            if (!error) show('success', 'Request received. PCTLS will review it before forwarding it to the student.')
            else show('error', error.message)
        } else {
            if (error) show('error', error.message)
            else show('success', 'Request received. PCTLS will review it before forwarding it to the student.')
        }
    }
    return <div className="modal-backdrop"><div className="modal"><button className="close" onClick={onClose}><X /></button><span className="eyebrow">SAFE CONNECTION</span><h2>Start an opportunity</h2><p className="muted">For: {context}</p><form onSubmit={submit} className="form-grid"><input required name="name" placeholder="Your full name" /><input name="organization" placeholder="Organization / college" /><input required type="email" name="email" placeholder="Email address" /><input name="phone" placeholder="Phone number" /><select name="type"><option>Hire Service</option><option>Skill Swap</option><option>General Opportunity</option></select><input name="budget" placeholder="Budget (optional)" /><textarea required name="message" placeholder="Tell us what you have in mind" /><button className="btn"><Send size={16} /> Send for review</button></form><div className="privacy"><ShieldCheck size={18} /><span><b>Privacy guard:</b> Student phone numbers remain hidden and requests are vetted by PCTLS administrators.</span></div></div></div>
}

function Home() { const profiles = useProfiles(), services = useServices(), swaps = useSwaps(); const [text, setText] = useState(''); const navigate = useNavigate(); const featured = profiles.data.filter(x => x.featured || x.verified).slice(0, 4); const campuses = new Set(profiles.data.map(x => x.campus).filter(Boolean)).size; return <main><section className="hero"><div className="hero-copy"><span className="eyebrow">THE PGC STUDENT TALENT NETWORK</span><h1>Your skill has a place to <em>grow.</em></h1><p>Meet verified PGC talent, launch a micro-service, or exchange the skill you have for the skill you want.</p><form className="hero-search" onSubmit={e => { e.preventDefault(); navigate(`/talent?q=${encodeURIComponent(text)}`) }}><Search size={20} /><input value={text} onChange={e => setText(e.target.value)} placeholder="Search a student, skill, or tool…" /><button><ArrowRight /></button></form><div className="hero-actions"><Link className="btn" to="/talent">Browse verified talent <ArrowRight size={16} /></Link><Link className="btn btn-light" to="/skill-swaps"><HeartHandshake size={16} /> Explore skill swaps</Link></div></div></section><section className="stats"><Stat value={profiles.loading ? '—' : String(profiles.data.filter(p => p.verified).length)} label="Verified students" /><Stat value={profiles.loading ? '—' : String(campuses)} label="PGC campuses connected" /><Stat value={services.loading ? '—' : String(services.data.length)} label="Active services" /><Stat value={swaps.loading ? '—' : String(swaps.data.length)} label="Active skill swaps" /></section><section className="section"><div className="section-intro"><div><span className="eyebrow">STUDENT SPOTLIGHT</span><h2>People making things happen.</h2></div><Link to="/talent" className="arrow-link">View the directory <ChevronRight /></Link></div>{profiles.error ? <Empty title="Talent directory unavailable" copy={profiles.error} /> : featured.length ? <div className="talent-grid">{featured.map(p => <TalentCard profile={p} key={p.id} />)}</div> : <Empty title="No featured students yet" copy="Verified student work will appear here after PCTLS review." />}</section><Pillars /></main> }
function Stat({ value, label }: { value: string; label: string }) { return <div><b>{value}</b><span>{label}</span></div> }
function Pillars() { return <section className="pillars"><Pillar icon={<ShieldCheck />} title="Verified proof of work" copy="A professional home for projects, credentials and the work you’re proud of." /><Pillar icon={<CircleDollarSign />} title="Monetized freelance services" copy="Turn an in-demand skill into an accessible student-led service." /><Pillar icon={<HeartHandshake />} title="Peer-to-peer skill swapping" copy="Trade knowledge directly with fellow students, without a price tag." /></section> }
function Pillar({ icon, title, copy }: { icon: ReactNode; title: string; copy: string }) { return <article><i>{icon}</i><h3>{title}</h3><p>{copy}</p></article> }
function TalentCard({ profile }: { profile: Profile }) { return <Link to={`/talent/${profile.id}`} className="talent-card"><div className="card-top"><Avatar profile={profile} />{profile.verified && <Badge />}</div><h3>{profile.full_name}</h3><span className="campus">{profile.campus || 'PGC campus not set'}</span><p>{profile.headline || profile.bio || 'No public bio provided yet.'}</p><div className="pills">{(profile.skills || []).slice(0, 3).map(s => <span key={s}>{s}</span>)}</div><span className="card-cta">View profile <ArrowRight size={15} /></span></Link> }

function Talent() { const [search, setSearch] = useState(new URLSearchParams(location.search).get('q') ?? ''); const [campus, setCampus] = useState(''); const [level, setLevel] = useState(''); const [available, setAvailable] = useState(''); const [verified, setVerified] = useState(false); const allProfiles = useProfiles(); const queryKey = `talent:${search}:${campus}:${level}:${available}:${verified}`
 const results = useQuery<Profile>(queryKey, () => { let q = supabase!.from('profiles').select('*').order('created_at', { ascending: false }); if (search.trim()) { const raw = search.trim().replace(/[(),{}]/g, ' ').slice(0, 80); const term = `%${raw}%`; q = q.or(`full_name.ilike.${term},headline.ilike.${term},bio.ilike.${term},skills.cs.{${raw}}`) }; if (campus) q = q.eq('campus', campus); if (level) q = q.eq('level', level); if (available) q = q.eq('availability', available); if (verified) q = q.eq('verified', true); return q })
 const campuses = [...new Set(allProfiles.data.map(x => x.campus).filter(Boolean))].sort(); const exactSkillMatches = results.data.filter(p => !search.trim() || `${p.full_name} ${p.headline ?? ''} ${p.bio ?? ''} ${(p.skills || []).join(' ')}`.toLowerCase().includes(search.toLowerCase()))
 return <main><PageHero eyebrow="PGC TALENT DIRECTORY" title="Find the right student talent." copy="Search a growing, privacy-protected directory of PGC students ready to collaborate." /><section className="directory section"><aside className="filters"><b>Refine results</b><label>Search<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Name, skill, tool" /></label><label>PGC campus<select value={campus} onChange={e => setCampus(e.target.value)}><option value="">All PGC campuses</option>{campuses.map(x => <option key={x}>{x}</option>)}</select></label><label>Skill level<select value={level} onChange={e => setLevel(e.target.value)}><option value="">All levels</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label><label>Availability<select value={available} onChange={e => setAvailable(e.target.value)}><option value="">Any availability</option><option>Available</option><option>Busy</option></select></label><label className="toggle"><input type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} /> PGC Verified only</label></aside><div className="results"><div className="results-head"><span>{results.loading ? 'Loading talent…' : `${exactSkillMatches.length} students found`}</span><span className="muted">Private by design</span></div>{results.error ? <Empty title="Talent directory unavailable" copy={results.error} /> : exactSkillMatches.length ? <div className="talent-grid">{exactSkillMatches.map(p => <TalentCard profile={p} key={p.id} />)}</div> : <Empty title={allProfiles.data.length ? 'No talent matches yet' : 'No students registered yet'} copy={allProfiles.data.length ? 'Try clearing a filter or searching for a broader skill.' : 'Approved student profiles will appear here when available.'} />}</div></section></main> }
function ProfilePage() { const { id } = useParams(); const [profile, setProfile] = useState<Profile | null>(null); const [loading, setLoading] = useState(true); const [tab, setTab] = useState('Portfolio'); const [modal, setModal] = useState(false); const portfolio = useQuery<{ id: string; title: string; description?: string; role?: string; tools?: string[]; live_url?: string }>(`portfolio:${id}`, () => supabase!.from('portfolio_items').select('*').eq('profile_id', id!)); const services = useServices(); const swaps = useSwaps()
 useEffect(() => { if (!supabase || !id) { setLoading(false); return }; supabase.from('profiles').select('*').eq('id', id).maybeSingle().then(({ data }) => { setProfile(data as Profile | null); setLoading(false) }) }, [id])
 if (loading) return <main className="section"><Empty title="Loading profile…" copy="" /></main>; if (!profile) return <main className="section"><Empty title="Profile unavailable" copy="This profile may be private or still under moderation." /></main>; const personalServices = services.data.filter(s => s.profile_id === profile.id); const personalSwaps = swaps.data.filter(s => s.profile_id === profile.id)
 return <main><section className="profile-hero"><div className="section"><div className="profile-main"><Avatar profile={profile} large /><div><span className="campus">{profile.campus}</span><h1>{profile.full_name}</h1>{profile.verified && <Badge />}<p>{profile.bio || profile.headline || 'No biography has been added yet.'}</p><div className="pills">{(profile.skills || []).map(s => <span key={s}>{s}</span>)}</div></div><button className="btn" onClick={() => setModal(true)}>Start an inquiry <Send size={16} /></button></div></div></section><section className="section"><div className="tabs">{['Portfolio', 'Services', 'Skill swaps', 'Badges'].map(x => <button className={tab === x ? 'active' : ''} key={x} onClick={() => setTab(x)}>{x}</button>)}</div>{tab === 'Portfolio' && (portfolio.data.length ? <div className="portfolio-grid">{portfolio.data.map(p => <article className="project" key={p.id}><div className="project-image"><BriefcaseBusiness /></div><span className="campus">PROOF OF WORK</span><h3>{p.title}</h3><p>{p.role}</p><div className="pills">{(p.tools || []).map(t => <span key={t}>{t}</span>)}</div>{p.live_url && <a className="arrow-link" href={p.live_url} target="_blank" rel="noreferrer">View project <ArrowRight /></a>}</article>)}</div> : <Empty title="No approved portfolio work yet" copy="This student has not published portfolio work." />)}{tab === 'Services' && (personalServices.length ? <div className="service-list">{personalServices.map(s => <ServiceRow service={s} key={s.id} onRequest={() => setModal(true)} />)}</div> : <Empty title="No services listed" copy="This student has not published services yet." />)}{tab === 'Skill swaps' && (personalSwaps.length ? <div className="swap-grid">{personalSwaps.map(s => <SwapCard swap={s} key={s.id} onRequest={() => setModal(true)} />)}</div> : <Empty title="No active swaps" copy="This student has no active skill swap listing." />)}{tab === 'Badges' && <div className="achievement"><BadgeCheck /><div><h3>{profile.verified ? 'PGC / PCTLS Verified Talent' : 'No verified badges yet'}</h3><p>{profile.verified ? 'Profile and proof of work reviewed by the PCTLS administrator team.' : 'Badges are shown once awarded by PCTLS.'}</p></div></div>}</section>{modal && <RequestModal context={`Inquiry for ${profile.full_name}`} onClose={() => setModal(false)} />}</main> }
function ServiceRow({ service, onRequest }: { service: Service; onRequest: () => void }) { return <article className="service-row"><div className="service-icon"><BriefcaseBusiness /></div><div><span className="campus">{service.category || 'Service'}</span><h3>{service.title}</h3><p>{service.description || 'No description provided.'}</p><small>{(service as any).delivery_time_days ? `${(service as any).delivery_time_days}-day delivery` : 'Timeline on request'}</small></div><div className="service-price"><b>{service.price_label || (service.price ? `PKR ${service.price.toLocaleString()}` : 'Negotiable')}</b><button className="btn btn-small" onClick={onRequest}>Hire student</button></div></article> }
function Services() { const state = useServices(); const [category, setCategory] = useState(''); const [modal, setModal] = useState<string | null>(null); const categories = [...new Set(state.data.map(s => s.category).filter(Boolean))]; const data = state.data.filter(s => !category || s.category === category); return <main><PageHero eyebrow="STUDENT MICRO-SERVICES" title="Small teams. Serious work." copy="Hire motivated PGC student talent for focused, transparent deliverables." /><section className="directory section"><aside className="filters"><b>Filter services</b><label>Category<select value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{categories.map(x => <option key={x}>{x}</option>)}</select></label></aside><div className="results">{state.error ? <Empty title="Services unavailable" copy={state.error} /> : data.length ? <div className="service-list">{data.map(s => <ServiceRow service={s} key={s.id} onRequest={() => setModal(s.title)} />)}</div> : <Empty title="No services available yet" copy="Approved student services will appear here." />}</div></section>{modal && <RequestModal context={modal} onClose={() => setModal(null)} />}</main> }

function SwapCard({ swap, onRequest }: { swap: SkillSwap; onRequest: () => void }) { return <article className="swap-card"><div className="card-top"><Avatar profile={swap.profiles} />{swap.profiles?.verified && <Badge />}</div><h3>{swap.profiles?.full_name || 'PGC student'}</h3><p>{swap.description || 'No exchange description provided.'}</p><div className="trade"><div><small>OFFERS</small><b>{swap.offered_skill}</b></div><ArrowRight /><div><small>WANTS</small><b>{swap.wanted_skill}</b></div></div><button className="btn btn-small" onClick={onRequest}>Propose a swap</button></article> }
function Swaps() { const state = useSwaps(); const [filter, setFilter] = useState(''); const [modal, setModal] = useState(false); const data = state.data.filter(s => !filter || `${s.offered_skill} ${s.wanted_skill}`.toLowerCase().includes(filter.toLowerCase())); return <main><PageHero eyebrow="PEER LEARNING EXCHANGE" title="Trade what you know." copy="Skill swaps are a direct, student-first way to learn together — no money required." /><section className="section"><div className="swap-toolbar"><Search size={18} /><input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Filter by skill offered or sought" /></div>{state.error ? <Empty title="Skill swaps unavailable" copy={state.error} /> : data.length ? <div className="swap-grid">{data.map(s => <SwapCard swap={s} key={s.id} onRequest={() => setModal(true)} />)}</div> : <Empty title="No active skill swaps yet" copy="Students' active exchanges will appear here." />}</section>{modal && <RequestModal context="Proposed peer skill swap" onClose={() => setModal(false)} />}</main> }
function Opportunities() { const state = useOpportunities(); const [modal, setModal] = useState<string | null>(null); return <main><PageHero eyebrow="OPEN CALLS" title="The next door is open." copy="Internships, internal PGC projects, competitions and meaningful industry work." /><section className="section opportunities">{state.error ? <Empty title="Opportunities unavailable" copy={state.error} /> : state.data.length ? state.data.map(o => <article className="opportunity" key={o.id}><div><span className="op-tag">{o.type || 'Opportunity'}</span><h2>{o.title}</h2><p className="muted">{o.organization}</p><p>{o.description}</p></div><div className="op-meta"><span><b>Deadline</b>{o.deadline || 'Rolling'}</span><span><b>Structure</b>{o.compensation || 'Details on request'}</span><span><b>Eligibility</b>{o.eligibility || 'PGC students'}</span><button className="btn btn-small" onClick={() => setModal(o.title)}>Apply / enquire</button></div></article>) : <Empty title="No opportunities posted yet" copy="Published PGC opportunities will appear here." />}</section>{modal && <RequestModal context={`Opportunity: ${modal}`} onClose={() => setModal(null)} />}</main> }
/* Dashboard implementation is defined below (with session checks) */
function Dashboard() {
    const navigate = useNavigate()
    const { state } = useAuth()
    const loading = state?.isLoading ?? true
    const user = state?.user ?? null
    if (loading) return <main className="section"><Empty title="Checking session…" copy="" /></main>
    if (!state?.session) return <Navigate to="/login" replace />
    const { search } = useLocation()
    const qs = new URLSearchParams(search)
    const initialTab = qs.get('tab') ?? 'overview'
    const [tab, setTab] = useState(initialTab)
    const [showPortfolio, setShowPortfolio] = useState(initialTab === 'portfolio')
    const [showService, setShowService] = useState(initialTab === 'services')
    const [showSwap, setShowSwap] = useState(initialTab === 'swaps')

    // Modals: forms share pattern — validate, insertWithUser, show message, reload
    function PortfolioModal({ open, onClose }: { open: boolean; onClose: () => void }) {
        const [loading, setLoading] = useState(false)
        const [message, setMessage] = useState<string | null>(null)
        const { show } = useToast()
        if (!open) return null
        const submit = async (e: FormEvent<HTMLFormElement>) => {
            e.preventDefault()
            if (!state?.user) { show('error', 'You must be signed in to publish.'); return }
            const f = new FormData(e.currentTarget)
            const title = String(f.get('title') || '').trim()
            if (!title) { show('error', 'Title is required'); return }
            const payload: any = {
                title,
                description: String(f.get('description') || '').trim() || null,
                role: String(f.get('role') || '').trim() || null,
                category: String(f.get('category') || '').trim() || null,
                tools: String(f.get('tools') || '').split(',').map(s => s.trim()).filter(Boolean),
                media_urls: String(f.get('media') || '').split(',').map(s => s.trim()).filter(Boolean),
                live_url: String(f.get('live_url') || '').trim() || null,
                github_url: String(f.get('github_url') || '').trim() || null,
            }
            setLoading(true)
            const res: any = await db.insertWithUser('portfolio_items', payload, state.user.id)
            setLoading(false)
            if (res?.error) show('error', res.error.message || 'Insert failed')
            else { show('success', 'Portfolio item submitted for review.'); setTimeout(() => { onClose(); triggerRefresh() }, 900) }
        }
        return <div className="modal-backdrop"><div className="modal"><button className="close" onClick={onClose}><X /></button><h2>Add portfolio item</h2><form onSubmit={submit} className="form-grid"><input name="title" placeholder="Project title" required /><input name="role" placeholder="Role (e.g. Designer)" /><input name="category" placeholder="Category" /><input name="tools" placeholder="Tools (comma separated)" /><input name="media" placeholder="Media URLs (comma separated)" /><input name="live_url" placeholder="Live URL" /><input name="github_url" placeholder="GitHub URL" /><textarea name="description" placeholder="Description" /></form><div style={{ marginTop: 12 }}><button className="btn" onClick={() => document.querySelector('.modal form')?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))} disabled={loading}>{loading ? 'Saving…' : 'Submit for review'}</button>{message && <p className="form-message">{message}</p>}</div></div></div>
    }

    function ServiceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
        const [loading, setLoading] = useState(false)
        const [message, setMessage] = useState<string | null>(null)
        const { show } = useToast()
        if (!open) return null
        const submit = async (e: FormEvent<HTMLFormElement>) => {
            e.preventDefault()
            if (!state?.user) { show('error', 'You must be signed in to publish.'); return }
            const f = new FormData(e.currentTarget)
            const title = String(f.get('title') || '').trim()
            const price = Number(f.get('price') || 0)
            if (!title) { show('error', 'Title is required'); return }
            const payload: any = {
                title,
                description: String(f.get('description') || '').trim() || null,
                category: String(f.get('category') || '').trim() || null,
                price: isNaN(price) ? null : price,
                delivery_time_days: Number(f.get('delivery_time_days') || null) || null,
                cover_image_url: String(f.get('cover_image_url') || '').trim() || null,
            }
            setLoading(true)
            const res: any = await db.insertWithUser('services', payload, state.user.id)
            setLoading(false)
            if (res?.error) show('error', res.error.message || 'Insert failed')
            else { show('success', 'Service submitted for review.'); setTimeout(() => { onClose(); triggerRefresh() }, 900) }
        }
        return <div className="modal-backdrop"><div className="modal"><button className="close" onClick={onClose}><X /></button><h2>Add monetized service</h2><form onSubmit={submit} className="form-grid"><input name="title" placeholder="Service title" required /><input name="category" placeholder="Category" /><input name="price" placeholder="Price (PKR)" type="number" /><input name="delivery_time_days" placeholder="Delivery time (days)" type="number" /><input name="cover_image_url" placeholder="Cover image URL" /><textarea name="description" placeholder="Description" /></form><div style={{ marginTop: 12 }}><button className="btn" onClick={() => document.querySelector('.modal form')?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))} disabled={loading}>{loading ? 'Saving…' : 'Submit for review'}</button>{message && <p className="form-message">{message}</p>}</div></div></div>
    }

    function SwapModal({ open, onClose }: { open: boolean; onClose: () => void }) {
        const [loading, setLoading] = useState(false)
        const [message, setMessage] = useState<string | null>(null)
        const { show } = useToast()
        if (!open) return null
        const submit = async (e: FormEvent<HTMLFormElement>) => {
            e.preventDefault()
            if (!state?.user) { show('error', 'You must be signed in to publish.'); return }
            const f = new FormData(e.currentTarget)
            const offered = String(f.get('offered') || '').trim()
            const wanted = String(f.get('wanted') || '').trim()
            if (!offered || !wanted) { show('error', 'Both offered and wanted skills are required'); return }
            const payload: any = { offered_skill: offered, wanted_skill: wanted, description: String(f.get('description') || '').trim() || null }
            setLoading(true)
            const res: any = await db.insertWithUser('skill_swaps', payload, state.user.id)
            setLoading(false)
            if (res?.error) show('error', res.error.message || 'Insert failed')
            else { show('success', 'Skill swap submitted for review.'); setTimeout(() => { onClose(); triggerRefresh() }, 900) }
        }
        return <div className="modal-backdrop"><div className="modal"><button className="close" onClick={onClose}><X /></button><h2>Propose a skill swap</h2><form onSubmit={submit} className="form-grid"><input name="offered" placeholder="Offered skill" required /><input name="wanted" placeholder="Wanted skill" required /><textarea name="description" placeholder="Description" /></form><div style={{ marginTop: 12 }}><button className="btn" onClick={() => document.querySelector('.modal form')?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))} disabled={loading}>{loading ? 'Saving…' : 'Submit for review'}</button>{message && <p className="form-message">{message}</p>}</div></div></div>
    }

    return <main className="section app-shell"><aside className="app-nav"><IconLogo /><b>My SkillBridge</b><Link className="active" to="/dashboard"><LayoutDashboard /> Overview</Link><Link to="/services"><BriefcaseBusiness /> My services</Link><Link to="/skill-swaps"><HeartHandshake /> Skill swaps</Link></aside><section className="dash-content"><span className="eyebrow">STUDENT DASHBOARD</span><h1>Your professional home.</h1><p className="muted">Manage your live profile, portfolio, services and requests.</p><div className="dashboard-panels"><article><h2>Manage your profile</h2><p>Your public details and proof of work are moderated before publication.</p><Link className="btn" to={`/talent/${user?.id ?? ''}`}>View my profile <ArrowRight size={15} /></Link></article><article><h2>Publish your work</h2><p>Add a portfolio item, service, or skill swap — they appear on your profile after moderation.</p><div className="action-row"><button className="btn btn-outline" onClick={() => setShowPortfolio(true)}>Add portfolio</button><button className="btn" onClick={() => setShowService(true)}>Add service</button><button className="btn btn-light" onClick={() => setShowSwap(true)}>Propose swap</button></div></article></div></section>{showPortfolio && <PortfolioModal open={showPortfolio} onClose={() => setShowPortfolio(false)} />}{showService && <ServiceModal open={showService} onClose={() => setShowService(false)} />}{showSwap && <SwapModal open={showSwap} onClose={() => setShowSwap(false)} />}</main>
}
/* Admin implementation is defined below (with session checks) */
function Admin() {
    const navigate = useNavigate()
    const { state } = useAuth()
    const loading = state?.isLoading ?? true
    if (loading) return <main className="section"><Empty title="Checking session…" copy="" /></main>
    if (!state?.session) return <Navigate to="/login" replace />

    return <main className="section app-shell"><aside className="app-nav"><IconLogo /><b>PCTLS Moderation</b><span className="muted">Authorized staff only</span></aside><section className="dash-content"><span className="eyebrow">ADMIN CONSOLE</span><h1>Live moderation workspace.</h1><p className="muted">Use an authorized PCTLS account to review live profiles, portfolio items, services, and requests.</p><Empty title="Authentication required" copy="Admin moderation is intentionally not populated with demonstration records." /></section></main>
}
async function ensureProfile(user: { id: string; email?: string; user_metadata?: Record<string, unknown> }) {
    if (!supabase) return 'Database is not configured.'
    const meta = user.user_metadata ?? {}
    const fullName = String(meta.full_name || user.email?.split('@')[0] || 'PGC Student')
    const campus = String(meta.campus || '')

    // Upsert fields that match the live DB schema (be permissive)
    const payload: any = {
        id: user.id,
        full_name: fullName,
        campus: campus || null,
        profile_picture_url: meta.profile_picture_url || null,
        bio: meta.bio || null,
        primary_skills: Array.isArray(meta.primary_skills) ? meta.primary_skills : [],
        secondary_skills: Array.isArray(meta.secondary_skills) ? meta.secondary_skills : [],
        tools: Array.isArray(meta.tools) ? meta.tools : [],
        skill_level: meta.skill_level || null,
        availability: meta.availability || 'available',
        is_verified: false,
        is_featured: false,
        is_active: true,
        role: 'student',
    }

    // Sanitize to ensure admin-only fields cannot be changed by client-side code
    delete (payload as any).is_verified
    delete (payload as any).is_featured
    delete (payload as any).role
    delete (payload as any).status

    const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id', ignoreDuplicates: true })
    return error?.message ?? null
}

function Auth2({ register = false }: { register?: boolean }) {
    const [message, setMessage] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    const submit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!supabase) return setMessage('Database is not configured.')
        setLoading(true)
        setMessage('')

        const f = new FormData(e.currentTarget)
        const email = String(f.get('email'))
        const password = String(f.get('password'))

        const result = register
            ? await supabase.auth.signUp({ email, password, options: { data: { full_name: String(f.get('full_name')), campus: String(f.get('campus')) } } })
            : await supabase.auth.signInWithPassword({ email, password })

        if (result.error) { setLoading(false); setMessage(result.error.message); return }
        if (!result.data.user) { setLoading(false); setMessage('No account was created. Please try again.'); return }
        if (!result.data.session) { setLoading(false); setMessage('Account created. Please confirm your email, then sign in.'); return }

        // Ensure client session for RLS
        try {
            await supabase.auth.setSession({ access_token: (result.data.session as any).access_token, refresh_token: (result.data.session as any).refresh_token } as any)
        } catch (e) {}

        // Rely on the server-side trigger to create the profile record.
        setLoading(false)
        navigate('/dashboard', { replace: true })
    }

    return (
        <main className="auth-page">
            <div className="auth-card">
                <Link to="/" className="brand"><IconLogo /><span>PCTLS <b>SkillBridge</b></span></Link>
                <span className="eyebrow">PGC STUDENT NETWORK</span>
                <h1>{register ? 'Build your professional home.' : 'Welcome back.'}</h1>
                <p>{register ? 'Create a profile and connect your work to opportunities.' : 'Sign in to manage your profile, work and requests.'}</p>
                <form onSubmit={submit}>
                    {register && <><input required name="full_name" placeholder="Full name" /><input required name="campus" placeholder="PGC campus" /></>}
                    <input required name="email" type="email" placeholder="PGC email address" />
                    <input required name="password" type="password" minLength={6} placeholder="Password" />
                    <button className="btn">{loading ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></button>
                </form>
                {message && <p className="form-message">{message}</p>}
                <p>{register ? null : <>New to SkillBridge? <Link to="/register">Create an account</Link></>}</p>
            </div>
        </main>
    )
}
function Auth({ register = false }: { register?: boolean }) { const [message, setMessage] = useState(''); const [loading, setLoading] = useState(false); const navigate = useNavigate(); const submit = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (!supabase) return setMessage('Database is not configured.'); setLoading(true); setMessage(''); const f = new FormData(e.currentTarget); const email = String(f.get('email')), password = String(f.get('password')); const result = register ? await supabase.auth.signUp({ email, password, options: { data: { full_name: String(f.get('full_name')), campus: String(f.get('campus')) } } }) : await supabase.auth.signInWithPassword({ email, password }); if (result.error) { setLoading(false); setMessage(result.error.message); return }; if (!result.data.user) { setLoading(false); setMessage('No account was created. Please try again.'); return }; if (!result.data.session) { setLoading(false); setMessage('Account created. Please confirm your email, then sign in.'); return }; const profileError = await ensureProfile(result.data.user); setLoading(false); if (profileError) { setMessage(`Signed in, but we could not create your profile: ${profileError}`); return }; navigate('/dashboard', { replace: true }) }; return <main className="auth-page"><div className="auth-card"><Link to="/" className="brand"><IconLogo /><span>PCTLS <b>SkillBridge</b></span></Link><span className="eyebrow">PGC STUDENT NETWORK</span><h1>{register ? 'Build your professional home.' : 'Welcome back.'}</h1><p>{register ? 'Create a profile and connect your work to opportunities.' : 'Sign in to manage your profile, work and requests.'}</p><form onSubmit={submit}>{register && <><input required name="full_name" placeholder="Full name" /><input required name="campus" placeholder="PGC campus" /></>}<input required name="email" type="email" placeholder="PGC email address" /><input required name="password" type="password" minLength={6} placeholder="Password" /><button className="btn" disabled={loading}>{loading ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></button></form>{message && <p className="form-message">{message}</p>}<p>{register ? 'Already on SkillBridge?' : 'New to SkillBridge?'} <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p></div></main> }
function About() { return <main><PageHero eyebrow="A PUNJAB GROUP OF COLLEGES INITIATIVE" title="A stronger bridge from learning to doing." copy="PCTLS SkillBridge helps PGC students present real proof of work, find small paid projects and grow through their peers." /><section className="section about"><article><h2>Built around student momentum.</h2><p>We believe talent grows faster when it is visible, trusted and connected to meaningful work. SkillBridge is the shared professional layer for the PGC student community.</p></article><article className="about-card"><Building2 /><h3>Punjab Group of Colleges</h3><p>Official talent network for PGC campuses.</p><Badge /></article></section></main> }
function App() {
    return (
        <Layout>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/talent" element={<Talent />} />
                <Route path="/talent/:id" element={<ProfilePage />} />
                <Route path="/services" element={<Services />} />
                <Route path="/skill-swaps" element={<Swaps />} />
                <Route path="/opportunities" element={<Opportunities />} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/admin" element={<ProtectedRoute adminOnly><AdminConsole /></ProtectedRoute>} />
                <Route path="/login" element={<Auth2 />} />
                <Route path="/register" element={<Auth2 register />} />
                <Route path="/about" element={<About />} />
                <Route path="*" element={<Home />} />
            </Routes>
        </Layout>
    )
}
export default App
