// Idempotent schema, applied on start-up.
// Row level security is switched on with no policies so that, on Supabase, the
// public API keys can read nothing. The app connects as the table owner.
const TABLES = [
  "users", "sessions", "media", "partners", "portfolio", "leads", "consent_records", "lead_activities",
  "partner_matches", "appointments", "settings", "audit_log", "notifications", "lead_files", "quotes", "quote_items",
];

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id int NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS media (
  id serial PRIMARY KEY,
  mime text NOT NULL,
  data_base64 text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS partners (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  brand_name text NOT NULL,
  short_description text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  services jsonb NOT NULL DEFAULT '[]',
  specialities jsonb NOT NULL DEFAULT '[]',
  project_types jsonb NOT NULL DEFAULT '[]',
  budget_bands jsonb NOT NULL DEFAULT '[]',
  areas jsonb NOT NULL DEFAULT '[]',
  cities jsonb NOT NULL DEFAULT '[]',
  price_min int,
  price_max int,
  price_basis text NOT NULL DEFAULT '',
  price_confirmed_on text NOT NULL DEFAULT '',
  consultation_methods text NOT NULL DEFAULT '',
  website text NOT NULL DEFAULT '',
  social text NOT NULL DEFAULT '',
  contact_person text NOT NULL DEFAULT '',
  contact_phone text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  internal_notes text NOT NULL DEFAULT '',
  verification jsonb NOT NULL DEFAULT '[]',
  agreement_status text NOT NULL DEFAULT 'Not started',
  display_permission boolean NOT NULL DEFAULT false,
  featured boolean NOT NULL DEFAULT false,
  sponsored boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT false,
  archived boolean NOT NULL DEFAULT false,
  logo_media_id int REFERENCES media(id) ON DELETE SET NULL,
  cover_media_id int REFERENCES media(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS portfolio (
  id serial PRIMARY KEY,
  partner_id int NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  media_id int NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  title text NOT NULL,
  summary text NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS leads (
  id serial PRIMARY KEY,
  ref text NOT NULL UNIQUE,
  name text NOT NULL,
  mobile text NOT NULL,
  email text NOT NULL DEFAULT '',
  service text NOT NULL,
  property_type text NOT NULL DEFAULT '',
  project_status text NOT NULL DEFAULT '',
  scope jsonb NOT NULL DEFAULT '[]',
  locality text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  pin text NOT NULL DEFAULT '',
  budget text NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT '',
  source text NOT NULL,
  utm jsonb NOT NULL DEFAULT '{}',
  landing_page text NOT NULL DEFAULT '',
  referrer text NOT NULL DEFAULT '',
  interested_partner text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'New Enquiry',
  lost_reason text NOT NULL DEFAULT '',
  owner_id int REFERENCES users(id) ON DELETE SET NULL,
  next_follow_up text NOT NULL DEFAULT '',
  first_contact_at timestamptz,
  qualified_at timestamptz,
  idempotency_key text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS leads_status_idx ON leads(status);
CREATE INDEX IF NOT EXISTS leads_mobile_idx ON leads(mobile);
CREATE TABLE IF NOT EXISTS consent_records (
  id serial PRIMARY KEY,
  lead_id int NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  text text NOT NULL,
  version text NOT NULL,
  granted boolean NOT NULL,
  source text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS lead_activities (
  id serial PRIMARY KEY,
  lead_id int NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  type text NOT NULL,
  note text NOT NULL,
  staff_id int REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS partner_matches (
  id serial PRIMARY KEY,
  lead_id int NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  partner_id int NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  reason text NOT NULL DEFAULT '',
  proposed_by int REFERENCES users(id) ON DELETE SET NULL,
  approval_state text NOT NULL DEFAULT 'pending',
  approval_note text NOT NULL DEFAULT '',
  approval_at timestamptz,
  shared_at timestamptz,
  partner_response text NOT NULL DEFAULT 'pending',
  proposal_received boolean NOT NULL DEFAULT false,
  commission_amount int,
  commission_status text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lead_id, partner_id),
  CHECK (shared_at IS NULL OR approval_state = 'approved')
);
CREATE TABLE IF NOT EXISTS appointments (
  id serial PRIMARY KEY,
  lead_id int NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  date text NOT NULL,
  time text NOT NULL DEFAULT '',
  time_preference text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Requested',
  assigned_id int REFERENCES users(id) ON DELETE SET NULL,
  notes text NOT NULL DEFAULT '',
  outcome text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id serial PRIMARY KEY,
  user_id int REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id int,
  detail text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS notifications (
  id serial PRIMARY KEY,
  lead_id int REFERENCES leads(id) ON DELETE CASCADE,
  recipient text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  status text NOT NULL,
  error text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Workflow from the marketplace PRD: studio logins, richer briefs, private files,
-- itemised quotes and homeowner choices. Added in place so existing data stays.
ALTER TABLE users ADD COLUMN IF NOT EXISTS partner_id int REFERENCES partners(id) ON DELETE SET NULL;
ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS access_hash text,
  ADD COLUMN IF NOT EXISTS area_sqft int,
  ADD COLUMN IF NOT EXISTS styles jsonb NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS lifestyle jsonb NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS budget_flex text NOT NULL DEFAULT '';
CREATE UNIQUE INDEX IF NOT EXISTS leads_access_idx ON leads(access_hash);
ALTER TABLE partner_matches
  ADD COLUMN IF NOT EXISTS studio_note text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS contact_shared_at timestamptz,
  ADD COLUMN IF NOT EXISTS shortlisted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS homeowner_status text NOT NULL DEFAULT '';
ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS partner_id int REFERENCES partners(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS studio_note text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS lead_files (
  id serial PRIMARY KEY,
  lead_id int NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  media_id int NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS quotes (
  id serial PRIMARY KEY,
  match_id int NOT NULL REFERENCES partner_matches(id) ON DELETE CASCADE,
  version int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft',
  title text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  timeline text NOT NULL DEFAULT '',
  milestones text NOT NULL DEFAULT '',
  exclusions text NOT NULL DEFAULT '',
  valid_until text NOT NULL DEFAULT '',
  discount_paise bigint NOT NULL DEFAULT 0,
  tax_bp int NOT NULL DEFAULT 0,
  subtotal_paise bigint NOT NULL DEFAULT 0,
  tax_paise bigint NOT NULL DEFAULT 0,
  total_paise bigint NOT NULL DEFAULT 0,
  created_by int REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz
);
CREATE INDEX IF NOT EXISTS quotes_match_idx ON quotes(match_id);
CREATE TABLE IF NOT EXISTS quote_items (
  id serial PRIMARY KEY,
  quote_id int NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
  position int NOT NULL,
  section text NOT NULL,
  description text NOT NULL,
  quantity_centi bigint NOT NULL,
  unit text NOT NULL DEFAULT '',
  material text NOT NULL DEFAULT '',
  rate_paise bigint NOT NULL,
  amount_paise bigint NOT NULL
);
-- Per-service booking forms and the enquiry lifecycle. Additive, so existing data stays.
ALTER TABLE leads ADD COLUMN IF NOT EXISTS details jsonb NOT NULL DEFAULT '{}';
ALTER TABLE leads ALTER COLUMN status SET DEFAULT 'New Enquiry';
UPDATE leads SET status = CASE status
    WHEN 'New' THEN 'New Enquiry' WHEN 'Attempted Contact' THEN 'Contact Pending'
    WHEN 'Qualified' THEN 'Requirement Verified' WHEN 'Customer Approved' THEN 'Partner Assigned'
    WHEN 'Visit Scheduled' THEN 'Consultation Scheduled' WHEN 'Proposal Received' THEN 'Proposal Shared'
    WHEN 'Won' THEN 'Converted' WHEN 'Handover' THEN 'Converted' ELSE status END
  WHERE status IN ('New', 'Attempted Contact', 'Qualified', 'Customer Approved', 'Visit Scheduled', 'Proposal Received', 'Won', 'Handover');
ALTER TABLE lead_files ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'photo';
ALTER TABLE partners
  ADD COLUMN IF NOT EXISTS categories jsonb NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'Active',
  ADD COLUMN IF NOT EXISTS availability text NOT NULL DEFAULT 'Available',
  ADD COLUMN IF NOT EXISTS experience text NOT NULL DEFAULT '';
-- Partners made before categories existed served interiors and renovation.
UPDATE partners SET categories = '["home-interiors","home-renovation"]'::jsonb WHERE categories = '[]'::jsonb;
${TABLES.map((t) => `ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;`).join("\n")}
`;
