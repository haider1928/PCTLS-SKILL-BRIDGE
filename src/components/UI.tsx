import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { BadgeCheck, Send, ShieldCheck, Sparkles, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { subscribeRefresh } from '../lib/refresh'
import { useToast } from './Toast'
import { useAuth } from '../context/AuthContext'
import type { CompensationType, Profile, RequestType } from '../types'

export type QueryState<T> = { data: T[]; loading: boolean; error: string | null }

/** Generic live-query hook: re-runs `query` whenever triggerRefresh() fires or `key` changes. */
export function useQuery<T>(key: string, query: () => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): QueryState<T> {
  const [state, setState] = useState<QueryState<T>>({ data: [], loading: true, error: null })
  useEffect(() => {
    let cancelled = false
    if (!supabase) { setState({ data: [], loading: false, error: 'Database is not configured.' }); return }
    async function run() {
      const res = await query()
      if (!cancelled) setState({ data: res.data ?? [], loading: false, error: res.error?.message ?? null })
    }
    run()
    const unsub = subscribeRefresh(() => { setState(s => ({ ...s, loading: true })); run() })
    return () => { cancelled = true; unsub() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return state
}

export const Wordmark = () => <span className="wordmark"><i>Skill</i>Bridge</span>

export const VerifiedBadge = () => <span className="badge badge-verified"><BadgeCheck size={14} /> PGC Verified</span>

export function Avatar({ profile, size = 44 }: { profile?: Profile | null; size?: number }) {
  const initials = (profile?.full_name ?? '?').trim().split(/\s+/).map(n => n[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()
  return (
    <div className="avatar" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {profile?.profile_picture_url ? <img src={profile.profile_picture_url} alt={profile.full_name} /> : (initials || '?')}
    </div>
  )
}

export function Empty({ title, copy }: { title: string; copy: string }) {
  return <div className="empty-state"><Sparkles size={22} /><h3>{title}</h3>{copy && <p>{copy}</p>}</div>
}

export function PageHero({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return (
    <section className="page-hero">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{copy}</p>
    </section>
  )
}

/** Official badge for admin-posted services, student badge otherwise. One shared component. */
export function ListingBadge({ isOfficial, campus }: { isOfficial?: boolean; campus?: string | null }) {
  return isOfficial
    ? <span className="badge badge-official">Official PCTLS Service</span>
    : <span className="badge badge-student">Student • {campus || 'PGC'}</span>
}

export function skillsOf(p?: Profile | null): string[] {
  if (!p) return []
  return [...(p.primary_skills ?? []), ...(p.secondary_skills ?? [])]
}

type RequestTarget =
  | { kind: 'hire_service'; serviceId: string; recipientId: string; label: string }
  | { kind: 'skill_swap'; swapId: string; recipientId: string; label: string }
  | { kind: 'general_opportunity'; opportunityId: string; label: string }

const REQUEST_TYPE_LABEL: Record<RequestType, string> = {
  hire_service: 'Hire this service',
  skill_swap: 'Propose this swap',
  general_opportunity: 'Apply / enquire',
}

/**
 * Shared inquiry modal for hiring a service, proposing a swap, or applying to an opportunity.
 * Rows land in opportunity_requests as 'pending' — visible to the recipient student only once
 * an admin approves it (enforced by RLS: see "Read requests policy" in your database).
 */
export function RequestModal({ target, onClose }: { target: RequestTarget; onClose: () => void }) {
  const { state } = useAuth()
  const { show } = useToast()
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!supabase) { show('error', 'Database is not configured.'); return }
    const f = new FormData(e.currentTarget)
    const payload: Record<string, any> = {
      sender_name: String(f.get('sender_name') || ''),
      sender_organization: String(f.get('sender_organization') || '') || null,
      sender_email: String(f.get('sender_email') || ''),
      sender_phone: String(f.get('sender_phone') || '') || null,
      request_type: target.kind,
      message: String(f.get('message') || ''),
      expected_duration: String(f.get('expected_duration') || '') || null,
      compensation_type: (String(f.get('compensation_type') || '') || null) as CompensationType | null,
      service_id: target.kind === 'hire_service' ? target.serviceId : null,
      skill_swap_id: target.kind === 'skill_swap' ? target.swapId : null,
      opportunity_id: target.kind === 'general_opportunity' ? target.opportunityId : null,
      recipient_student_id: target.kind === 'general_opportunity' ? null : target.recipientId,
    }
    setLoading(true)
    const { error } = await supabase.from('opportunity_requests').insert(payload)
    setLoading(false)
    if (error) show('error', error.message)
    else { show('success', 'Sent. A PCTLS administrator will review it before it is forwarded.'); onClose() }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}><X size={18} /></button>
        <span className="eyebrow">{REQUEST_TYPE_LABEL[target.kind]}</span>
        <h2>{target.label}</h2>
        <form onSubmit={submit} className="form-grid">
          <input required name="sender_name" placeholder="Your full name" defaultValue={state.profile?.full_name ?? ''} />
          <input name="sender_organization" placeholder="Organization / college (optional)" />
          <input required type="email" name="sender_email" placeholder="Email address" defaultValue={state.user?.email ?? ''} />
          <input name="sender_phone" placeholder="Phone number (optional)" />
          <input name="expected_duration" placeholder="Expected duration (optional)" />
          <select name="compensation_type" defaultValue="">
            <option value="">Compensation (optional)</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
            <option value="barter">Barter</option>
            <option value="negotiable">Negotiable</option>
          </select>
          <textarea required name="message" placeholder="Tell them what you have in mind" />
          <button className="btn btn-primary" disabled={loading}><Send size={16} /> {loading ? 'Sending…' : 'Send for review'}</button>
        </form>
        <div className="privacy-note">
          <ShieldCheck size={17} />
          <span>Contact details stay private until a PCTLS administrator reviews and forwards this request.</span>
        </div>
      </div>
    </div>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}><X size={18} /></button>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}
