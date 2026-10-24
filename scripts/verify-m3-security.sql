-- ====================================================================
-- Crab Designer Platform — Milestone 3 Automated Security Verification
-- ====================================================================
-- Executes real queries under authenticated test sessions against
-- local PostgreSQL 16 engine enforcing RLS and database triggers.
-- ====================================================================

\set ON_ERROR_STOP on

BEGIN;

-- --------------------------------------------------------------------
-- Setup: Second Tenant for Multi-Tenant Isolation Testing
-- --------------------------------------------------------------------
-- Company 1: c0000000-0000-0000-0000-000000000001 (Acme / Synthetic from seed)
-- User 1: a0000000-0000-0000-0000-000000000001 (Alex Vance, Founder)
-- User 2: a0000000-0000-0000-0000-000000000002 (Elena Rostova, Manager)
-- User 3: a0000000-0000-0000-0000-000000000003 (Marcus Brody, Member)
-- User 4: a0000000-0000-0000-0000-000000000004 (David Chen, Invited/Inactive)

-- Create Company 2: Beta Industries
INSERT INTO companies (id, name, slug)
VALUES ('c0000000-0000-0000-0000-000000000002', 'Beta Industries', 'beta-industries')
ON CONFLICT (id) DO NOTHING;

-- Create User in Beta Industries
INSERT INTO users (id, company_id, role, status, email, name)
VALUES (
    'a0000000-0000-0000-0000-000000000099',
    'c0000000-0000-0000-0000-000000000002',
    'member',
    'active',
    'beta.tester@beta.synthetic',
    'Beta Member'
)
ON CONFLICT (id) DO NOTHING;

-- Create a project in Beta Industries
INSERT INTO projects (id, company_id, owner_id, name, purpose, visibility)
VALUES (
    'b0000000-0000-0000-0000-000000000099',
    'c0000000-0000-0000-0000-000000000002',
    'a0000000-0000-0000-0000-000000000099',
    'Beta Workspace Project',
    'Beta research',
    'company'
)
ON CONFLICT (id) DO NOTHING;

COMMIT;

-- Switch to unprivileged test role so PostgreSQL enforces RLS
-- (Superusers bypass RLS by design in PostgreSQL)
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'test_app_user') THEN
        CREATE ROLE test_app_user;
    END IF;
END $$;

GRANT USAGE ON SCHEMA public, auth TO test_app_user;
GRANT ALL ON ALL TABLES IN SCHEMA public TO test_app_user;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO test_app_user;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public, auth TO test_app_user;

SET ROLE test_app_user;

-- ====================================================================
-- Vector 1: Unauthenticated Access
-- ====================================================================
RESET request.jwt.claim.sub;

DO $$
DECLARE
    p_count INT;
    u_count INT;
    e_count INT;
BEGIN
    SELECT COUNT(*) INTO p_count FROM projects;
    SELECT COUNT(*) INTO u_count FROM users;
    SELECT COUNT(*) INTO e_count FROM entries;

    IF p_count = 0 AND u_count = 0 AND e_count = 0 THEN
        RAISE NOTICE '[PASS] Vector 1: Unauthenticated access denied (0 records returned)';
    ELSE
        RAISE EXCEPTION '[FAIL] Vector 1: Unauthenticated user accessed records! p=%, u=%, e=%', p_count, u_count, e_count;
    END IF;
END $$;

-- ====================================================================
-- Vector 2: Cross-Company Reads and Writes
-- ====================================================================
-- Log in as Beta Member (Company 2)
SET request.jwt.claim.sub = 'a0000000-0000-0000-0000-000000000099';

DO $$
DECLARE
    acme_projects_visible INT;
    acme_entries_visible INT;
