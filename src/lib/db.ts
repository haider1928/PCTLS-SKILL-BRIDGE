import { supabase } from './supabase'

const MAX_FILE_BYTES = 2 * 1024 * 1024
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']

// Client-side safeguard only. The real enforcement is the DB trigger
// (protect_profile_fields / protect_listing_moderation) — see supabase/migration.sql.
const PRIVILEGED_PROFILE_FIELDS = ['role', 'is_verified', 'is_featured']
const PRIVILEGED_LISTING_FIELDS = ['status', 'is_official']

export async function insertOwnListing(table: 'services' | 'skill_swaps' | 'portfolio_items', payload: Record<string, any>, studentId: string) {
  if (!supabase) return { data: null, error: { message: 'Database is not configured.' } }
  const body = { ...payload, student_id: studentId }
  for (const f of PRIVILEGED_LISTING_FIELDS) delete body[f]
  return supabase.from(table).insert(body).select().single()
}

export async function updateOwnListing(table: 'services' | 'skill_swaps' | 'portfolio_items', id: string, payload: Record<string, any>) {
  if (!supabase) return { data: null, error: { message: 'Database is not configured.' } }
  const body = { ...payload }
  for (const f of PRIVILEGED_LISTING_FIELDS) delete body[f]
  delete body.student_id
  return supabase.from(table).update(body).eq('id', id).select().single()
}

export async function updateOwnProfile(id: string, payload: Record<string, any>) {
  if (!supabase) return { data: null, error: { message: 'Database is not configured.' } }
  const body = { ...payload }
  for (const f of PRIVILEGED_PROFILE_FIELDS) delete body[f]
  return supabase.from('profiles').update(body).eq('id', id).select().single()
}

export type UploadResult = { publicUrl: string | null; error: { message: string } | null }

/** Uploads into `${userId}/...` so the storage RLS (folder-owner-only) is satisfied. */
export async function uploadFile(file: File, bucket: 'avatars' | 'portfolio', userId: string): Promise<UploadResult> {
  if (!supabase) return { publicUrl: null, error: { message: 'Database is not configured.' } }
  if (file.size > MAX_FILE_BYTES) return { publicUrl: null, error: { message: 'File size must be under 2MB' } }
  if (!IMAGE_TYPES.includes(file.type)) return { publicUrl: null, error: { message: 'Only image files (PNG, JPG, WEBP, GIF) are allowed' } }
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  try {
    const up = await supabase.storage.from(bucket).upload(path, file, { upsert: true, contentType: file.type })
    if (up.error) return { publicUrl: null, error: { message: up.error.message } }
    const { data } = supabase.storage.from(bucket).getPublicUrl(path)
    return { publicUrl: data?.publicUrl ?? null, error: null }
  } catch (err: any) {
    return { publicUrl: null, error: { message: err?.message || String(err) } }
  }
}
