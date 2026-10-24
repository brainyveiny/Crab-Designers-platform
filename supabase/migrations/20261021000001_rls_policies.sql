-- Crab Designer Platform — Row-Level Security (RLS) & Authorization Policies
-- Version: 20261021000001_rls_policies.sql
-- Description: Enforces multi-tenant isolation, role-based authorization, private note isolation,
--              audit log immutability, and cross-company boundary guards.

-- ─── 1. Schema Hardening & Invitations Table ────────────────────────

-- 1.1 Invitations Table (Administrative Provisioning)
CREATE TABLE IF NOT EXISTS invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    email TEXT NOT NULL CHECK (email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'),
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('manager', 'member', 'admin')),
    invited_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
    accepted_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invitations_company ON invitations(company_id);
CREATE INDEX IF NOT EXISTS idx_invitations_email ON invitations(email);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON invitations(token);
CREATE UNIQUE INDEX IF NOT EXISTS idx_invitations_active_email ON invitations(company_id, lower(email)) WHERE accepted_at IS NULL;

-- 1.2 Prevent cross-company entries via composite foreign key
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_entries_project_company'
    ) THEN
        ALTER TABLE entries
        ADD CONSTRAINT fk_entries_project_company
        FOREIGN KEY (project_id, company_id)
        REFERENCES projects(id, company_id)
        ON DELETE CASCADE;
    END IF;
END $$;

-- 1.3 Trigger: Validate project members belong to the same company
CREATE OR REPLACE FUNCTION validate_project_member_same_company()
RETURNS TRIGGER AS $$
DECLARE
    project_comp UUID;
    user_comp UUID;
BEGIN
    SELECT company_id INTO project_comp FROM projects WHERE id = NEW.project_id;
    SELECT company_id INTO user_comp FROM users WHERE id = NEW.user_id;

    IF project_comp IS NULL OR user_comp IS NULL OR project_comp != user_comp THEN
        RAISE EXCEPTION 'Cross-company project membership forbidden: project company % does not match user company %', project_comp, user_comp;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_project_members_company_check ON project_members;
CREATE TRIGGER trg_project_members_company_check
BEFORE INSERT OR UPDATE ON project_members
FOR EACH ROW EXECUTE FUNCTION validate_project_member_same_company();

-- 1.4 Trigger: Validate owner belongs to the same company (M3-SEC-03)
CREATE OR REPLACE FUNCTION validate_owner_same_company()
RETURNS TRIGGER AS $$
DECLARE
    target_comp UUID;
BEGIN
    SELECT company_id INTO target_comp FROM users WHERE id = NEW.owner_id;
    IF target_comp IS NULL OR target_comp != NEW.company_id THEN
        RAISE EXCEPTION 'Cross-company owner assignment forbidden: target user company % does not match entity company %', target_comp, NEW.company_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_projects_owner_company_check ON projects;
CREATE TRIGGER trg_projects_owner_company_check
BEFORE INSERT OR UPDATE OF owner_id, company_id ON projects
FOR EACH ROW EXECUTE FUNCTION validate_owner_same_company();

DROP TRIGGER IF EXISTS trg_divisions_owner_company_check ON divisions;
CREATE TRIGGER trg_divisions_owner_company_check
BEFORE INSERT OR UPDATE OF owner_id, company_id ON divisions
FOR EACH ROW EXECUTE FUNCTION validate_owner_same_company();

DROP TRIGGER IF EXISTS trg_work_items_owner_company_check ON work_items;
CREATE TRIGGER trg_work_items_owner_company_check
BEFORE INSERT OR UPDATE OF owner_id, company_id ON work_items
FOR EACH ROW EXECUTE FUNCTION validate_owner_same_company();

-- 1.5 Trigger: Validate work item dependencies belong to the same company (M3-SEC-05)
CREATE OR REPLACE FUNCTION validate_work_item_dependency_same_company()
RETURNS TRIGGER AS $$
DECLARE
    blocked_comp UUID;
    blocker_comp UUID;
BEGIN
    SELECT company_id INTO blocked_comp FROM work_items WHERE id = NEW.blocked_id;
    SELECT company_id INTO blocker_comp FROM work_items WHERE id = NEW.blocker_id;

    IF blocked_comp IS NULL OR blocker_comp IS NULL OR blocked_comp != blocker_comp THEN
        RAISE EXCEPTION 'Cross-company work item dependencies forbidden: blocked item company % does not match blocker item company %', blocked_comp, blocker_comp;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_work_item_dependencies_company_check ON work_item_dependencies;
