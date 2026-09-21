import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  Check,
  ChevronRight,
  CircleDollarSign,
  HeartHandshake,
  LayoutDashboard,
  Menu,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { supabase } from './lib/supabase'
import db from './lib/db'
import type { Opportunity, Profile, Service, SkillSwap } from './types'

// Removed demo data per NO MOCK DATA policy.

// demo services removed

// demo swaps removed

// demo opportunities removed

async function getProfiles(): Promise<Profile[]> {
  if (!supabase) return []

  try {
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
    if (error || !data) return []
    return data as Profile[]
  } catch {
    return []
  }
}

async function getServices(): Promise<Service[]> {
  if (!supabase) return []

  try {
    const { data, error } = await supabase.from('services').select('*, profiles(*)').order('created_at', { ascending: false })
    if (error || !data) return []
    return data as Service[]
  } catch {
    return []
  }
}

async function getSwaps(): Promise<SkillSwap[]> {
  if (!supabase) return []

  try {
    const { data, error } = await supabase.from('skill_swaps').select('*, profiles(*)').order('created_at', { ascending: false })
    if (error || !data) return []
    return data as SkillSwap[]
  } catch {
    return []
  }
}

async function getOpportunities(): Promise<Opportunity[]> {
  if (!supabase) return []

  try {
    const { data, error } = await supabase.from('opportunities').select('*').order('deadline', { ascending: true })
    if (error || !data) return []
    return data as Opportunity[]
  } catch {
    return []
  }
}

function useCollection<T>(key: string, loader: () => Promise<T[]>, fallback: T[]) {
  const [state, setState] = useState({ data: fallback, loading: true, error: null as string | null })

  useEffect(() => {
    let mounted = true

    loader()
      .then((items) => {
        if (!mounted) return
        setState({ data: items.length ? items : fallback, loading: false, error: null })
      })
      .catch((error) => {
        if (!mounted) return
        setState({
          data: fallback,
          loading: false,
          error: error instanceof Error ? error.message : 'Unable to load data right now.',
        })
      })

    return () => {
      mounted = false
    }
  }, [key])

  return state
}

const useProfiles = () => useCollection('profiles', getProfiles, [])
const useServices = () => useCollection('services', getServices, [])
const useSwaps = () => useCollection('swaps', getSwaps, [])
const useOpportunities = () => useCollection('opportunities', getOpportunities, [])

const IconLogo = () => (
  <div className="logo-mark">
    <span>P</span>
  </div>
)

const Badge = () => (
  <span className="verified">
    <BadgeCheck size={15} /> PGC Verified
  </span>
)

function Avatar({ profile, large = false }: { profile?: Profile; large?: boolean }) {
  const initials = (profile?.full_name ?? '?')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')

  return (
    <div className={`avatar ${large ? 'avatar-lg' : ''}`}>
      {profile?.avatar_url ? <img src={profile.avatar_url} alt={profile.full_name} /> : initials}
    </div>
  )
}

