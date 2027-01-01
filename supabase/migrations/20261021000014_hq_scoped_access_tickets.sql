-- Phase 1 HQ: per-project scoped access codes + tickets inbox (local design; apply in Phase 2)
-- Codes stored ONLY as SHA-256 hashes. Redemption grants project_members row for that project only.

CREATE TABLE IF NOT EXISTS project_access_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  label TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('project_admin','verifier','support','viewer')),
  code_hash TEXT NOT NULL UNIQUE, hint TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL, revoked_at TIMESTAMPTZ,
  max_uses INT NOT NULL DEFAULT 5 CHECK (max_uses > 0), uses INT NOT NULL DEFAULT 0 CHECK (uses >= 0),
  created_by UUID REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_access_codes_project ON project_access_codes(project_id);

CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  code TEXT NOT NULL, type TEXT NOT NULL CHECK (type IN ('ticket','question','complaint','upgrade')),
  title TEXT NOT NULL CHECK (length(trim(title)) > 0), detail TEXT NOT NULL DEFAULT '',
  reporter_name TEXT NOT NULL DEFAULT '', reporter_role TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','waiting','resolved','closed')),
  assignee_id UUID REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, code)
);
CREATE INDEX IF NOT EXISTS idx_tickets_project_status ON support_tickets(project_id, status);
CREATE INDEX IF NOT EXISTS idx_tickets_type ON support_tickets(type);

CREATE TABLE IF NOT EXISTS support_ticket_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  author_id UUID REFERENCES users(id), author_name TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL CHECK (length(trim(body)) > 0), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hq_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  action TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '',
  actor_id UUID REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE project_access_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_ticket_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_audit_events ENABLE ROW LEVEL SECURITY;
-- No permissive policies: service-role/server DAL only until Phase 2 RLS policies are reviewed.
-- Scoped rule to enforce in DAL/RLS: founder/admin all projects; others only project_members rows.
