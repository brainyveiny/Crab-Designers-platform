-- Crab HQ — Strategy Priority & GitHub Engineering Traceability
-- Version: 20261021000006_strategy_and_github_traceability.sql
-- Description: Adds priority to company_objectives, establishes github_repository_mappings
--              and engineering_events tables with idempotent delivery and strict RLS.

-- ─── 1. Add Priority to Company Objectives ────────────────────────────

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'company_objectives' AND column_name = 'priority'
    ) THEN
        ALTER TABLE company_objectives ADD COLUMN priority TEXT NOT NULL DEFAULT 'medium'
            CHECK (priority IN ('critical', 'high', 'medium', 'low'));
        CREATE INDEX idx_company_objectives_priority ON company_objectives(priority);
    END IF;
END $$;

-- ─── 2. GitHub Repository Mappings ────────────────────────────────────

CREATE TABLE IF NOT EXISTS github_repository_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    venture_id UUID NOT NULL REFERENCES ventures(id) ON DELETE CASCADE,
    project_id UUID NULL REFERENCES projects(id) ON DELETE SET NULL,
    repository_owner TEXT NOT NULL CHECK (length(trim(repository_owner)) > 0),
    repository_name TEXT NOT NULL CHECK (length(trim(repository_name)) > 0),
    github_repo_id BIGINT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'revoked')),
    auto_milestone_rules JSONB NOT NULL DEFAULT '{"auto_close_milestones": false}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_github_repo UNIQUE (repository_owner, repository_name),
    CONSTRAINT uq_github_repo_venture UNIQUE (venture_id, repository_owner, repository_name)
);

CREATE INDEX IF NOT EXISTS idx_gh_repo_company ON github_repository_mappings(company_id);
CREATE INDEX IF NOT EXISTS idx_gh_repo_venture ON github_repository_mappings(venture_id);
CREATE INDEX IF NOT EXISTS idx_gh_repo_lookup ON github_repository_mappings(repository_owner, repository_name);

CREATE TRIGGER trg_github_repository_mappings_updated_at
    BEFORE UPDATE ON github_repository_mappings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 3. Engineering Evidence Events (Idempotent Traceability) ────────

CREATE TABLE IF NOT EXISTS engineering_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    repository_mapping_id UUID NOT NULL REFERENCES github_repository_mappings(id) ON DELETE CASCADE,
    venture_id UUID NOT NULL REFERENCES ventures(id) ON DELETE CASCADE,
    project_id UUID NULL REFERENCES projects(id) ON DELETE SET NULL,
    work_item_id UUID NULL REFERENCES work_items(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL CHECK (event_type IN ('push', 'pull_request', 'workflow_run', 'release')),
    action TEXT NOT NULL DEFAULT 'received',
    delivery_id TEXT NOT NULL,
    sender_login TEXT NOT NULL,
    reference_id TEXT NULL,
    reference_title TEXT NULL,
    reference_url TEXT NULL,
    work_item_code TEXT NULL,
    verified BOOLEAN NOT NULL DEFAULT true,
    raw_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_engineering_delivery UNIQUE (delivery_id)
);

CREATE INDEX IF NOT EXISTS idx_eng_events_delivery ON engineering_events(delivery_id);
CREATE INDEX IF NOT EXISTS idx_eng_events_venture ON engineering_events(venture_id);
CREATE INDEX IF NOT EXISTS idx_eng_events_work_item ON engineering_events(work_item_id);
CREATE INDEX IF NOT EXISTS idx_eng_events_created ON engineering_events(created_at DESC);

-- ─── 4. Row-Level Security ───────────────────────────────────────────

ALTER TABLE github_repository_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE engineering_events ENABLE ROW LEVEL SECURITY;

-- 4.1 Repository Mappings Read: Internal members of the organization
CREATE POLICY "gh_mappings_select_internal" ON github_repository_mappings
    FOR SELECT
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin', 'manager', 'member', 'viewer', 'collaborator')
    );

-- 4.2 Repository Mappings Write: Founders and Admins only
CREATE POLICY "gh_mappings_modify_admin" ON github_repository_mappings
    FOR ALL
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    )
    WITH CHECK (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    );

-- 4.3 Engineering Events Read: Internal members
CREATE POLICY "eng_events_select_internal" ON engineering_events
    FOR SELECT
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin', 'manager', 'member', 'viewer', 'collaborator')
    );

-- 4.4 Engineering Events Insert: Handled by server webhook service
CREATE POLICY "eng_events_insert_server" ON engineering_events
    FOR INSERT
    WITH CHECK (
        company_id = auth_user_company_id()
        OR auth_user_role() IN ('founder', 'admin')
    );
