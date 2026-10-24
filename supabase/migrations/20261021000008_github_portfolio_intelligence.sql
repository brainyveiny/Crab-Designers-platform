-- Crab Designer Platform — GitHub Portfolio Intelligence & Account Connectors
-- Version: 20261021000008_github_portfolio_intelligence.sql
-- Description: Establishes github_account_connections for OAuth/App authorization,
--              expands projects with GitHub immutable repository mapping,
--              creates project_intelligence for source-grounded README & activity insights,
--              and hardens Row-Level Security across company tenants.

-- ─── 1. GitHub Account Connections (OAuth / User Authorization) ─────────

CREATE TABLE IF NOT EXISTS github_account_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    github_user_id BIGINT NOT NULL,
    github_username TEXT NOT NULL CHECK (length(trim(github_username)) > 0),
    avatar_url TEXT NULL,
    scopes TEXT[] NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'expired')),
    encrypted_access_token TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_github_account_company UNIQUE (company_id, github_user_id)
);

CREATE INDEX IF NOT EXISTS idx_gh_connections_company ON github_account_connections(company_id);
CREATE INDEX IF NOT EXISTS idx_gh_connections_user ON github_account_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_gh_connections_status ON github_account_connections(status);

CREATE TRIGGER trg_github_account_connections_updated_at
    BEFORE UPDATE ON github_account_connections
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 2. Expand Projects with Immutable GitHub Repository Linkage ───────

DO $$
BEGIN
    -- Immutable GitHub repository ID
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'projects' AND column_name = 'github_repo_id'
    ) THEN
        ALTER TABLE projects ADD COLUMN github_repo_id BIGINT NULL UNIQUE;
        CREATE INDEX idx_projects_gh_repo_id ON projects(github_repo_id);
    END IF;

    -- GitHub owner (e.g. org or user login)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'projects' AND column_name = 'github_owner'
    ) THEN
        ALTER TABLE projects ADD COLUMN github_owner TEXT NULL;
    END IF;

    -- GitHub repository name
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'projects' AND column_name = 'github_repo_name'
    ) THEN
        ALTER TABLE projects ADD COLUMN github_repo_name TEXT NULL;
        CREATE INDEX idx_projects_gh_owner_repo ON projects(github_owner, github_repo_name);
    END IF;

    -- GitHub repository URL
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'projects' AND column_name = 'github_repo_url'
    ) THEN
        ALTER TABLE projects ADD COLUMN github_repo_url TEXT NULL;
    END IF;

    -- GitHub default branch
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'projects' AND column_name = 'github_default_branch'
    ) THEN
        ALTER TABLE projects ADD COLUMN github_default_branch TEXT NOT NULL DEFAULT 'main';
    END IF;

    -- GitHub visibility
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'projects' AND column_name = 'github_visibility'
    ) THEN
        ALTER TABLE projects ADD COLUMN github_visibility TEXT NOT NULL DEFAULT 'public'
            CHECK (github_visibility IN ('public', 'private', 'internal'));
    END IF;

    -- GitHub pushed_at
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'projects' AND column_name = 'github_pushed_at'
    ) THEN
        ALTER TABLE projects ADD COLUMN github_pushed_at TIMESTAMPTZ NULL;
    END IF;

    -- GitHub last sync timestamp
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'projects' AND column_name = 'github_synced_at'
    ) THEN
        ALTER TABLE projects ADD COLUMN github_synced_at TIMESTAMPTZ NULL;
    END IF;

    -- GitHub synchronization status
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'projects' AND column_name = 'github_sync_status'
    ) THEN
        ALTER TABLE projects ADD COLUMN github_sync_status TEXT NOT NULL DEFAULT 'pending'
            CHECK (github_sync_status IN ('pending', 'connected', 'syncing', 'error', 'revoked'));
        CREATE INDEX idx_projects_gh_sync_status ON projects(github_sync_status);
    END IF;

    -- GitHub sync error message
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'projects' AND column_name = 'github_sync_error'
    ) THEN
        ALTER TABLE projects ADD COLUMN github_sync_error TEXT NULL;
    END IF;
END $$;

-- ─── 3. Project Intelligence Table ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS project_intelligence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    readme_raw TEXT NULL,
    readme_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    observed_metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
    maturity_assessment JSONB NOT NULL DEFAULT '{}'::jsonb,
    provenance JSONB NOT NULL DEFAULT '{}'::jsonb,
    user_corrections JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_project_intelligence_project UNIQUE (project_id)
);

CREATE INDEX IF NOT EXISTS idx_project_intel_company ON project_intelligence(company_id);
CREATE INDEX IF NOT EXISTS idx_project_intel_project ON project_intelligence(project_id);

CREATE TRIGGER trg_project_intelligence_updated_at
    BEFORE UPDATE ON project_intelligence
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 4. Row-Level Security ───────────────────────────────────────────

ALTER TABLE github_account_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_intelligence ENABLE ROW LEVEL SECURITY;

-- 4.1 GitHub Account Connections: Read/Write restricted to Founders & Admins
CREATE POLICY "gh_connections_select_admin" ON github_account_connections
    FOR SELECT
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    );

CREATE POLICY "gh_connections_modify_admin" ON github_account_connections
    FOR ALL
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    )
    WITH CHECK (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    );

-- 4.2 Project Intelligence: Read by internal company members
CREATE POLICY "project_intel_select_internal" ON project_intelligence
    FOR SELECT
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin', 'manager', 'member', 'viewer', 'collaborator')
    );

-- 4.3 Project Intelligence: Modifiable by Founders & Admins
CREATE POLICY "project_intel_modify_admin" ON project_intelligence
    FOR ALL
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    )
    WITH CHECK (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    );

-- 4.4 Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON github_account_connections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON project_intelligence TO authenticated;
GRANT ALL ON github_account_connections TO service_role;
GRANT ALL ON project_intelligence TO service_role;

COMMENT ON TABLE github_account_connections IS
'OAuth / App account authorizations for GitHub repository discovery and portfolio synchronization. Access tokens are encrypted and managed server-only.';

COMMENT ON TABLE project_intelligence IS
'Source-grounded intelligence extracted from README files, commits, pull requests, issues, and releases with full provenance.';
