// Import this at the TOP of any page's JS that should be login-only
// (e.g. profile.js, opportunities.js). It's a UX convenience only —
// RLS in Supabase is what actually enforces security, not this file.

import { supabase } from './supabase-client.js'

export async function requireLogin() {
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    window.location.href = 'login.html'
  }

  return session
}
