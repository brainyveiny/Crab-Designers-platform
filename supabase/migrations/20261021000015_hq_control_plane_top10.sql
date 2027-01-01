-- Phase 3 Top-10 control plane (LOCAL DESIGN ONLY — not applied anywhere).
-- HQ = control plane; operational/student data stays in each project's data plane.
-- RLS enabled, no permissive policies: service-role/server access only until policies are designed.

CREATE TABLE IF NOT EXISTS hq_project_registry (
  project_id UUID PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
  owner_user_id UUID NOT NULL REFERENCES users(id), -- single-threaded owner (Amazon)
  stage TEXT NOT NULL CHECK (stage IN ('core','other_bet','parked')),
  data_classification TEXT NOT NULL CHECK (data_classification IN ('student_pii','internal','public')),
  data_plane TEXT NOT NULL, monthly_cap_inr BIGINT NOT NULL CHECK (monthly_cap_inr > 0),
  spent_inr BIGINT NOT NULL DEFAULT 0 CHECK (spent_inr >= 0),
  kill_criteria TEXT NOT NULL DEFAULT '', graduate_criteria TEXT NOT NULL DEFAULT '',
  next_decision DATE, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS hq_standards_signoffs ( -- Tata standards contract
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  standard_key TEXT NOT NULL, signed_by UUID REFERENCES users(id), signed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (project_id, standard_key)
);
CREATE TABLE IF NOT EXISTS hq_kpi_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  key TEXT NOT NULL, label TEXT NOT NULL, unit TEXT NOT NULL, definition TEXT NOT NULL, target TEXT NOT NULL DEFAULT '',
  UNIQUE (project_id, key)
);
CREATE TABLE IF NOT EXISTS hq_kpi_snapshots ( -- computed, never typed
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  kpi_key TEXT NOT NULL, value NUMERIC NOT NULL, computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), source TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS hq_access_grants ( -- break-glass: ticket-linked, school-scoped, time-boxed
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), person_id UUID REFERENCES users(id),
  school_id TEXT NOT NULL, ticket_code TEXT NOT NULL, reason TEXT NOT NULL CHECK (length(trim(reason)) >= 10),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL CHECK (expires_at <= starts_at + INTERVAL '8 hours'),
  approved_by UUID REFERENCES users(id), revoked_at TIMESTAMPTZ, views INT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS hq_audit_chain ( -- append-only, hash-chained
  seq BIGINT PRIMARY KEY, action TEXT NOT NULL, detail TEXT NOT NULL, actor TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), prev_hash TEXT NOT NULL, hash TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS hq_privacy_requests ( -- metadata only; no student PII in HQ
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), school_id TEXT NOT NULL, school_name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('access','correction','deletion','consent_withdrawal')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','closed')),
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), due_at TIMESTAMPTZ NOT NULL, closed_at TIMESTAMPTZ
);
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS school_id TEXT;
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS root_cause TEXT;
-- Complaint root-cause enforced in app store; DB guard:
ALTER TABLE support_tickets DROP CONSTRAINT IF EXISTS complaint_needs_root_cause;
ALTER TABLE support_tickets ADD CONSTRAINT complaint_needs_root_cause
  CHECK (type <> 'complaint' OR status NOT IN ('resolved','closed') OR length(trim(coalesce(root_cause,''))) > 0);

ALTER TABLE hq_project_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_standards_signoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_kpi_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_kpi_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_access_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_audit_chain ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_privacy_requests ENABLE ROW LEVEL SECURITY;