function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const nav = [
    ['/talent', 'Explore Talent'],
    ['/services', 'Services Marketplace'],
    ['/skill-swaps', 'Skill Swaps'],
    ['/opportunities', 'Opportunities'],
    ['/about', 'About PGC PCTLS'],
  ]

  return (
    <>
      <div className="topbar">
        <Building2 size={14} />
        <span>Punjab Group of Colleges</span>
        <span className="topbar-sub">— Official Talent Network</span>
      </div>

      <header>
        <Link to="/" className="brand">
          <IconLogo />
          <span>
            PCTLS <b>SkillBridge</b>
            <small>A Punjab Group of Colleges Initiative</small>
          </span>
        </Link>

        <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Toggle navigation">
          {open ? <X /> : <Menu />}
        </button>

        <nav className={open ? 'open' : ''}>
          {nav.map(([to, label]) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <Link to="/dashboard" className="text-action">
            Post your work
          </Link>
          <Link to="/login" className="btn btn-outline">
            Sign in
          </Link>
          <Link to="/register" className="btn">
            Join SkillBridge
          </Link>
        </div>
      </header>

      {children}

      <footer>
        <div className="footer-brand">
          <IconLogo />
          <div>
            <b>PCTLS SkillBridge</b>
            <p>Made for ambitious PGC students.</p>
          </div>
        </div>
        <span>© {new Date().getFullYear()} Punjab Group of Colleges</span>
      </footer>
    </>
  )
}

function Empty({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="empty">
      <Sparkles />
      <h3>{title}</h3>
      <p>{copy}</p>
    </div>
  )
}

function PageHero({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return (
    <section className="page-hero">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{copy}</p>
    </section>
  )
}

function RequestModal({ context, onClose }: { context: string; onClose: () => void }) {
  const [message, setMessage] = useState('')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const form = new FormData(event.currentTarget)
    const payload = {
      sender_name: String(form.get('name') ?? ''),
      organization: String(form.get('organization') ?? ''),
      email: String(form.get('email') ?? ''),
      phone: String(form.get('phone') ?? ''),
      request_type: String(form.get('type') ?? 'General Opportunity'),
      budget: String(form.get('budget') ?? ''),
      message: String(form.get('message') ?? ''),
      context,
      status: 'pending',
    }

    if (!supabase) {
      setMessage('Demo request saved. Connect Supabase to make this live in production.')
      return
    }

    // Ensure admin-only fields cannot be submitted from the client
    delete (payload as any).is_verified
    delete (payload as any).is_featured
    delete (payload as any).role
    delete (payload as any).status
    const { error } = await db.insertWithUser('opportunity_requests', payload)
    if (error) setMessage(error.message)
    else setMessage('Request received. PCTLS will review it before forwarding it to the student.')
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <button className="close" onClick={onClose} aria-label="Close form">
          <X />
        </button>
        <span className="eyebrow">SAFE CONNECTION</span>
        <h2>Start an opportunity</h2>
        <p className="muted">For: {context}</p>

        <form onSubmit={submit} className="form-grid">
          <input required name="name" placeholder="Your full name" />
          <input name="organization" placeholder="Organization / college" />
          <input required type="email" name="email" placeholder="Email address" />
          <input name="phone" placeholder="Phone number" />
          <select name="type">
            <option>Hire Service</option>
            <option>Skill Swap</option>
            <option>General Opportunity</option>
          </select>
          <input name="budget" placeholder="Budget (optional)" />
          <textarea required name="message" placeholder="Tell us what you have in mind" />
          <button className="btn" type="submit">
            <Send size={16} /> Send for review
          </button>
        </form>

        {message && <p className="form-message">{message}</p>}

        <div className="privacy">
          <ShieldCheck size={18} />
          <span>
            <b>Privacy guard:</b> Student phone numbers remain hidden and requests are vetted by PCTLS administrators.
          </span>
        </div>
      </div>
    </div>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  )
}

function Pillar({ icon, title, copy }: { icon: ReactNode; title: string; copy: string }) {
  return (
    <article>
      <i>{icon}</i>
      <h3>{title}</h3>
      <p>{copy}</p>
    </article>
  )
}

function Pillars() {
  return (
    <section className="pillars">
      <Pillar icon={<ShieldCheck />} title="Verified proof of work" copy="A professional home for projects, credentials and the work you’re proud of." />
      <Pillar icon={<CircleDollarSign />} title="Monetized freelance services" copy="Turn an in-demand skill into an accessible student-led service." />
      <Pillar icon={<HeartHandshake />} title="Peer-to-peer skill swapping" copy="Trade knowledge directly with fellow students, without a price tag." />
    </section>
  )
}

function TalentCard({ profile }: { profile: Profile }) {
  return (
    <Link to={`/talent/${profile.id}`} className="talent-card">
      <div className="card-top">
        <Avatar profile={profile} />
        {profile.verified && <Badge />}
      </div>
      <h3>{profile.full_name}</h3>
      <span className="campus">{profile.campus || 'PGC campus not set'}</span>
      <p>{profile.headline || profile.bio || 'No public bio provided yet.'}</p>
      <div className="pills">
        {(profile.skills || []).slice(0, 3).map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
      </div>
      <span className="card-cta">
        View profile <ArrowRight size={15} />
      </span>
    </Link>
  )
}

function Home() {
  const profiles = useProfiles()
  const services = useServices()
  const swaps = useSwaps()
  const [text, setText] = useState('')
  const navigate = useNavigate()

  const featured = profiles.data.filter((profile) => profile.featured || profile.verified).slice(0, 4)
  const campusCount = new Set(profiles.data.map((profile) => profile.campus).filter(Boolean)).size

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">THE PGC STUDENT TALENT NETWORK</span>
          <h1>
            Your skill has a place to <em>grow.</em>
          </h1>
          <p>
            Meet verified PGC talent, launch a micro-service, or exchange the skill you have for the skill you want.
          </p>

          <form
            className="hero-search"
            onSubmit={(event) => {
              event.preventDefault()
              navigate(`/talent?q=${encodeURIComponent(text)}`)
            }}
          >
            <Search size={20} />
            <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Search a student, skill, or tool…" />
            <button type="submit" aria-label="Search">
              <ArrowRight />
            </button>
          </form>

          <div className="hero-actions">
            <Link className="btn" to="/talent">
              Browse verified talent <ArrowRight size={16} />
            </Link>
            <Link className="btn btn-light" to="/skill-swaps">
              <HeartHandshake size={16} /> Explore skill swaps
            </Link>
          </div>
        </div>
      </section>

      <section className="stats">
        <Stat value={profiles.loading ? '—' : String(profiles.data.filter((profile) => profile.verified).length)} label="Verified students" />
        <Stat value={profiles.loading ? '—' : String(campusCount)} label="PGC campuses connected" />
        <Stat value={services.loading ? '—' : String(services.data.length)} label="Active services" />
        <Stat value={swaps.loading ? '—' : String(swaps.data.length)} label="Active skill swaps" />
      </section>

      <section className="section">
        <div className="section-intro">
          <div>
            <span className="eyebrow">STUDENT SPOTLIGHT</span>
            <h2>People making things happen.</h2>
          </div>
          <Link to="/talent" className="arrow-link">
            View the directory <ChevronRight />
          </Link>
        </div>

        {profiles.error ? (
          <Empty title="Talent directory unavailable" copy={profiles.error} />
        ) : featured.length ? (
          <div className="talent-grid">
            {featured.map((profile) => (
              <TalentCard profile={profile} key={profile.id} />
            ))}
          </div>
        ) : (
          <Empty title="No featured students yet" copy="Verified student work will appear here after PCTLS review." />
        )}
      </section>

      <Pillars />
    </main>
  )
}

function Talent() {
  const location = useLocation()
  const [search, setSearch] = useState(new URLSearchParams(location.search).get('q') ?? '')
  const [campus, setCampus] = useState('')
  const [level, setLevel] = useState('')
  const [available, setAvailable] = useState('')
  const [verifiedOnly, setVerifiedOnly] = useState(false)

  const allProfiles = useProfiles()
  const queryKey = `talent:${search}:${campus}:${level}:${available}:${verifiedOnly}`
  const results = useCollection<Profile>(queryKey, async () => {
    const base = allProfiles.data.filter((profile) => {
      if (campus && profile.campus !== campus) return false
      if (level && profile.level !== level) return false
      if (available && profile.availability !== available) return false
      if (verifiedOnly && !profile.verified) return false
      if (!search.trim()) return true

      const haystack = `${profile.full_name} ${profile.headline ?? ''} ${profile.bio ?? ''} ${(profile.skills ?? []).join(' ')}`.toLowerCase()
      return haystack.includes(search.trim().toLowerCase())
    })

    return base
  }, allProfiles.data)

  const campuses = [...new Set(allProfiles.data.map((profile) => profile.campus).filter(Boolean))].sort()
  const exactSkillMatches = results.data.filter((profile) => {
    if (!search.trim()) return true
    const haystack = `${profile.full_name} ${profile.headline ?? ''} ${profile.bio ?? ''} ${(profile.skills ?? []).join(' ')}`.toLowerCase()
    return haystack.includes(search.trim().toLowerCase())
  })

  return (
    <main>
      <PageHero
        eyebrow="PGC TALENT DIRECTORY"
        title="Find the right student talent."
        copy="Search a growing, privacy-protected directory of PGC students ready to collaborate."
      />

      <section className="directory section">
        <aside className="filters">
          <b>Refine results</b>

          <label>
            Search
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, skill, tool" />
          </label>

          <label>
            PGC campus
            <select value={campus} onChange={(event) => setCampus(event.target.value)}>
              <option value="">All PGC campuses</option>
              {campuses.map((camp) => (
                <option key={camp} value={camp}>
                  {camp}
                </option>
              ))}
            </select>
          </label>

          <label>
            Skill level
            <select value={level} onChange={(event) => setLevel(event.target.value)}>
              <option value="">All levels</option>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>

          <label>
            Availability
            <select value={available} onChange={(event) => setAvailable(event.target.value)}>
              <option value="">Any availability</option>
              <option>Available</option>
              <option>Busy</option>
            </select>
          </label>

          <label className="toggle">
            <input type="checkbox" checked={verifiedOnly} onChange={(event) => setVerifiedOnly(event.target.checked)} />
            PGC Verified only
          </label>
        </aside>

        <div className="results">
          <div className="results-head">
            <span>{results.loading ? 'Loading talent…' : `${exactSkillMatches.length} students found`}</span>
            <span className="muted">Private by design</span>
          </div>

          {results.error ? (
            <Empty title="Talent directory unavailable" copy={results.error} />
          ) : exactSkillMatches.length ? (
            <div className="talent-grid">
              {exactSkillMatches.map((profile) => (
                <TalentCard profile={profile} key={profile.id} />
              ))}
            </div>
          ) : (
            <Empty
              title={allProfiles.data.length ? 'No talent matches yet' : 'No students registered yet'}
              copy={allProfiles.data.length ? 'Try clearing a filter or searching for a broader skill.' : 'Approved student profiles will appear here when available.'}
            />
          )}
        </div>
      </section>
    </main>
  )
}

function ProfilePage() {
  const { id } = useParams()
  const profiles = useProfiles()
  const services = useServices()
  const swaps = useSwaps()
  const [tab, setTab] = useState('Portfolio')
  const [modal, setModal] = useState(false)

  const profile = profiles.data.find((entry) => entry.id === id) ?? null

  if (!profile) {
    return (
      <main className="section">
        <Empty title="Profile unavailable" copy="This profile may be private or still under moderation." />
      </main>
    )
  }

  const personalServices = services.data.filter((service) => service.profile_id === profile.id)
  const personalSwaps = swaps.data.filter((item) => item.profile_id === profile.id)

  return (
    <main>
      <section className="profile-hero">
        <div className="section profile-wrap">
          <div className="profile-main">
            <Avatar profile={profile} large />
            <div>
              <span className="campus">{profile.campus}</span>
              <h1>{profile.full_name}</h1>
              {profile.verified && <Badge />}
              <p>{profile.bio || profile.headline || 'No biography has been added yet.'}</p>
              <div className="pills">
                {(profile.skills || []).map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
            </div>
            <button className="btn" onClick={() => setModal(true)}>
              Start an inquiry <Send size={16} />
            </button>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="tabs">
          {['Portfolio', 'Services', 'Skill swaps', 'Badges'].map((item) => (
            <button type="button" className={tab === item ? 'active' : ''} key={item} onClick={() => setTab(item)}>
              {item}
            </button>
          ))}
        </div>

        {tab === 'Portfolio' && (
          <div className="portfolio-grid">
            <article className="project">
              <div className="project-image">
                <BriefcaseBusiness />
              </div>
              <span className="campus">PROOF OF WORK</span>
              <h3>{profile.headline || 'Portfolio project'}</h3>
              <p>{profile.bio || 'This student has a strong profile and a growing portfolio.'}</p>
              <div className="pills">
                {(profile.skills || []).slice(0, 4).map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
            </article>
          </div>
        )}

        {tab === 'Services' &&
          (personalServices.length ? (
            <div className="service-list">
              {personalServices.map((service) => (
                <ServiceRow service={service} key={service.id} onRequest={() => setModal(true)} />
              ))}
            </div>
          ) : (
            <Empty title="No services listed" copy="This student has not published services yet." />
          ))}

        {tab === 'Skill swaps' &&
          (personalSwaps.length ? (
            <div className="swap-grid">
              {personalSwaps.map((swap) => (
                <SwapCard swap={swap} key={swap.id} onRequest={() => setModal(true)} />
              ))}
            </div>
          ) : (
            <Empty title="No active swaps" copy="This student has no active skill swap listing." />
          ))}

        {tab === 'Badges' && (
          <div className="achievement">
            <BadgeCheck />
            <div>
              <h3>{profile.verified ? 'Verified student profile' : 'Profile under review'}</h3>
              <p>
                {profile.verified
                  ? 'This student has been reviewed and approved by the PCTLS network.'
                  : 'This student is in the network queue and can still be discovered by teammates.'}
              </p>
            </div>
          </div>
        )}
      </section>

      {modal && <RequestModal context={`Profile: ${profile.full_name}`} onClose={() => setModal(false)} />}
    </main>
  )
}

function ServiceRow({ service, onRequest }: { service: Service; onRequest: () => void }) {
  return (
    <article className="service-row">
      <div className="service-icon">
        <BriefcaseBusiness />
      </div>
      <div>
        <span className="campus">{service.category || 'Service'}</span>
        <h3>{service.title}</h3>
        <p>{service.description || 'No description provided.'}</p>
        <small>{(service as any).delivery_time_days ? `${(service as any).delivery_time_days}-day delivery` : 'Timeline on request'}</small>
      </div>
      <div className="service-price">
        <b>{service.price_label || (service.price ? `PKR ${service.price.toLocaleString()}` : 'Negotiable')}</b>
        <button type="button" className="btn btn-small" onClick={onRequest}>
          Hire student
        </button>
      </div>
    </article>
  )
}

function Services() {
  const state = useServices()
  const [category, setCategory] = useState('')
  const [modal, setModal] = useState<string | null>(null)

  const categories = [...new Set(state.data.map((service) => service.category).filter(Boolean))]
  const data = state.data.filter((service) => !category || service.category === category)

  return (
    <main>
      <PageHero
        eyebrow="STUDENT MICRO-SERVICES"
        title="Small teams. Serious work."
        copy="Hire motivated PGC student talent for focused, transparent deliverables."
      />

      <section className="directory section">
        <aside className="filters">
          <b>Filter services</b>
          <label>
            Category
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </aside>

        <div className="results">
          {state.error ? (
            <Empty title="Services unavailable" copy={state.error} />
          ) : data.length ? (
            <div className="service-list">
              {data.map((service) => (
                <ServiceRow service={service} key={service.id} onRequest={() => setModal(service.title)} />
              ))}
            </div>
          ) : (
            <Empty title="No services available yet" copy="Approved student services will appear here." />
          )}
        </div>
      </section>

      {modal && <RequestModal context={modal} onClose={() => setModal(null)} />}
    </main>
  )
}

function SwapCard({ swap, onRequest }: { swap: SkillSwap; onRequest: () => void }) {
  return (
    <article className="swap-card">
      <div className="card-top">
        <Avatar profile={swap.profiles} />
        {swap.profiles?.verified && <Badge />}
      </div>
      <h3>{swap.profiles?.full_name || 'PGC student'}</h3>
      <p>{swap.description || 'No exchange description provided.'}</p>
      <div className="trade">
        <div>
          <small>OFFERS</small>
          <b>{swap.offered_skill}</b>
        </div>
        <ArrowRight />
        <div>
          <small>WANTS</small>
          <b>{swap.wanted_skill}</b>
        </div>
      </div>
      <button type="button" className="btn btn-small" onClick={onRequest}>
        Propose a swap
      </button>
    </article>
  )
}

function Swaps() {
  const state = useSwaps()
  const [filter, setFilter] = useState('')
  const [modal, setModal] = useState(false)

  const data = state.data.filter((swap) => {
    if (!filter) return true
    return `${swap.offered_skill} ${swap.wanted_skill}`.toLowerCase().includes(filter.toLowerCase())
  })

  return (
    <main>
      <PageHero
        eyebrow="PEER LEARNING EXCHANGE"
        title="Trade what you know."
        copy="Skill swaps are a direct, student-first way to learn together — no money required."
      />

      <section className="section">
        <div className="swap-toolbar">
          <Search size={18} />
          <input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Filter by skill offered or sought" />
        </div>

        {state.error ? (
          <Empty title="Skill swaps unavailable" copy={state.error} />
        ) : data.length ? (
          <div className="swap-grid">
            {data.map((swap) => (
              <SwapCard swap={swap} key={swap.id} onRequest={() => setModal(true)} />
            ))}
          </div>
        ) : (
          <Empty title="No active skill swaps yet" copy="Students' active exchanges will appear here." />
        )}
      </section>

      {modal && <RequestModal context="Proposed peer skill swap" onClose={() => setModal(false)} />}
    </main>
  )
}

function Opportunities() {
  const state = useOpportunities()
  const [modal, setModal] = useState<string | null>(null)

  return (
    <main>
      <PageHero
        eyebrow="OPEN CALLS"
        title="The next door is open."
        copy="Internships, internal PGC projects, competitions and meaningful industry work."
      />

      <section className="section opportunities">
        {state.error ? (
          <Empty title="Opportunities unavailable" copy={state.error} />
        ) : state.data.length ? (
          state.data.map((opportunity) => (
            <article className="opportunity" key={opportunity.id}>
              <div>
                <span className="op-tag">{opportunity.type || 'Opportunity'}</span>
                <h2>{opportunity.title}</h2>
                <p className="muted">{opportunity.organization}</p>
                <p>{opportunity.description}</p>
              </div>

              <div className="op-meta">
                <span>
                  <b>Deadline</b>
                  {opportunity.deadline || 'Rolling'}
                </span>
                <span>
                  <b>Structure</b>
                  {opportunity.compensation || 'Details on request'}
                </span>
                <span>
                  <b>Eligibility</b>
                  {opportunity.eligibility || 'PGC students'}
                </span>
                <button type="button" className="btn btn-small" onClick={() => setModal(opportunity.title)}>
                  Apply / enquire
                </button>
              </div>
            </article>
          ))
        ) : (
          <Empty title="No opportunities posted yet" copy="Published PGC opportunities will appear here." />
        )}
      </section>

      {modal && <RequestModal context={`Opportunity: ${modal}`} onClose={() => setModal(null)} />}
    </main>
  )
}

function Dashboard() {
  return (
    <main className="section app-shell">
      <aside className="app-nav">
        <IconLogo />
        <b>My SkillBridge</b>
        <Link className="active" to="/dashboard">
          <LayoutDashboard /> Overview
        </Link>
        <Link to="/services">
          <BriefcaseBusiness /> My services
        </Link>
        <Link to="/skill-swaps">
          <HeartHandshake /> Skill swaps
        </Link>
      </aside>

      <section className="dash-content">
        <span className="eyebrow">STUDENT DASHBOARD</span>
        <h1>Your professional home.</h1>
        <p className="muted">Sign in to manage your live profile, portfolio, services and requests.</p>

        <div className="dashboard-panels">
          <article>
            <h2>Manage your profile</h2>
            <p>Your public details and proof of work are moderated before publication.</p>
            <Link className="btn" to="/login">
              Sign in <ArrowRight size={15} />
            </Link>
          </article>

          <article>
            <h2>Publish your work</h2>
            <p>Add a portfolio item, service, or skill swap after you access your account.</p>
            <div className="mini-checks">
              <span>
                <Check size={14} /> Verified review
              </span>
              <span>
                <Check size={14} /> Fast approval
              </span>
            </div>
          </article>
        </div>
      </section>
    </main>
  )
}

function Admin() {
  return (
    <main className="section app-shell">
      <aside className="app-nav">
        <IconLogo />
        <b>PCTLS Moderation</b>
        <span className="muted">Authorized staff only</span>
      </aside>

      <section className="dash-content">
        <span className="eyebrow">ADMIN CONSOLE</span>
        <h1>Live moderation workspace.</h1>
        <p className="muted">Use an authorized PCTLS account to review live profiles, portfolio items, services and requests.</p>
        <Empty title="Authentication required" copy="Admin moderation is intentionally not populated with demonstration records." />
      </section>
    </main>
  )
}

async function ensureProfile(user: { id: string; email?: string; user_metadata?: Record<string, unknown> }) {
  if (!supabase) return null

  try {
    const meta = user.user_metadata ?? {}
    const fullName = String(meta.full_name || user.email?.split('@')[0] || 'PGC Student')
    const campus = String(meta.campus || '')

    const { error } = await supabase.from('profiles').upsert(
      { id: user.id, full_name: fullName, campus: campus || null },
      { onConflict: 'id', ignoreDuplicates: true }
    )

    return error?.message ?? null
  } catch (error) {
    return error instanceof Error ? error.message : 'Unable to create your profile.'
  }
}

function Auth({ register = false }: { register?: boolean }) {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setMessage('')

    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')

    if (!supabase) {
      setLoading(false)
      setMessage('Demo mode is active. Your session is simulated locally and you can continue to the dashboard.')
      navigate('/dashboard', { replace: true })
      return
    }

    try {
      const result = register
        ? await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: String(form.get('full_name') ?? ''),
                campus: String(form.get('campus') ?? ''),
              },
            },
          })
        : await supabase.auth.signInWithPassword({ email, password })

      if (result.error) {
        setLoading(false)
        setMessage(result.error.message)
        return
      }

      if (!result.data.user) {
        setLoading(false)
        setMessage('No account was created. Please try again.')
        return
      }

      if (!result.data.session) {
        setLoading(false)
        setMessage('Account created. Please confirm your email, then sign in.')
        return
      }

      const profileError = await ensureProfile(result.data.user)
      setLoading(false)

      if (profileError) {
        setMessage(`Signed in, but we could not create your profile: ${profileError}`)
        return
      }

      navigate('/dashboard', { replace: true })
    } catch (error) {
      setLoading(false)
      setMessage(error instanceof Error ? error.message : 'Authentication failed.')
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link to="/" className="brand">
          <IconLogo />
          <span>
            PCTLS <b>SkillBridge</b>
          </span>
        </Link>

        <span className="eyebrow">PGC STUDENT NETWORK</span>
        <h1>{register ? 'Build your professional home.' : 'Welcome back.'}</h1>
        <p>{register ? 'Create a profile and connect your work to opportunities.' : 'Sign in to manage your profile, work and requests.'}</p>

        <form onSubmit={submit} className="auth-form">
          {register && (
            <>
              <input required name="full_name" placeholder="Full name" />
              <input required name="campus" placeholder="PGC campus" />
            </>
          )}

          <input required name="email" type="email" placeholder="PGC email address" />
          <input required name="password" type="password" minLength={6} placeholder="Password" />

          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
          </button>
        </form>

        {message && <p className="form-message">{message}</p>}

        <p className="switch-link">
          {register ? 'Already on SkillBridge?' : 'New here?'}{' '}
          <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</Link>
        </p>
      </div>
    </main>
  )
}

function About() {
  return (
    <main>
      <PageHero
        eyebrow="A PUNJAB GROUP OF COLLEGES INITIATIVE"
        title="A stronger bridge from learning to doing."
        copy="PCTLS SkillBridge helps PGC students present real proof of work, find small paid projects and grow through their peers."
      />

      <section className="section about">
        <article>
          <h2>Built around student momentum.</h2>
          <p>
            We believe talent grows faster when it is visible, trusted and connected to meaningful work. SkillBridge is the shared professional layer for the PGC student community.
          </p>
        </article>

        <article className="about-card">
          <Building2 />
          <h3>Punjab Group of Colleges</h3>
          <p>Official talent network for PGC campuses.</p>
          <Badge />
        </article>
      </section>
    </main>
  )
}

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
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth register />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </Layout>
  )
}

export default App
