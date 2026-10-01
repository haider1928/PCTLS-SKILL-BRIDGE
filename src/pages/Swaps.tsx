import { useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useQuery, Empty, PageHero, Avatar, VerifiedBadge, RequestModal } from '../components/UI'
import type { SkillSwap } from '../types'

const useSwaps = () => useQuery<SkillSwap>('swaps:all', () =>
  supabase!.from('skill_swaps').select('*, profiles(*)').eq('status', 'approved').eq('is_active', true).order('created_at', { ascending: false }))

export default function Swaps() {
  const state = useSwaps()
  const [filter, setFilter] = useState('')
  const [modal, setModal] = useState<{ kind: 'skill_swap'; swapId: string; recipientId: string; label: string } | null>(null)
  const data = state.data.filter(s => !filter || `${s.offered_skill} ${s.wanted_skill}`.toLowerCase().includes(filter.toLowerCase()))

  return (
    <main>
      <PageHero eyebrow="PEER LEARNING EXCHANGE" title="Trade what you know." copy="Skill swaps are a direct, student-first way to learn together — no money required." />
      <section className="section">
        <div className="search-bar"><Search size={17} /><input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Filter by skill offered or sought" /></div>
        {state.error
          ? <Empty title="Skill swaps unavailable" copy={state.error} />
          : data.length
            ? <div className="grid-cards">{data.map(s => (
                <article className="card swap-card" key={s.id}>
                  <div className="card-top"><Avatar profile={s.profiles} />{s.profiles?.is_verified && <VerifiedBadge />}</div>
                  <h3>{s.profiles?.full_name || 'PGC student'}</h3>
                  <div className="trade">
                    <div><small>OFFERS</small><b>{s.offered_skill}</b></div>
                    <ArrowRight />
                    <div><small>WANTS</small><b>{s.wanted_skill}</b></div>
                  </div>
                  <p>{s.description || 'No exchange description provided.'}</p>
                  <button className="btn btn-primary btn-sm" onClick={() => setModal({ kind: 'skill_swap', swapId: s.id, recipientId: s.student_id, label: `${s.offered_skill} ↔ ${s.wanted_skill}` })}>Propose a swap</button>
                </article>
              ))}</div>
            : <Empty title="No active skill swaps yet" copy="Students' active exchanges will appear here." />}
      </section>
      {modal && <RequestModal target={modal} onClose={() => setModal(null)} />}
    </main>
  )
}
