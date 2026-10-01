// Mirrors your actual Supabase schema — not an assumed one.

export type UserRole = 'student' | 'admin'
export type Availability = 'available' | 'busy' | 'not_available'
export type ModerationStatus = 'pending' | 'approved' | 'rejected'
export type OpportunityType = 'internship' | 'collaboration' | 'pctls_project' | 'competition' | 'volunteer' | 'paid_project' | 'mentoring'
export type CompensationType = 'paid' | 'unpaid' | 'barter' | 'negotiable'
export type RequestType = 'hire_service' | 'skill_swap' | 'general_opportunity'

export type Profile = {
  id: string
  full_name: string
  campus: string | null
  profile_picture_url: string | null
  bio: string | null
  primary_skills: string[] | null
  secondary_skills: string[] | null
  tools: string[] | null
  skill_level: string | null
  achievements: string[] | null
  availability: Availability | null
  is_verified: boolean
  is_featured: boolean
  is_active: boolean
  role: UserRole
  phone_number: string | null
  created_at?: string
  updated_at?: string
}

export type PortfolioItem = {
  id: string
  student_id: string
  title: string
  description: string | null
  role_played: string | null
  category: string | null
  tools_used: string[] | null
  media_urls: string[] | null
  live_link: string | null
  github_link: string | null
  team_members: string[] | null
  outcome: string | null
  status: ModerationStatus
  project_date: string | null
  created_at?: string
  profiles?: Profile
}

export type Service = {
  id: string
  student_id: string
  title: string
  description: string | null
  category: string | null
  price_amount: number | null
  currency: string | null
  delivery_time_days: number | null
  cover_image_url: string | null
  is_active: boolean
  status: ModerationStatus
  is_official: boolean
  created_at?: string
  profiles?: Profile
}

export type SkillSwap = {
  id: string
  student_id: string
  offered_skill: string
  wanted_skill: string
  description: string | null
  is_active: boolean
  status: ModerationStatus
  created_at?: string
  profiles?: Profile
}

export type Opportunity = {
  id: string
  posted_by: string | null
  organization_name: string | null
  title: string
  type: OpportunityType | null
  required_skills: string[] | null
  description: string | null
  eligibility: string | null
  deadline: string | null
  compensation: CompensationType | null
  pay_details: string | null
  status: ModerationStatus
  is_open: boolean
  created_at?: string
}

export type OpportunityRequest = {
  id: string
  recipient_student_id: string | null
  sender_name: string
  sender_organization: string | null
  sender_email: string
  sender_phone: string | null
  request_type: RequestType
  service_id: string | null
  skill_swap_id: string | null
  opportunity_id?: string | null
  message: string
  expected_duration: string | null
  compensation_type: CompensationType | null
  attachment_url: string | null
  status: ModerationStatus
  created_at?: string
  services?: Service
  skill_swaps?: SkillSwap
}
