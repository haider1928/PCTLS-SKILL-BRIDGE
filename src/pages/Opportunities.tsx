import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery, Empty, PageHero, RequestModal } from '../components/UI'
import type { Opportunity } from '../types'

const TYPE_LABEL: Record<string, string> = {
  internship: 'Internship', collaboration: 'Collaboration', pctls_project: 'PCTLS Project',
  competition: 'Competition', volunteer: 'Volunteer', paid_project: 'Paid Project', mentoring: 'Mentoring',
}

const useOpportunities = () => useQuery<Opportunity>('opportunities:all', () =>
  supabase!.from('opportunities').select('*').eq('status', 'approved').eq('is_open', true).order('deadline', { ascending: true }))

export default function Opportunities() {
  const state = useOpportunities()
  const [modal, setModal] = useState<{ kind: 'general_opportunity'; opportunityId: string; label: string } | null>(null)
  return (
    <main>
      <PageHero eyebrow="OPEN CALLS" title="The next door is open." copy="Internships, campus projects, competitions and industry work for PGC students." />
      <section className="section opportunity-list">
        {state.error
          ? <Empty title="Opportunities unavailable" copy={state.error} />
          : state.data.length
            ? state.data.map(o => (
                <article className="opportunity-row" key={o.id}>
                  <div>
                    <span className="pill">{TYPE_LABEL[o.type ?? ''] || 'Opportunity'}</span>
                    <h2>{o.title}</h2>
                    <p className="muted-line">{o.organization_name}</p>
                    <p>{o.description}</p>
                    {o.required_skills && o.required_skills.length > 0 && <div className="pill-row">{o.required_skills.map(s => <span key={s} className="pill">{s}</span>)}</div>}
                  </div>
                  <div className="opportunity-meta">
                    <span><b>Deadline</b>{o.deadline ? new Date(o.deadline).toLocaleDateString() : 'Rolling'}</span>
                    <span><b>Compensation</b>{o.compensation ? o.compensation[0].toUpperCase() + o.compensation.slice(1) : 'On request'}</span>
                    <span><b>Eligibility</b>{o.eligibility || 'PGC students'}</span>
                    <button className="btn btn-primary btn-sm" onClick={() => setModal({ kind: 'general_opportunity', opportunityId: o.id, label: o.title })}>Apply / enquire</button>
                  </div>
                </article>
              ))
            : <Empty title="No opportunities posted yet" copy="Published PGC opportunities will appear here." />}
      </section>
      {modal && <RequestModal target={modal} onClose={() => setModal(null)} />}
    </main>
  )
}
