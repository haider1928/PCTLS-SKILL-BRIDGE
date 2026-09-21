import { supabase } from './supabase'

export async function insertWithUser(table: string, payload: Record<string, any>, userId?: string | null) {
  // Strip admin-only or moderation fields that must never be set by clients
  const body = { ...payload }
  delete (body as any).is_verified
  delete (body as any).is_featured
  delete (body as any).role
  delete (body as any).status
  if (userId) body.student_id = userId
  // Normalize delivery time fields to the canonical `delivery_time_days` when present
  if (typeof body.delivery_days !== 'undefined' && typeof body.delivery_time_days === 'undefined') {
    const v = Number(body.delivery_days)
    body.delivery_time_days = Number.isFinite(v) ? v : null
    delete body.delivery_days
  }
  if (typeof body.delivery_time_days !== 'undefined') {
    const v = Number(body.delivery_time_days)
    body.delivery_time_days = Number.isFinite(v) ? v : null
  }
  if (!supabase) return { data: null, error: { message: 'Database is not configured.' } }
  return supabase.from(table).insert(body)
}

export default { insertWithUser }
