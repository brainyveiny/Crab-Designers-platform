-- Crab Designer Platform — Core Relational Database Migration
-- Version: 20261021000000_core_schema.sql
-- Description: Minimal, production-grade relational foundation establishing enterprise multi-tenancy,
--              single-threaded ownership, work items, entries, decisions, metrics, and audit logs.
-- Note on Security: In accordance with Milestone 2, this file establishes structural integrity,
--                   keys, constraints, and indexes. Row-Level Security (RLS) policies and authentication
--                   gates belong to Milestone 3.

-- ─── 0. Utility Functions ──────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ─── 1. Companies (Multi-Venture Umbrella Tenant) ──────────────────

CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_companies_updated_at
    BEFORE UPDATE ON companies
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 2. Users (Corporate Directory & Roles) ─────────────────────────

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    email TEXT NOT NULL UNIQUE CHECK (email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    avatar_url TEXT NULL,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('founder', 'manager', 'member', 'admin')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'suspended', 'deactivated')),
    timezone TEXT NOT NULL DEFAULT 'America/Los_Angeles',
    preferences JSONB NOT NULL DEFAULT '{"theme": "dark", "reduceTransparency": false, "reduceMotion": false, "sidebarCollapsed": false, "defaultVisibility": "private", "notificationsEnabled": true}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_company ON users(company_id);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 3. Divisions (Business Verticals) ──────────────────────────────

CREATE TABLE divisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    description TEXT NOT NULL DEFAULT '',
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_divisions_id_company UNIQUE (id, company_id)
);

CREATE INDEX idx_divisions_company ON divisions(company_id);
CREATE INDEX idx_divisions_owner ON divisions(owner_id);

CREATE TRIGGER trg_divisions_updated_at
    BEFORE UPDATE ON divisions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 4. Projects (Initiatives with Single-Threaded DRI) ─────────────

CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    division_id UUID NULL,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    purpose TEXT NOT NULL DEFAULT '',
    stage INTEGER NOT NULL DEFAULT 1 CHECK (stage >= 1 AND stage <= 7),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'active', 'paused', 'completed', 'archived')),
    visibility TEXT NOT NULL DEFAULT 'company' CHECK (visibility IN ('private', 'project', 'company')),
    color TEXT NOT NULL DEFAULT 'slate',
    icon TEXT NOT NULL DEFAULT 'Folder',
    enabled_sections TEXT[] NOT NULL DEFAULT ARRAY['overview', 'work', 'updates', 'notes', 'research', 'decisions', 'metrics', 'history'],
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_projects_id_company UNIQUE (id, company_id),
    CONSTRAINT fk_projects_division_company FOREIGN KEY (division_id, company_id)
        REFERENCES divisions(id, company_id) ON DELETE SET NULL
);

CREATE INDEX idx_projects_company ON projects(company_id);
CREATE INDEX idx_projects_owner ON projects(owner_id);
CREATE INDEX idx_projects_division ON projects(division_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_stage ON projects(stage);

CREATE TRIGGER trg_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 5. Project Members (Project-Level RBAC) ────────────────────────

CREATE TABLE project_members (
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'contributor' CHECK (role IN ('owner', 'manager', 'contributor', 'viewer')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (project_id, user_id)
);

CREATE INDEX idx_project_members_user ON project_members(user_id);

-- ─── 6. Work Items (Tasks, Milestones, Blockers, Experiments) ───────

CREATE TABLE work_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL,
    company_id UUID NOT NULL,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    description TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL DEFAULT 'task' CHECK (type IN ('task', 'milestone', 'experiment', 'deliverable', 'blocker')),
    status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'in_review', 'done', 'blocked', 'cancelled')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('urgent', 'high', 'medium', 'low')),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    due_date TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_work_items_project_company FOREIGN KEY (project_id, company_id)
        REFERENCES projects(id, company_id) ON DELETE CASCADE
);