CREATE TRIGGER trg_work_item_dependencies_company_check
BEFORE INSERT OR UPDATE ON work_item_dependencies
FOR EACH ROW EXECUTE FUNCTION validate_work_item_dependency_same_company();

-- 1.6 Trigger: Prevent unauthorized user self-update of role, company_id, or status
CREATE OR REPLACE FUNCTION prevent_unauthorized_user_self_update()
RETURNS TRIGGER AS $$
BEGIN
    -- If the executing user is modifying their own record
    IF NEW.id = auth_user_id() THEN
        IF NEW.role != OLD.role THEN
            RAISE EXCEPTION 'Users cannot elevate or change their own role';
        END IF;
        IF NEW.company_id != OLD.company_id THEN
            RAISE EXCEPTION 'Users cannot change their company membership';
        END IF;
        IF NEW.status != OLD.status AND OLD.role NOT IN ('founder', 'admin') THEN
            RAISE EXCEPTION 'Users cannot change their account status';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_prevent_unauthorized_user_self_update ON users;
CREATE TRIGGER trg_prevent_unauthorized_user_self_update
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION prevent_unauthorized_user_self_update();

-- ─── 2. Security-Definer Helper Functions (Search-Path Hardened) ───

-- 2.0 Ensure auth schema and auth.uid() compatibility stub for local test environments
CREATE SCHEMA IF NOT EXISTS auth;

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS UUID AS $$
    SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID;
$$ LANGUAGE sql STABLE;

-- 2.1 Get authenticated user ID (compatible with Supabase auth.uid() or test JWT)
CREATE OR REPLACE FUNCTION auth_user_id()
RETURNS UUID AS $$
    SELECT auth.uid();
$$ LANGUAGE sql STABLE;

