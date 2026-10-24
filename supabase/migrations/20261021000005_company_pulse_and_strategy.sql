-- Crab HQ — Company Pulse & Strategic Objectives Foundation
-- Version: 20261021000005_company_pulse_and_strategy.sql
-- Description: Establishes company_objectives table for executive strategy alignment,
--              adds origin and source_submission_id to ventures to explicitly track
--              internal vs creator-led ventures, and updates RLS policies.

-- ─── 1. Company Objectives (Strategic Priorities) ────────────────────

CREATE TABLE IF NOT EXISTS company_objectives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    description TEXT NOT NULL DEFAULT '',
    time_horizon TEXT NOT NULL DEFAULT 'Q4 2026',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'achieved', 'paused', 'cancelled')),
    target_metric TEXT NULL,
    current_metric_value TEXT NULL,
    owner_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_company_objectives_id_company UNIQUE (id, company_id)
);

CREATE INDEX IF NOT EXISTS idx_company_objectives_company ON company_objectives(company_id);
CREATE INDEX IF NOT EXISTS idx_company_objectives_status ON company_objectives(status);
CREATE INDEX IF NOT EXISTS idx_company_objectives_owner ON company_objectives(owner_id);

CREATE TRIGGER trg_company_objectives_updated_at
    BEFORE UPDATE ON company_objectives
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 2. Venture Origin & Submission Traceability ──────────────────────

DO $$
BEGIN
    -- Add origin column to ventures if not present
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'ventures' AND column_name = 'origin'
    ) THEN
        ALTER TABLE ventures ADD COLUMN origin TEXT NOT NULL DEFAULT 'internal' CHECK (origin IN ('internal', 'creator'));
        CREATE INDEX idx_ventures_origin ON ventures(origin);
    END IF;

    -- Add source_submission_id column to ventures if not present
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'ventures' AND column_name = 'source_submission_id'
    ) THEN
        ALTER TABLE ventures ADD COLUMN source_submission_id UUID NULL REFERENCES submissions(id) ON DELETE SET NULL;
        CREATE INDEX idx_ventures_source_submission ON ventures(source_submission_id);
    END IF;

    -- Add objective_id column to ventures if not present (strategic linkage)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'ventures' AND column_name = 'objective_id'
    ) THEN
        ALTER TABLE ventures ADD COLUMN objective_id UUID NULL REFERENCES company_objectives(id) ON DELETE SET NULL;
        CREATE INDEX idx_ventures_objective ON ventures(objective_id);
    END IF;
END $$;

-- Update existing ventures converted from submissions to reflect 'creator' origin where applicable
UPDATE ventures v
SET origin = 'creator', source_submission_id = s.id
FROM submissions s
WHERE s.converted_entity_type = 'venture'
  AND s.converted_entity_id = v.id
  AND s.origin = 'external';

-- ─── 3. Row-Level Security on Company Objectives ─────────────────────

ALTER TABLE company_objectives ENABLE ROW LEVEL SECURITY;

-- 3.1 Objectives Read: Company members (founders, admins, managers, members, viewers)
-- Creators cannot see internal strategic company objectives
CREATE POLICY "company_objectives_select_internal" ON company_objectives
    FOR SELECT
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin', 'manager', 'member', 'viewer', 'collaborator')
    );

-- 3.2 Objectives Insert/Update/Delete: Founders and Admins only
CREATE POLICY "company_objectives_modify_admin" ON company_objectives
    FOR ALL
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    )
    WITH CHECK (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    );
