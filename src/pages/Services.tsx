import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useQuery, Empty, PageHero, ListingBadge } from '../components/UI'
import type { Service } from '../types'

const useServices = () => useQuery<Service>('services:all', () =>
  supabase!.from('services').select('*, profiles(*)').eq('status', 'approved').eq('is_active', true).order('created_at', { ascending: false }))

export default function Services() {
  const state = useServices()
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('')
  const categories = [...new Set(state.data.map(s => s.category).filter(Boolean))] as string[]
  let data = state.data.filter(s => !category || s.category === category)
  if (sort === 'low') data = [...data].sort((a, b) => (a.price_amount ?? 0) - (b.price_amount ?? 0))
  if (sort === 'high') data = [...data].sort((a, b) => (b.price_amount ?? 0) - (a.price_amount ?? 0))

  return (
    <main>
      <PageHero eyebrow="STUDENT MICRO-SERVICES" title="Small teams. Serious work." copy="Hire motivated PGC student talent for focused, transparent deliverables." />
      <section className="section directory">
        <aside className="filter-panel">
          <b>Filter</b>
          <label>Category
            <select value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Sort by price
            <select value={sort} onChange={e => setSort(e.target.value)}>
              <option value="">Newest</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
            </select>
          </label>
        </aside>
        <div className="results">
          {state.error
            ? <Empty title="Services unavailable" copy={state.error} />
            : data.length
              ? <div className="stack-list">{data.map(s => (
                  <article className="list-row" key={s.id}>
                    <Link to={`/services/${s.id}`} className="list-icon">
                      {s.cover_image_url ? <img src={s.cover_image_url} alt={s.title} /> : <Briefcase />}
                    </Link>
                    <div className="list-body">
                      <div className="badge-line"><span className="muted-line">{s.category || 'Service'}</span><ListingBadge isOfficial={s.is_official} campus={s.profiles?.campus} /></div>
                      <h3><Link to={`/services/${s.id}`}>{s.title}</Link></h3>
                      <p>{s.description || 'No description provided.'}</p>
                      {s.delivery_time_days && <small>{s.delivery_time_days}-day delivery</small>}
                    </div>
                    <div className="list-price">
                      <b>{s.price_amount ? `${s.currency || 'PKR'} ${s.price_amount.toLocaleString()}` : 'Negotiable'}</b>
                      <Link to={`/services/${s.id}`} className="btn btn-primary btn-sm">View</Link>
                    </div>
                  </article>
                ))}</div>
              : <Empty title="No services available yet" copy="Approved student services will appear here." />}
        </div>
      </section>
    </main>
  )
}
