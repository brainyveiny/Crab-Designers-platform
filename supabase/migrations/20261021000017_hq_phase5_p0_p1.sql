-- Phase 5 P0/P1 (ChatGPT strict review) — LOCAL DESIGN ONLY, not applied anywhere.
-- Individual staff + MFA + RBAC, single-use invitations, isolation, incidents,
-- releases/rollback, optimistic locking, idempotent spend, audit split.
-- RLS enabled, no permissive policies: server/service access only until designed.

CREATE TABLE IF NOT EXISTS hq_staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('founder','admin','manager','member','viewer')),
  password_hash TEXT NOT NULL, -- scrypt salt:hash, never plaintext
  totp_secret TEXT, mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','left')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), last_login_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS hq_staff_projects ( -- isolation scope
  staff_id UUID NOT NULL REFERENCES hq_staff(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL, PRIMARY KEY (staff_id, project_id)
);
CREATE TABLE IF NOT EXISTS hq_invitations ( -- temporary, single-use; NOT credentials
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL, role TEXT NOT NULL, project_ids TEXT[] NOT NULL DEFAULT '{}',
  code_hash TEXT NOT NULL, expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ, revoked_at TIMESTAMPTZ, created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS hq_project_plans (
  project_id TEXT PRIMARY KEY, owner TEXT NOT NULL, deputy TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('on_track','at_risk','blocked','done')),
  deadline TIMESTAMPTZ NOT NULL, dependencies TEXT[] NOT NULL DEFAULT '{}',
  escalation_to TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS hq_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), code TEXT NOT NULL UNIQUE,
  project_id TEXT NOT NULL, title TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('S1','S2','S3','S4')),
  owner TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open','acknowledged','mitigated','resolved','closed')),
  ack_due_at TIMESTAMPTZ NOT NULL, resolve_due_at TIMESTAMPTZ NOT NULL,
  acknowledged_at TIMESTAMPTZ, resolved_at TIMESTAMPTZ,
  resolution TEXT, follow_up TEXT, follow_up_due_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (status NOT IN ('resolved','closed') OR resolution IS NOT NULL),
  CHECK (severity NOT IN ('S1','S2') OR status NOT IN ('resolved','closed') OR follow_up IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS hq_releases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id TEXT NOT NULL, version TEXT NOT NULL,
  env TEXT NOT NULL CHECK (env IN ('staging','production')),
  requested_by TEXT NOT NULL, approved_by TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending_approval','approved','deploying','deployed','failed','rolled_back','rejected')),
  previous_version TEXT, note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), deployed_at TIMESTAMPTZ,
  CHECK (approved_by IS NULL OR approved_by <> requested_by) -- no self-approval
);
CREATE TABLE IF NOT EXISTS hq_spend_ledger ( -- idempotency prevents double-count
  idempotency_key TEXT PRIMARY KEY, project_id TEXT NOT NULL,
  amount_inr INTEGER NOT NULL CHECK (amount_inr > 0), label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS hq_ordinary_log ( -- audit split: ordinary actions, NOT hash-chained
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), action TEXT NOT NULL,
  detail TEXT NOT NULL, actor TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Optimistic locking on tickets (concurrent update conflict instead of overwrite).
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;
-- Suspended/closed schools: retained read-only, never silently deleted.
CREATE TABLE IF NOT EXISTS hq_schools (
  id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active','pilot','suspended','closed')),
  retain_until TIMESTAMPTZ
);
ALTER TABLE hq_schools ENABLE ROW LEVEL SECURITY;

ALTER TABLE hq_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_staff_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_project_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_spend_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_ordinary_log ENABLE ROW LEVEL SECURITY;
-- No permissive policies by design.