-- 2.2 Get authenticated user's company ID (requires status = 'active')
CREATE OR REPLACE FUNCTION auth_user_company_id()
RETURNS UUID AS $$
    SELECT company_id FROM public.users
    WHERE id = auth_user_id() AND status = 'active';
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 2.3 Get authenticated user's role (requires status = 'active')
CREATE OR REPLACE FUNCTION auth_user_role()
RETURNS TEXT AS $$
    SELECT role FROM public.users
    WHERE id = auth_user_id() AND status = 'active';
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 2.4 Check if user is a member of the project
CREATE OR REPLACE FUNCTION is_project_member(p_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.project_members
        WHERE project_id = p_id AND user_id = auth_user_id()
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 2.5 Check if project is readable by current user
CREATE OR REPLACE FUNCTION is_project_readable(p_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.projects
        WHERE id = p_id
          AND company_id = auth_user_company_id()
          AND (
              visibility = 'company'
              OR owner_id = auth_user_id()
              OR is_project_member(p_id)
              OR auth_user_role() = 'founder'
          )
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 2.6 Check if user has administrative or leadership rights over project (Recursion Safe)
CREATE OR REPLACE FUNCTION is_project_lead(p_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.projects p
        WHERE p.id = p_id
          AND p.company_id = auth_user_company_id()
          AND (
              p.owner_id = auth_user_id()
              OR auth_user_role() IN ('founder', 'admin')
              OR EXISTS (
                  SELECT 1 FROM public.project_members pm
                  WHERE pm.project_id = p_id
                    AND pm.user_id = auth_user_id()
                    AND pm.role IN ('owner', 'manager')
              )
          )
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- ─── 3. Enable RLS on All Tables ────────────────────────────────────

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_item_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;

-- ─── 4. Companies Policies ──────────────────────────────────────────

CREATE POLICY "companies_select_same_company" ON companies
    FOR SELECT
    USING (id = auth_user_company_id());

CREATE POLICY "companies_update_founder" ON companies
    FOR UPDATE
    USING (id = auth_user_company_id() AND auth_user_role() = 'founder')
    WITH CHECK (id = auth_user_company_id() AND auth_user_role() = 'founder');

-- ─── 5. Users Policies ──────────────────────────────────────────────

-- Users can view active directory of their own company
CREATE POLICY "users_select_same_company" ON users
    FOR SELECT
    USING (company_id = auth_user_company_id());

-- Users can update their own display name, avatar, timezone, and preferences
-- Crucial: Role, company_id, and status cannot be modified by ordinary users
CREATE POLICY "users_update_own_profile" ON users
    FOR UPDATE
    USING (id = auth_user_id())
    WITH CHECK (
        id = auth_user_id()
        AND company_id = auth_user_company_id()
        AND role = auth_user_role()
    );

-- Admins and founders can update other user roles or statuses within their company
CREATE POLICY "users_admin_update" ON users
    FOR UPDATE
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
        AND id != auth_user_id() -- Cannot elevate self
    )
    WITH CHECK (
        company_id = auth_user_company_id()
    );

-- ─── 6. Divisions Policies ──────────────────────────────────────────

CREATE POLICY "divisions_select_same_company" ON divisions
    FOR SELECT
    USING (company_id = auth_user_company_id());

CREATE POLICY "divisions_write_admin_founder" ON divisions
    FOR ALL
    USING (company_id = auth_user_company_id() AND auth_user_role() IN ('founder', 'admin'))
    WITH CHECK (company_id = auth_user_company_id() AND auth_user_role() IN ('founder', 'admin'));

-- ─── 7. Projects Policies ───────────────────────────────────────────

CREATE POLICY "projects_select" ON projects
    FOR SELECT
    USING (
        company_id = auth_user_company_id()
        AND (
            visibility = 'company'
            OR owner_id = auth_user_id()
            OR is_project_member(id)
            OR auth_user_role() = 'founder'
        )
    );

CREATE POLICY "projects_insert" ON projects
    FOR INSERT
    WITH CHECK (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin', 'manager')
    );

CREATE POLICY "projects_update" ON projects
    FOR UPDATE
    USING (
        company_id = auth_user_company_id()
        AND is_project_lead(id)
    )
    WITH CHECK (
        company_id = auth_user_company_id()
    );

CREATE POLICY "projects_delete" ON projects
    FOR DELETE
    USING (
        company_id = auth_user_company_id()
        AND (owner_id = auth_user_id() OR auth_user_role() = 'founder')
    );

-- ─── 8. Project Members Policies ────────────────────────────────────

CREATE POLICY "project_members_select" ON project_members
    FOR SELECT
    USING (is_project_readable(project_id));

CREATE POLICY "project_members_manage" ON project_members
    FOR ALL
    USING (is_project_lead(project_id))
    WITH CHECK (is_project_lead(project_id));

-- ─── 9. Work Items Policies ─────────────────────────────────────────

CREATE POLICY "work_items_select" ON work_items
    FOR SELECT
    USING (is_project_readable(project_id));

CREATE POLICY "work_items_insert" ON work_items
    FOR INSERT
    WITH CHECK (
        company_id = auth_user_company_id()
        AND is_project_readable(project_id)
        AND (
            is_project_member(project_id)
            OR auth_user_role() IN ('founder', 'admin', 'manager')
        )
    );

CREATE POLICY "work_items_update" ON work_items
    FOR UPDATE
    USING (
        company_id = auth_user_company_id()
        AND is_project_readable(project_id)
        AND (
            owner_id = auth_user_id()
            OR is_project_member(project_id)
            OR auth_user_role() IN ('founder', 'admin')
        )
    )
    WITH CHECK (
        company_id = auth_user_company_id()
        AND is_project_readable(project_id)
        AND (
            is_project_member(project_id)
            OR auth_user_role() IN ('founder', 'admin', 'manager')
        )
    );

CREATE POLICY "work_items_delete" ON work_items
    FOR DELETE
    USING (
        company_id = auth_user_company_id()
        AND (
            owner_id = auth_user_id()
            OR auth_user_role() IN ('founder', 'admin')
            OR EXISTS (
                SELECT 1 FROM projects
                WHERE projects.id = work_items.project_id
                  AND projects.owner_id = auth_user_id()
            )
        )
    );

-- ─── 10. Work Item Dependencies Policies ────────────────────────────

CREATE POLICY "work_item_deps_select" ON work_item_dependencies
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM work_items wi
            WHERE wi.id = work_item_dependencies.blocked_id
              AND is_project_readable(wi.project_id)
        )
    );