CREATE INDEX idx_work_items_project ON work_items(project_id);
CREATE INDEX idx_work_items_company ON work_items(company_id);
CREATE INDEX idx_work_items_owner ON work_items(owner_id);
CREATE INDEX idx_work_items_status ON work_items(status);
CREATE INDEX idx_work_items_priority ON work_items(priority);
CREATE INDEX idx_work_items_type ON work_items(type);
CREATE INDEX idx_work_items_due_date ON work_items(due_date);

CREATE TRIGGER trg_work_items_updated_at
    BEFORE UPDATE ON work_items
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 7. Work Item Dependencies (Directed Acyclic Graph) ─────────────

CREATE TABLE work_item_dependencies (
    blocked_id UUID NOT NULL REFERENCES work_items(id) ON DELETE CASCADE,
    blocker_id UUID NOT NULL REFERENCES work_items(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (blocked_id, blocker_id),
    CONSTRAINT chk_no_self_dependency CHECK (blocked_id != blocker_id)
);

CREATE INDEX idx_work_item_deps_blocker ON work_item_dependencies(blocker_id);

-- ─── 8. Entries (Notes, Updates, Research, Decisions) ───────────────

CREATE TABLE entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    project_id UUID NULL REFERENCES projects(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    type TEXT NOT NULL CHECK (type IN ('note', 'update', 'research', 'decision', 'meeting', 'change')),
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    content TEXT NOT NULL DEFAULT '',
    visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'project', 'company')),
    published_at TIMESTAMPTZ NULL,
    version_count INTEGER NOT NULL DEFAULT 1 CHECK (version_count >= 1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_entries_project ON entries(project_id);
CREATE INDEX idx_entries_company ON entries(company_id);
CREATE INDEX idx_entries_author_visibility ON entries(author_id, visibility);
CREATE INDEX idx_entries_type ON entries(type);

CREATE TRIGGER trg_entries_updated_at
    BEFORE UPDATE ON entries
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 9. Decisions (Crab Decision Records Extending Entries) ─────────

CREATE TABLE decisions (
    entry_id UUID PRIMARY KEY REFERENCES entries(id) ON DELETE CASCADE,
    reversibility TEXT NOT NULL CHECK (reversibility IN ('type_1', 'type_2')),
    status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('draft', 'proposed', 'approved', 'rejected', 'superseded')),
    approver_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    decided_at TIMESTAMPTZ NULL,
    rationale TEXT NULL,
    superseded_by UUID NULL REFERENCES decisions(entry_id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_decisions_status ON decisions(status);
CREATE INDEX idx_decisions_approver ON decisions(approver_id);
CREATE INDEX idx_decisions_reversibility ON decisions(reversibility);

-- ─── 10. Metrics (Workspace Performance Indicators) ─────────────────

CREATE TABLE metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    category TEXT NOT NULL CHECK (category IN ('reach', 'engagement', 'adoption', 'business')),
    target_value NUMERIC NULL,
    current_value NUMERIC NULL,
    unit TEXT NOT NULL DEFAULT '',
    period TEXT NOT NULL DEFAULT 'monthly',
    freshness TEXT NOT NULL DEFAULT 'fresh' CHECK (freshness IN ('fresh', 'stale', 'unavailable')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_metrics_project ON metrics(project_id);
CREATE INDEX idx_metrics_category ON metrics(category);

CREATE TRIGGER trg_metrics_updated_at
    BEFORE UPDATE ON metrics
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 11. Audit Logs (Append-Oriented Event Audit Trail) ─────────────
-- Note on retention: entity_id is intentionally scalar TEXT (not foreign key cascade)
-- so that historical audit snapshots survive project or task deletion.

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    actor_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL CHECK (action IN ('create', 'update', 'delete', 'archive', 'restore', 'status_change', 'login', 'permission_change')),
    entity_type TEXT NOT NULL CHECK (length(trim(entity_type)) > 0),
    entity_id TEXT NOT NULL CHECK (length(trim(entity_id)) > 0),
    before_state JSONB NULL,
    after_state JSONB NULL,
    ip_address TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_company_time ON audit_logs(company_id, created_at DESC);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id);
