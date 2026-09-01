// The ONLY place your Supabase URL + key live.
// Every other JS file imports `supabase` from here.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = 'https://dpoptqmlaxyhtsrptcmv.supabase.co'
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_D-3MNk96gtnRSkP_j4Tbng_y7czbuVZ'

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