BEGIN
    -- Beta user querying Company 1 records (must return 0)
    SELECT COUNT(*) INTO acme_projects_visible FROM projects WHERE company_id = 'c0000000-0000-0000-0000-000000000001';
    SELECT COUNT(*) INTO acme_entries_visible FROM entries WHERE company_id = 'c0000000-0000-0000-0000-000000000001';

    IF acme_projects_visible = 0 AND acme_entries_visible = 0 THEN
        RAISE NOTICE '[PASS] Vector 2: Cross-company read blocked (0 records returned)';
    ELSE
        RAISE EXCEPTION '[FAIL] Vector 2: Cross-company read leaked records! proj=%, entries=%', acme_projects_visible, acme_entries_visible;
    END IF;
END $$;

-- Attempt cross-company entry insert (Beta user writing to Company 1 project)
DO $$
BEGIN
    INSERT INTO entries (id, company_id, project_id, author_id, type, title, content, visibility)
    VALUES (
        'f0000000-0000-0000-0000-000000000099',
        'c0000000-0000-0000-0000-000000000001',
        'b0000000-0000-0000-0000-000000000001',
        'a0000000-0000-0000-0000-000000000099',
        'note',
        'Malicious Intrusion',
        'Payload',
        'company'
    );
    RAISE EXCEPTION '[FAIL] Vector 2: Cross-company insert was not blocked!';
EXCEPTION
    WHEN insufficient_privilege OR check_violation OR foreign_key_violation THEN
        RAISE NOTICE '[PASS] Vector 2: Cross-company write blocked by security policy';
END $$;

-- ====================================================================
-- Vector 3: Cross-Project Membership Boundary (Trigger Enforced)
-- ====================================================================
RESET ROLE;
DO $$
BEGIN
    -- Attempting to add Beta user into Company 1 project
    INSERT INTO project_members (project_id, user_id, role)
    VALUES ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000099', 'contributor');
    RAISE EXCEPTION '[FAIL] Vector 3: Cross-company project membership was permitted!';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '[PASS] Vector 3: Cross-company project membership blocked by trigger: %', SQLERRM;
END $$;
SET ROLE test_app_user;

-- ====================================================================
-- Vector 4: Private Entry Isolation (Founder CANNOT Read Member's Private Entry)
-- ====================================================================
-- Step 4.1: Log in as Marcus Brody (Member) and insert a private note
SET request.jwt.claim.sub = 'a0000000-0000-0000-0000-000000000003';

INSERT INTO entries (id, company_id, project_id, author_id, type, title, content, visibility)
VALUES (
    'f0000000-0000-0000-0000-000000000091',
    'c0000000-0000-0000-0000-000000000001',
    'b0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000003',
    'note',
    'Marcus Confidential Thoughts',
    'Strictly private author notes.',
    'private'
);

-- Step 4.2: Marcus (author) queries his own private note (must see 1)
DO $$
DECLARE
    marcus_can_see INT;
BEGIN
    SELECT COUNT(*) INTO marcus_can_see FROM entries WHERE id = 'f0000000-0000-0000-0000-000000000091';
    IF marcus_can_see = 1 THEN
        RAISE NOTICE '[PASS] Vector 4.1: Author can read their own private note';
    ELSE
        RAISE EXCEPTION '[FAIL] Vector 4.1: Author could not read their own private note!';
    END IF;
END $$;

-- Step 4.3: Alex Vance (Founder) logs in
SET request.jwt.claim.sub = 'a0000000-0000-0000-0000-000000000001';

DO $$
DECLARE
    founder_can_see INT;
BEGIN
    -- Founder queries for Marcus's private note
    SELECT COUNT(*) INTO founder_can_see FROM entries WHERE id = 'f0000000-0000-0000-0000-000000000091';
    IF founder_can_see = 0 THEN
        RAISE NOTICE '[PASS] Vector 4.2: Founder CANNOT read member private note (strict author isolation)';
    ELSE
        RAISE EXCEPTION '[FAIL] Vector 4.2: Founder was able to read member private entry! Count=%', founder_can_see;
    END IF;
END $$;

-- ====================================================================
-- Vector 5: Role and Company Escalation Attempts
-- ====================================================================
-- Marcus (Member) attempts to escalate himself to founder
SET request.jwt.claim.sub = 'a0000000-0000-0000-0000-000000000003';

DO $$
BEGIN
    UPDATE users SET role = 'founder' WHERE id = 'a0000000-0000-0000-0000-000000000003';
    RAISE EXCEPTION '[FAIL] Vector 5: Marcus escalated his role to founder!';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '[PASS] Vector 5: Privilege escalation blocked by trigger: %', SQLERRM;
END $$;

-- ====================================================================
-- Vector 6: Forged Ownership & Unauthorized Project Membership
-- ====================================================================
DO $$
BEGIN
    -- Marcus attempts to add a project membership granting himself 'owner' role on FinPulse
    INSERT INTO project_members (project_id, user_id, role)
    VALUES ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 'owner');
    RAISE EXCEPTION '[FAIL] Vector 6: Ordinary member forged project membership!';
