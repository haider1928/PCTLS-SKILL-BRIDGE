# PCTLS SkillBridge

Student talent directory, micro-services marketplace, skill-swap exchange, and opportunity board for Punjab Group of Colleges — rebuilt against your actual live Supabase schema.

## Setup

1. `npm install`
2. `.env` (copy from `.env.example`) with your Supabase project URL + anon key
3. Run `supabase/migration.sql` in the Supabase SQL editor — it's additive against your real tables (adds `status`/`is_official` to `services` and `skill_swaps`, closes a privilege-escalation gap on `profiles`/listings, nothing renamed or dropped)
4. Sign up in the app, then run the commented `update profiles set role = 'admin'...` line at the bottom of the migration with your email
5. `npm run dev`

## What this is built against

Every table, column, enum and RLS policy here was read directly from your live database (not assumed from old code):

- `profiles`: `full_name`, `campus`, `profile_picture_url`, `bio`, `primary_skills[]`, `secondary_skills[]`, `tools[]`, `skill_level`, `achievements[]`, `availability` (enum), `is_verified`, `is_featured`, `is_active`, `role` (enum), `phone_number`
- `services` / `skill_swaps` / `portfolio_items`: owned by `student_id`; `services` has `price_amount`+`currency`, `delivery_time_days`, `cover_image_url`
- `opportunities`: `organization_name`, `type` (enum), `required_skills[]`, `compensation` (enum), `pay_details`, `is_open`
- `opportunity_requests`: links directly to `service_id` / `skill_swap_id` / `opportunity_id`, not a free-text field — `sender_name`/`sender_email`/`sender_organization`/`sender_phone`, `request_type` (enum), `compensation_type` (enum), `expected_duration`

## Design

New visual system — warm ink/clay palette (not the old navy/gold), Sora for headings, Inter for body. Every screen (talent directory, service marketplace, skill swaps, opportunities, dashboard, admin console) was designed from what the schema actually supports, not carried over from the previous build.

## One thing to know about `opportunity_requests`

The schema links a request to a specific service or swap (`service_id`/`skill_swap_id`), or now an opportunity (`opportunity_id`, added by the migration) — there's no generic "message this student" request type. That's why there's no "contact" button on a bare profile page: a request always has to be about a specific service, swap, or opportunity. If you want general profile inquiries too, say so and I'll add a `request_type` value + column for it.

## Verified

I don't have network access to actually run `npm install`/`npm run build` here, so I ran a manual review plus a stubbed-types static check to catch syntax/prop errors — it came back clean. Please still run `npx tsc -b --noEmit` and `npm run build` yourself; if anything surfaces, send me the exact error.
