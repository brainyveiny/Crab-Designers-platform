-- Migration 13: Dedicated GitHub Commit History & Reconciliation Schema
-- Establishes permanent persistence for discrete GitHub commits, sync watermarks,
-- pagination indexes, and row-level tenant security.

-- 1. Extend github_repository_mappings with sync watermarks and backfill state
ALTER TABLE github_repository_mappings
  ADD COLUMN IF NOT EXISTS last_known_commit_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_known_commit_sha TEXT,
  ADD COLUMN IF NOT EXISTS last_successful_sync_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_attempted_sync_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sync_status TEXT DEFAULT 'idle',
  ADD COLUMN IF NOT EXISTS sync_error TEXT,
  ADD COLUMN IF NOT EXISTS backfill_status TEXT DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS backfill_progress JSONB DEFAULT '{"page": 1, "total_commits": 0}'::jsonb;

-- 2. Dedicated github_commits table
CREATE TABLE IF NOT EXISTS github_commits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  repository_mapping_id UUID NOT NULL REFERENCES github_repository_mappings(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  github_repo_id BIGINT,
  sha TEXT NOT NULL,
  message TEXT NOT NULL,
  author_name TEXT,
  author_email TEXT,
  author_login TEXT,
  author_avatar_url TEXT,
  committer_name TEXT,
  committer_email TEXT,
  committer_login TEXT,
  authored_at TIMESTAMPTZ NOT NULL,
  committed_at TIMESTAMPTZ NOT NULL,
  html_url TEXT,
  additions INTEGER DEFAULT 0,
  deletions INTEGER DEFAULT 0,
  changed_files TEXT[] DEFAULT '{}',
  raw_metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_github_commits_repo_sha UNIQUE (repository_mapping_id, sha)
);

-- 3. Optimization Indexes for timeline queries and deduplication
CREATE INDEX IF NOT EXISTS idx_gh_commits_repo_committed ON github_commits (repository_mapping_id, committed_at DESC);
CREATE INDEX IF NOT EXISTS idx_gh_commits_project_committed ON github_commits (project_id, committed_at DESC);
CREATE INDEX IF NOT EXISTS idx_gh_commits_sha ON github_commits (sha);
CREATE INDEX IF NOT EXISTS idx_gh_commits_company ON github_commits (company_id);

-- 4. Row Level Security Policies
ALTER TABLE github_commits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "gh_commits_select_internal" ON github_commits;
CREATE POLICY "gh_commits_select_internal" ON github_commits FOR SELECT
  USING (
    company_id = auth_user_company_id() AND
    auth_user_role() = ANY (ARRAY['founder'::text, 'admin'::text, 'manager'::text, 'member'::text, 'viewer'::text, 'collaborator'::text])
  );

DROP POLICY IF EXISTS "gh_commits_modify_admin" ON github_commits;
CREATE POLICY "gh_commits_modify_admin" ON github_commits FOR ALL
  USING (
    company_id = auth_user_company_id() AND
    auth_user_role() = ANY (ARRAY['founder'::text, 'admin'::text])
  )
  WITH CHECK (
    company_id = auth_user_company_id() AND
    auth_user_role() = ANY (ARRAY['founder'::text, 'admin'::text])
  );