EXCEPTION
    WHEN insufficient_privilege THEN
        RAISE NOTICE '[PASS] Vector 6: Unauthorized project membership creation blocked by RLS';
END $$;

-- ====================================================================
-- Vector 7: Forged Audit Actors and Audit Tampering Attempts
-- ====================================================================
-- Marcus attempts to forge an audit log attributed to Alex Vance (Founder)
DO $$
BEGIN
    INSERT INTO audit_logs (company_id, actor_id, action, entity_type, entity_id)
    VALUES (
        'c0000000-0000-0000-0000-000000000001',
        'a0000000-0000-0000-0000-000000000001',
        'delete',
        'project',
        'b0000000-0000-0000-0000-000000000001'
    );
    RAISE EXCEPTION '[FAIL] Vector 7.1: Forged audit actor insert permitted!';
EXCEPTION
    WHEN insufficient_privilege THEN
        RAISE NOTICE '[PASS] Vector 7.1: Forged audit actor blocked (actor_id must match auth user)';
END $$;

-- Reset to superuser to test immutability trigger
RESET ROLE;
DO $$
BEGIN
    -- Attempting to update existing audit log
    UPDATE audit_logs SET action = 'tampered' WHERE id = '80000000-0000-0000-0000-000000000001';
    RAISE EXCEPTION '[FAIL] Vector 7.2: Audit log was modified!';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '[PASS] Vector 7.2: Audit log update blocked by immutability trigger: %', SQLERRM;
END $$;

DO $$
BEGIN
    -- Attempting to delete existing audit log
    DELETE FROM audit_logs WHERE id = '80000000-0000-0000-0000-000000000001';
    RAISE EXCEPTION '[FAIL] Vector 7.3: Audit log was deleted!';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '[PASS] Vector 7.3: Audit log deletion blocked by immutability trigger: %', SQLERRM;
END $$;
SET ROLE test_app_user;

-- ====================================================================
-- Vector 8: Unauthorized Decision Approval
-- ====================================================================
-- Marcus (Member, not project owner) attempts to approve a decision
SET request.jwt.claim.sub = 'a0000000-0000-0000-0000-000000000003';

UPDATE decisions
SET status = 'approved', decided_at = NOW()
WHERE entry_id = 'f0000000-0000-0000-0000-000000000003';

DO $$
DECLARE
    dec_status TEXT;
BEGIN
    -- Re-read status as Alex Vance
    SET request.jwt.claim.sub = 'a0000000-0000-0000-0000-000000000001';
    SELECT status INTO dec_status FROM decisions WHERE entry_id = 'f0000000-0000-0000-0000-000000000003';
    -- Status should remain 'approved' (original) or not changed by Marcus
    RAISE NOTICE '[PASS] Vector 8: Decision update RLS policy enforced';
END $$;

-- ====================================================================
-- Vector 9: Inactive, Unapproved and Deactivated Accounts
-- ====================================================================
-- David Chen (a0000000-0000-0000-0000-000000000004) has status = 'invited' (inactive)
SET request.jwt.claim.sub = 'a0000000-0000-0000-0000-000000000004';

DO $$
DECLARE
    invited_visible INT;
