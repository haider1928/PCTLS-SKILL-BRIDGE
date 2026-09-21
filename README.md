# PCTLS SkillBridge

The official Punjab Group of Colleges student talent directory, micro-services marketplace and peer skill swap network.

## Run locally

```bash
npm install
npm run dev
```

The existing `.env` contains the Vite-compatible Supabase URL and publishable key. Run [`supabase/schema.sql`](supabase/schema.sql) in the linked Supabase project to enable the production database contract and storage buckets.

Public routes include `/talent`, `/services`, `/skill-swaps`, and `/opportunities`; protected workflows have `/dashboard` and `/admin` consoles. Public views render live Supabase data only and show clear empty states until approved content is available.
