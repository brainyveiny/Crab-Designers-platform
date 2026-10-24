-- Crab HQ — Multi-Venture Foundation, Scoped Roles & RBAC
-- Version: 20261021000002_ventures_and_rbac.sql
-- Description: Establishes ventures table, venture memberships, expanded role templates
--              (viewer, collaborator), cross-company integrity triggers, and venture RLS.

-- ─── 1. Role Constraints Expansion ───────────────────────────────────

-- Expand users.role check constraint to include 'viewer' and 'collaborator'
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('founder', 'admin', 'manager', 'member', 'viewer', 'collaborator'));

-- Expand invitations.role check constraint to match
ALTER TABLE invitations DROP CONSTRAINT IF EXISTS invitations_role_check;
ALTER TABLE invitations ADD CONSTRAINT invitations_role_check
    CHECK (role IN ('admin', 'manager', 'member', 'viewer', 'collaborator'));

-- ─── 2. Ventures Table (Multi-Venture Operating Entity) ──────────────

CREATE TABLE IF NOT EXISTS ventures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    slug TEXT NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'discovery' CHECK (status IN ('discovery', 'validation', 'building', 'scaling', 'paused', 'spun_off', 'archived')),
    lead_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_ventures_id_company UNIQUE (id, company_id),
    CONSTRAINT uq_ventures_slug_company UNIQUE (company_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_ventures_company ON ventures(company_id);
CREATE INDEX IF NOT EXISTS idx_ventures_lead ON ventures(lead_id);
CREATE INDEX IF NOT EXISTS idx_ventures_status ON ventures(status);

CREATE TRIGGER trg_ventures_updated_at
    BEFORE UPDATE ON ventures
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 3. Venture Members (Venture-Level RBAC) ─────────────────────────

CREATE TABLE IF NOT EXISTS venture_members (
    venture_id UUID NOT NULL REFERENCES ventures(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'contributor' CHECK (role IN ('lead', 'contributor', 'viewer')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (venture_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_venture_members_user ON venture_members(user_id);

-- ─── 4. Project-Venture Association ──────────────────────────────────

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'projects' AND column_name = 'venture_id'
    ) THEN
        ALTER TABLE projects ADD COLUMN venture_id UUID NULL;
        ALTER TABLE projects ADD CONSTRAINT fk_projects_venture_company
            FOREIGN KEY (venture_id, company_id)
            REFERENCES ventures(id, company_id)
            ON DELETE SET NULL;
        CREATE INDEX idx_projects_venture ON projects(venture_id);
    END IF;
END $$;

-- ─── 5. Integrity Triggers ───────────────────────────────────────────

-- 5.1 Ensure Venture Lead belongs to the same company
CREATE OR REPLACE FUNCTION validate_venture_lead_same_company()
RETURNS TRIGGER AS $$
DECLARE
    target_comp UUID;
BEGIN
    SELECT company_id INTO target_comp FROM users WHERE id = NEW.lead_id;
    IF target_comp IS NULL OR target_comp != NEW.company_id THEN
        RAISE EXCEPTION 'Cross-company venture lead forbidden: target user company % does not match venture company %', target_comp, NEW.company_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_ventures_lead_company_check ON ventures;
CREATE TRIGGER trg_ventures_lead_company_check
BEFORE INSERT OR UPDATE OF lead_id, company_id ON ventures
FOR EACH ROW EXECUTE FUNCTION validate_venture_lead_same_company();

-- 5.2 Ensure Venture Member belongs to the same company as the venture
CREATE OR REPLACE FUNCTION validate_venture_member_same_company()
RETURNS TRIGGER AS $$
DECLARE
    vent_comp UUID;
    user_comp UUID;
BEGIN
    SELECT company_id INTO vent_comp FROM ventures WHERE id = NEW.venture_id;
    SELECT company_id INTO user_comp FROM users WHERE id = NEW.user_id;

    IF vent_comp IS NULL OR user_comp IS NULL OR vent_comp != user_comp THEN
        RAISE EXCEPTION 'Cross-company venture membership forbidden: venture company % does not match user company %', vent_comp, user_comp;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_venture_members_company_check ON venture_members;
CREATE TRIGGER trg_venture_members_company_check
BEFORE INSERT OR UPDATE ON venture_members
FOR EACH ROW EXECUTE FUNCTION validate_venture_member_same_company();

-- ─── 6. Row-Level Security (RLS) on Ventures ────────────────────────

ALTER TABLE ventures ENABLE ROW LEVEL SECURITY;
ALTER TABLE venture_members ENABLE ROW LEVEL SECURITY;

-- 6.1 Ventures Read: Active members of the company can read ventures
CREATE POLICY "ventures_select_company" ON ventures
    FOR SELECT
    USING (company_id = auth_user_company_id());

-- 6.2 Ventures Insert: Founders and Admins only
CREATE POLICY "ventures_insert_admin" ON ventures
    FOR INSERT
    WITH CHECK (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    );

-- 6.3 Ventures Update: Founders, Admins, or assigned Venture Lead
CREATE POLICY "ventures_update_lead" ON ventures
    FOR UPDATE
    USING (
        company_id = auth_user_company_id()
        AND (
            auth_user_role() IN ('founder', 'admin')
            OR lead_id = auth_user_id()
        )
    )
    WITH CHECK (company_id = auth_user_company_id());

-- 6.4 Ventures Delete: Founders only
CREATE POLICY "ventures_delete_founder" ON ventures
    FOR DELETE
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() = 'founder'
    );

-- 6.5 Venture Members Read: Company members
CREATE POLICY "venture_members_select_company" ON venture_members
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM ventures v
            WHERE v.id = venture_members.venture_id
            AND v.company_id = auth_user_company_id()
        )
    );

-- 6.6 Venture Members Insert/Update/Delete: Founders, Admins, or Venture Lead
CREATE POLICY "venture_members_modify_lead" ON venture_members
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM ventures v
            WHERE v.id = venture_members.venture_id
            AND v.company_id = auth_user_company_id()
            AND (
                auth_user_role() IN ('founder', 'admin')
                OR v.lead_id = auth_user_id()
            )
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM ventures v
            WHERE v.id = venture_members.venture_id
            AND v.company_id = auth_user_company_id()
            AND (
                auth_user_role() IN ('founder', 'admin')
                OR v.lead_id = auth_user_id()
            )
        )
    );

-- ─── 7. Synchronize Existing Divisions into Ventures ─────────────────

INSERT INTO ventures (id, company_id, name, slug, description, status, lead_id, created_at, updated_at)
SELECT
    d.id,
    d.company_id,
    d.name,
    LOWER(REGEXP_REPLACE(d.name, '[^a-zA-Z0-9]+', '-', 'g')),
    d.description,
    'building',
    d.owner_id,
    d.created_at,
    d.updated_at
FROM divisions d
ON CONFLICT (id) DO NOTHING;

-- Populate lead membership for all existing venture leads
INSERT INTO venture_members (venture_id, user_id, role, joined_at)
SELECT v.id, v.lead_id, 'lead', v.created_at
FROM ventures v
ON CONFLICT (venture_id, user_id) DO NOTHING;

-- Link existing projects to ventures
UPDATE projects p
SET venture_id = p.division_id
WHERE p.division_id IS NOT NULL AND p.venture_id IS NULL;