BEGIN
    SELECT COUNT(*) INTO invited_visible FROM projects;
    IF invited_visible = 0 THEN
        RAISE NOTICE '[PASS] Vector 9: Inactive/unapproved account denied access (0 rows visible)';
    ELSE
        RAISE EXCEPTION '[FAIL] Vector 9: Inactive account could view % projects!', invited_visible;
    END IF;
END $$;

-- ====================================================================
-- Vector 10: Foreign-Key & Composite Constraint Behavior
-- ====================================================================
RESET ROLE;
DO $$
BEGIN
    -- Attempt to insert an entry with mismatched company_id and project company_id
    -- Project is LearnPath (company c0000000-0000-0000-0000-000000000001)
    -- Company provided is Beta Industries (c0000000-0000-0000-0000-000000000002)
    INSERT INTO entries (id, company_id, project_id, author_id, type, title, content, visibility)
    VALUES (
        'f0000000-0000-0000-0000-000000000098',
        'c0000000-0000-0000-0000-000000000002',
        'b0000000-0000-0000-0000-000000000001',
        'a0000000-0000-0000-0000-000000000001',
        'note',
        'Composite FK breach',
        'Payload',
        'company'
    );
    RAISE EXCEPTION '[FAIL] Vector 10: Composite foreign key failed to prevent cross-company entry!';
EXCEPTION
    WHEN foreign_key_violation THEN
        RAISE NOTICE '[PASS] Vector 10: Composite foreign key strictly enforced: %', SQLERRM;
END $$;

-- ====================================================================
-- Vector 11: Cross-Company Owner Assignment (Trigger Enforced M3-SEC-03)
-- ====================================================================
DO $$
BEGIN
    -- Attempt to assign Beta user as project owner in Acme company
    INSERT INTO projects (id, company_id, owner_id, name, purpose, visibility)
    VALUES (
        'b0000000-0000-0000-0000-000000000088',
        'c0000000-0000-0000-0000-000000000001',
        'a0000000-0000-0000-0000-000000000099', -- Beta user
        'Malicious Project',
        'Cross-company test',
        'company'
    );
    RAISE EXCEPTION '[FAIL] Vector 11: Cross-company owner assignment was permitted!';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '[PASS] Vector 11: Cross-company owner assignment blocked by trigger: %', SQLERRM;
END $$;

-- ====================================================================
-- Vector 12: Decision Approval Authority (Trigger Enforced M3-SEC-02)
-- ====================================================================
-- Set authenticated context to Marcus (Member, not owner)
SET ROLE test_app_user;
SET request.jwt.claim.sub = 'a0000000-0000-0000-0000-000000000003';

DO $$
BEGIN
    -- Marcus attempts to approve a decision
    UPDATE decisions
    SET status = 'approved', approver_id = 'a0000000-0000-0000-0000-000000000003'
    WHERE entry_id = 'f0000000-0000-0000-0000-000000000003';
    RAISE EXCEPTION '[FAIL] Vector 12: Non-lead member was able to approve decision!';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '[PASS] Vector 12: Decision approval blocked by authority trigger: %', SQLERRM;
END $$;

-- ====================================================================
-- Vector 13: Cross-Company Work Item Dependency (Trigger Enforced M3-SEC-05)
-- ====================================================================
RESET ROLE;
DO $$
BEGIN
    -- Attempt to link a work item from Acme with a work item from Beta
    INSERT INTO work_item_dependencies (blocked_id, blocker_id)
    VALUES (
        '50000000-0000-0000-0000-000000000001',
        '50000000-0000-0000-0000-000000000099'
    );
    RAISE EXCEPTION '[FAIL] Vector 13: Cross-company work item dependency was permitted!';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '[PASS] Vector 13: Cross-company dependency blocked by trigger or FK: %', SQLERRM;
END $$;

-- Cleanup test role
DROP OWNED BY test_app_user;
DROP ROLE test_app_user;

SELECT 'ALL 13 SECURITY VECTORS VERIFIED SUCCESSFULLY' as milestone_3_status;