CREATE POLICY "work_item_deps_manage" ON work_item_dependencies
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM work_items wi
            WHERE wi.id = work_item_dependencies.blocked_id
              AND is_project_readable(wi.project_id)
              AND (
                  wi.owner_id = auth_user_id()
                  OR is_project_member(wi.project_id)
                  OR auth_user_role() IN ('founder', 'admin')
              )
        )
    );

-- ─── 11. Entries Policies (Private Note Isolation) ──────────────────

-- SELECT:
-- 1. Private entries: author ONLY (even founders/admins cannot view).
-- 2. Project entries: project members and founders within the same company.
-- 3. Company entries: all active members in the same company.
CREATE POLICY "entries_select" ON entries
    FOR SELECT
    USING (
        company_id = auth_user_company_id()
        AND (
            (visibility = 'private' AND author_id = auth_user_id())
            OR (visibility = 'project' AND (is_project_member(project_id) OR auth_user_role() = 'founder'))
            OR (visibility = 'company')
        )
    );

CREATE POLICY "entries_insert" ON entries
    FOR INSERT
    WITH CHECK (
        company_id = auth_user_company_id()
        AND author_id = auth_user_id()
        AND (
            project_id IS NULL
            OR is_project_readable(project_id)
        )
    );

CREATE POLICY "entries_update" ON entries
    FOR UPDATE
    USING (
        company_id = auth_user_company_id()
        AND author_id = auth_user_id()
    )
    WITH CHECK (
        company_id = auth_user_company_id()
        AND author_id = auth_user_id()
    );

CREATE POLICY "entries_delete" ON entries
    FOR DELETE
    USING (
        company_id = auth_user_company_id()
        AND author_id = auth_user_id()
    );

-- ─── 12. Decisions Policies ─────────────────────────────────────────

CREATE POLICY "decisions_select" ON decisions
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM entries
            WHERE entries.id = decisions.entry_id
              AND entries.company_id = auth_user_company_id()
              AND (
                  (entries.visibility = 'private' AND entries.author_id = auth_user_id())
                  OR (entries.visibility = 'project' AND (is_project_member(entries.project_id) OR auth_user_role() = 'founder'))
                  OR (entries.visibility = 'company')
              )
        )
    );

CREATE POLICY "decisions_insert" ON decisions
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM entries
            WHERE entries.id = decisions.entry_id
              AND entries.company_id = auth_user_company_id()
              AND (entries.author_id = auth_user_id() OR auth_user_role() IN ('founder', 'admin', 'manager'))
        )
    );

CREATE POLICY "decisions_update" ON decisions
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM entries
            WHERE entries.id = decisions.entry_id
              AND entries.company_id = auth_user_company_id()
              AND (
                  entries.author_id = auth_user_id()
                  OR auth_user_role() IN ('founder', 'admin')
                  OR (approver_id = auth_user_id())
              )
        )
    );

-- 12.1 Trigger: Enforce Decision Approval Authority (M3-SEC-02)
-- Only founders, administrators, or the parent project owner can approve or reject decisions
CREATE OR REPLACE FUNCTION enforce_decision_approval_authority()
RETURNS TRIGGER AS $$
DECLARE
    p_owner UUID;
BEGIN
    IF (NEW.status IN ('approved', 'rejected') AND (OLD.status IS DISTINCT FROM NEW.status))
       OR (NEW.approver_id IS DISTINCT FROM OLD.approver_id AND NEW.approver_id IS NOT NULL) THEN

        IF auth_user_role() IN ('founder', 'admin') THEN
            RETURN NEW;
        END IF;

        SELECT p.owner_id INTO p_owner
        FROM entries e
        JOIN projects p ON p.id = e.project_id
        WHERE e.id = NEW.entry_id;

        IF p_owner IS NOT NULL AND p_owner = auth_user_id() THEN
            RETURN NEW;
        END IF;

        RAISE EXCEPTION 'Unauthorized decision approval: caller must be a founder, admin, or project owner';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_enforce_decision_approval_authority ON decisions;
CREATE TRIGGER trg_enforce_decision_approval_authority
BEFORE UPDATE ON decisions
FOR EACH ROW
EXECUTE FUNCTION enforce_decision_approval_authority();

-- ─── 13. Metrics Policies ───────────────────────────────────────────

CREATE POLICY "metrics_select" ON metrics
    FOR SELECT
    USING (is_project_readable(project_id));

