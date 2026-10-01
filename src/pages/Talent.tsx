import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useQuery, Empty, PageHero, VerifiedBadge, Avatar, skillsOf } from '../components/UI'
import type { Availability, Profile } from '../types'

const useAllProfiles = () => useQuery<Profile>('profiles:all', () => supabase!.from('profiles').select('*').eq('is_active', true))

export default function Talent() {
  const [search, setSearch] = useState(new URLSearchParams(location.search).get('q') ?? '')
  const [campus, setCampus] = useState('')
  const [level, setLevel] = useState('')
  const [availability, setAvailability] = useState<Availability | ''>('')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const allProfiles = useAllProfiles()

  const results = useQuery<Profile>(`talent:${search}:${campus}:${level}:${availability}:${verifiedOnly}`, () => {
    let q = supabase!.from('profiles').select('*').eq('is_active', true).order('created_at', { ascending: false })
    if (search.trim()) {
      const raw = search.trim().replace(/[(),{}]/g, ' ').slice(0, 80)
      const term = `%${raw}%`
      q = q.or(`full_name.ilike.${term},bio.ilike.${term},primary_skills.cs.{${raw}},secondary_skills.cs.{${raw}},tools.cs.{${raw}}`)
    }
    if (campus) q = q.eq('campus', campus)
    if (level) q = q.eq('skill_level', level)
    if (availability) q = q.eq('availability', availability)
    if (verifiedOnly) q = q.eq('is_verified', true)
    return q
  })

  const campuses = [...new Set(allProfiles.data.map(p => p.campus).filter(Boolean))].sort() as string[]
  const levels = [...new Set(allProfiles.data.map(p => p.skill_level).filter(Boolean))].sort() as string[]

  return (
    <main>
      <PageHero eyebrow="TALENT DIRECTORY" title="Find the right student." copy="Search a verified, privacy-protected directory of PGC students ready to collaborate." />
      <section className="section directory">
        <aside className="filter-panel">
          <b>Refine results</b>
          <label>Search<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Name, skill, tool" /></label>
          <label>Campus
            <select value={campus} onChange={e => setCampus(e.target.value)}>
              <option value="">All campuses</option>
              {campuses.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Skill level
            <select value={level} onChange={e => setLevel(e.target.value)}>
              <option value="">All levels</option>
              {levels.map(l => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label>Availability
            <select value={availability} onChange={e => setAvailability(e.target.value as Availability | '')}>
              <option value="">Any</option>
              <option value="available">Available</option>
              <option value="busy">Busy</option>
              <option value="not_available">Not available</option>
            </select>
          </label>
          <label className="checkbox-row"><input type="checkbox" checked={verifiedOnly} onChange={e => setVerifiedOnly(e.target.checked)} /> PGC Verified only</label>
        </aside>
        <div className="results">
          <div className="results-head">
            <span>{results.loading ? 'Loading…' : `${results.data.length} students found`}</span>
          </div>
          {results.error
            ? <Empty title="Talent directory unavailable" copy={results.error} />
            : results.data.length
              ? <div className="grid-cards">{results.data.map(p => {
                  const skills = skillsOf(p)
                  return (
                    <Link to={`/talent/${p.id}`} key={p.id} className="card talent-card">
                      <div className="card-top"><Avatar profile={p} />{p.is_verified && <VerifiedBadge />}</div>
                      <h3>{p.full_name}</h3>
                      <span className="muted-line">{p.campus || 'PGC campus not set'}</span>
                      <p>{p.bio || 'No public bio yet.'}</p>
                      {skills.length > 0 && <div className="pill-row">{skills.slice(0, 3).map(s => <span key={s} className="pill">{s}</span>)}</div>}
                      <span className="card-cta">View profile <ArrowRight size={15} /></span>
                    </Link>
                  )
                })}</div>
              : <Empty title={allProfiles.data.length ? 'No matches' : 'No students registered yet'} copy={allProfiles.data.length ? 'Try clearing a filter.' : 'Student profiles will appear here.'} />}
        </div>
      </section>
    </main>
  )
}
