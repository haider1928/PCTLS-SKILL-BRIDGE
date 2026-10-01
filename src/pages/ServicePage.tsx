import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Send } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Empty, VerifiedBadge, Avatar, RequestModal, ListingBadge } from '../components/UI'
import type { Service, Profile } from '../types'

export default function ServicePage() {
  const { id } = useParams()
  const [service, setService] = useState<Service | null>(null)
  const [creator, setCreator] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [modal, setModal] = useState(false)

  useEffect(() => {
    if (!supabase || !id) { setLoading(false); return }
    let mounted = true
    supabase.from('services').select('*, profiles(*)').eq('id', id).eq('status', 'approved').maybeSingle().then(({ data, error }) => {
      if (!mounted) return
      if (error || !data) { setNotFound(true); setLoading(false); return }
      setService(data as Service)
      setCreator((data as any).profiles ?? null)
      setLoading(false)
    })
    return () => { mounted = false }
  }, [id])

  if (loading) return <main className="section"><Empty title="Loading service…" copy="" /></main>
  if (notFound || !service) return <main className="section"><Empty title="Service not found" copy="This listing may be unpublished, still pending review, or no longer available." /></main>

  return (
    <main className="section service-detail">
      <div className="service-detail-head">
        <div className="badge-line"><span className="muted-line">{service.category || 'Service'}</span><ListingBadge isOfficial={service.is_official} campus={creator?.campus} /></div>
        <h1>{service.title}</h1>
        {service.description && <p className="muted-block">{service.description}</p>}
        <div className="meta-row">
          {service.delivery_time_days && <span><b>Delivery</b>{service.delivery_time_days} day(s)</span>}
        </div>
      </div>

      {service.cover_image_url && <img className="service-cover" src={service.cover_image_url} alt={service.title} />}

      <div className="service-seller">
        <Link to={`/talent/${creator?.id ?? ''}`} className="seller-link">
          <Avatar profile={creator} />
          <div>
            <strong>{creator?.full_name ?? 'PGC student'}</strong>
            <div className="muted-line">{creator?.campus ?? ''} {creator?.is_verified && <VerifiedBadge />}</div>
          </div>
        </Link>
        <div className="seller-cta">
          <b>{service.price_amount ? `${service.currency || 'PKR'} ${service.price_amount.toLocaleString()}` : 'Negotiable'}</b>
          <button className="btn btn-primary" onClick={() => setModal(true)}><Send size={16} /> Hire student</button>
        </div>
      </div>

      {modal && <RequestModal target={{ kind: 'hire_service', serviceId: service.id, recipientId: service.student_id, label: service.title }} onClose={() => setModal(false)} />}
    </main>
  )
}