CREATE POLICY "metrics_manage" ON metrics
    FOR ALL
    USING (
        is_project_readable(project_id)
        AND (
            is_project_member(project_id)
            OR auth_user_role() IN ('founder', 'admin', 'manager')
        )
    );

-- ─── 14. Audit Logs Policies (Append-Only & Untamperable) ───────────

-- Only Founders and Admins can view audit logs for their company
CREATE POLICY "audit_logs_select_admin" ON audit_logs
    FOR SELECT
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    );

-- Authenticated users can insert audit logs for their company with themselves as actor
CREATE POLICY "audit_logs_insert_actor" ON audit_logs
    FOR INSERT
    WITH CHECK (
        company_id = auth_user_company_id()
        AND (actor_id = auth_user_id() OR actor_id IS NULL)
    );

-- Crucial: Zero policies for UPDATE or DELETE are created on audit_logs.
-- In addition, an explicit trigger rejects any UPDATE or DELETE attempt:
CREATE OR REPLACE FUNCTION prevent_audit_log_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Audit log entries are immutable. Modification or deletion is strictly forbidden.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_modification();

-- ─── 15. Invitations Policies ───────────────────────────────────────

CREATE POLICY "invitations_select_admin" ON invitations
    FOR SELECT
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    );

CREATE POLICY "invitations_manage_admin" ON invitations
    FOR ALL
    USING (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    )
    WITH CHECK (
        company_id = auth_user_company_id()
        AND auth_user_role() IN ('founder', 'admin')
    );

-- 15.1 Procedure: Atomic Invitation Acceptance (M3-SEC-04)
-- Concurrency-safe invitation acceptance with row-level locking,
-- expiration check, email verification, atomic activation, and audit logging.
CREATE OR REPLACE FUNCTION accept_invitation(p_token TEXT)
RETURNS JSONB AS $$
DECLARE
    inv RECORD;
    calling_user_id UUID;
    calling_user_email TEXT;
BEGIN
    calling_user_id := auth.uid();
    IF calling_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required to accept an invitation';
    END IF;

    -- Fetch invitation with exclusive row lock to prevent concurrent double-acceptance
    SELECT * INTO inv
    FROM invitations
    WHERE token = p_token
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid invitation token';
    END IF;

    IF inv.accepted_at IS NOT NULL THEN
        RAISE EXCEPTION 'Invitation has already been accepted';
    END IF;

    IF inv.expires_at <= NOW() THEN
        RAISE EXCEPTION 'Invitation has expired';
    END IF;

    -- Resolve caller email
    SELECT email INTO calling_user_email FROM users WHERE id = calling_user_id;
    IF calling_user_email IS NULL THEN
        calling_user_email := NULLIF(current_setting('request.jwt.claim.email', true), '');
    END IF;

    IF calling_user_email IS NOT NULL AND LOWER(TRIM(calling_user_email)) != LOWER(TRIM(inv.email)) THEN
        RAISE EXCEPTION 'Invitation email % does not match authenticated user email %', inv.email, calling_user_email;
    END IF;

    -- Mark invitation accepted atomically
    UPDATE invitations
    SET accepted_at = NOW()
    WHERE id = inv.id;

    -- Insert or update user profile to active status with assigned role and company
    INSERT INTO users (id, company_id, email, name, role, status)
    VALUES (
        calling_user_id,
        inv.company_id,
        LOWER(TRIM(inv.email)),
        COALESCE(NULLIF(current_setting('request.jwt.claim.name', true), ''), split_part(inv.email, '@', 1)),
        inv.role,
        'active'
    )
    ON CONFLICT (id) DO UPDATE SET
        company_id = EXCLUDED.company_id,
        role = EXCLUDED.role,
        status = 'active',
        updated_at = NOW();

    -- Append audit trail
    INSERT INTO audit_logs (company_id, actor_id, action, entity_type, entity_id, after_state)
    VALUES (
        inv.company_id,
        calling_user_id,
        'status_change',
        'invitation',
        inv.id::text,
        jsonb_build_object('accepted_at', NOW(), 'user_id', calling_user_id, 'role', inv.role)
    );

    RETURN jsonb_build_object(
        'success', true,
        'company_id', inv.company_id,
        'role', inv.role
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE EXECUTE ON FUNCTION accept_invitation(TEXT) FROM public;
GRANT EXECUTE ON FUNCTION accept_invitation(TEXT) TO authenticated;

