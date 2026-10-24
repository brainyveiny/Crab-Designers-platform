-- Crab Designer Platform — Development & Test Fixtures (Synthetic Seed Data)
-- File: supabase/seed.sql
-- Notice: This file contains strictly synthetic development and test fixture records.
--         All UUIDs use deterministic test vectors with distinctive leading segments (c000..., a000..., d000..., b000...).
--         Email addresses use the non-routable '+seed@crab.synthetic' domain.
--         This script does NOT create Supabase Auth accounts and does NOT imply credentials.
--         Operations use ON CONFLICT DO NOTHING to guarantee idempotency and avoid destructive modifications.

-- ─── 1. Synthetic Company ───────────────────────────────────────────

INSERT INTO companies (id, name, slug, created_at, updated_at)
VALUES (
    'c0000000-0000-0000-0000-000000000001',
    'Crab Inc. (Synthetic Test Environment)',
    'crab-synthetic-testbed',
    NOW(),
    NOW()
)
ON CONFLICT (id) DO NOTHING;

-- ─── 2. Synthetic Directory Users ───────────────────────────────────

INSERT INTO users (id, company_id, email, name, avatar_url, role, status, timezone, preferences, created_at, updated_at)
VALUES
    (
        'a0000000-0000-0000-0000-000000000001',
        'c0000000-0000-0000-0000-000000000001',
        'alex.vance+seed@crab.synthetic',
        'Alex Vance (Synthetic Founder)',
        NULL,
        'founder',
        'active',
        'America/Los_Angeles',
        '{"theme": "dark", "reduceTransparency": false, "reduceMotion": false, "sidebarCollapsed": false, "defaultVisibility": "private", "notificationsEnabled": true}'::jsonb,
        NOW(),
        NOW()
    ),
    (
        'a0000000-0000-0000-0000-000000000002',
        'c0000000-0000-0000-0000-000000000001',
        'elena.rostova+seed@crab.synthetic',
        'Elena Rostova (Synthetic Lead)',
        NULL,
        'manager',
        'active',
        'America/New_York',
        '{"theme": "dark", "reduceTransparency": false, "reduceMotion": false, "sidebarCollapsed": false, "defaultVisibility": "project", "notificationsEnabled": true}'::jsonb,
        NOW(),
        NOW()
    ),
    (
        'a0000000-0000-0000-0000-000000000003',
        'c0000000-0000-0000-0000-000000000001',
        'marcus.brody+seed@crab.synthetic',
        'Marcus Brody (Synthetic Designer)',
        NULL,
        'member',
        'active',
        'Europe/London',
        '{"theme": "light", "reduceTransparency": false, "reduceMotion": false, "sidebarCollapsed": false, "defaultVisibility": "project", "notificationsEnabled": true}'::jsonb,
        NOW(),
        NOW()
    )
ON CONFLICT (id) DO NOTHING;

-- ─── 3. Synthetic Divisions ─────────────────────────────────────────

INSERT INTO divisions (id, company_id, name, description, owner_id, created_at, updated_at)
VALUES
    (
        'd0000000-0000-0000-0000-000000000001',
        'c0000000-0000-0000-0000-000000000001',
        'Education Division',
        'Interactive learning software and curriculum products.',
        'a0000000-0000-0000-0000-000000000001',
        NOW(),
        NOW()
    ),
    (
        'd0000000-0000-0000-0000-000000000002',
        'c0000000-0000-0000-0000-000000000001',
        'Technology Division',
        'Cloud infrastructure and developer tooling platforms.',
        'a0000000-0000-0000-0000-000000000002',
        NOW(),
        NOW()
    ),
    (
        'd0000000-0000-0000-0000-000000000003',
        'c0000000-0000-0000-0000-000000000001',
        'Healthcare Division',
        'Compliant telehealth and patient coordination tools.',
        'a0000000-0000-0000-0000-000000000001',
        NOW(),
        NOW()
    ),
    (
        'd0000000-0000-0000-0000-000000000004',
        'c0000000-0000-0000-0000-000000000001',
        'Marketplace Division',
        'Merchant enablement and supply-chain logistics platform.',
        'a0000000-0000-0000-0000-000000000003',
        NOW(),
        NOW()
    )
ON CONFLICT (id) DO NOTHING;

-- ─── 4. Synthetic Projects ──────────────────────────────────────────

INSERT INTO projects (id, company_id, division_id, name, purpose, stage, owner_id, status, visibility, color, icon, enabled_sections, created_at, updated_at)
VALUES
    (
        'b0000000-0000-0000-0000-000000000001',
        'c0000000-0000-0000-0000-000000000001',
        'd0000000-0000-0000-0000-000000000001',
        'LearnPath',
        'Adaptive learning system for primary and secondary STEM education.',
        3,
        'a0000000-0000-0000-0000-000000000001',
        'active',
        'company',
        'amber',
        'BookOpen',
        ARRAY['overview', 'work', 'updates', 'notes', 'research', 'decisions', 'metrics', 'history'],
        NOW(),
        NOW()
    ),
    (
        'b0000000-0000-0000-0000-000000000002',
        'c0000000-0000-0000-0000-000000000001',
        'd0000000-0000-0000-0000-000000000002',
        'FinPulse',
        'Real-time liquidity and automated treasury analytics for growth ventures.',
        4,
        'a0000000-0000-0000-0000-000000000002',
        'active',
        'company',
        'blue',
        'BarChart3',
        ARRAY['overview', 'work', 'updates', 'notes', 'research', 'decisions', 'metrics', 'history'],
        NOW(),
        NOW()
    ),
    (
        'b0000000-0000-0000-0000-000000000003',
        'c0000000-0000-0000-0000-000000000001',
        'd0000000-0000-0000-0000-000000000003',
        'HealthBridge',
        'Integrated clinical data interoperability and patient intake gateway.',
        2,
        'a0000000-0000-0000-0000-000000000001',
        'active',
        'project',
        'emerald',
        'HeartPulse',
        ARRAY['overview', 'work', 'updates', 'notes', 'research', 'decisions', 'metrics', 'history'],
        NOW(),
        NOW()
    )
ON CONFLICT (id) DO NOTHING;

-- ─── 5. Synthetic Project Memberships ───────────────────────────────

INSERT INTO project_members (project_id, user_id, role, joined_at)
VALUES
    ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'owner', NOW()),
    ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', 'manager', NOW()),
    ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'contributor', NOW())
ON CONFLICT (project_id, user_id) DO NOTHING;

-- ─── 6. Synthetic Work Items ────────────────────────────────────────

INSERT INTO work_items (id, project_id, company_id, title, description, type, status, priority, owner_id, due_date, created_at, updated_at)
VALUES
    (
        'e0000000-0000-0000-0000-000000000001',
        'b0000000-0000-0000-0000-000000000001',
        'c0000000-0000-0000-0000-000000000001',
        'Complete lesson flow engine validation',
        'Verify state transitions when students advance through interactive physics exercises.',
        'task',
        'in_progress',
        'high',
        'a0000000-0000-0000-0000-000000000001',
        NOW() + INTERVAL '7 days',
        NOW(),
        NOW()
    ),
    (
        'e0000000-0000-0000-0000-000000000002',
        'b0000000-0000-0000-0000-000000000001',
        'c0000000-0000-0000-0000-000000000001',
        'Resolve math equation renderer rendering crash',
        'KaTeX font asset loading failure blocking mobile tablet viewport release.',
        'blocker',
        'blocked',
        'urgent',
        'a0000000-0000-0000-0000-000000000002',
        NOW() + INTERVAL '2 days',
        NOW(),
        NOW()
    ),
    (
        'e0000000-0000-0000-0000-000000000003',
        'b0000000-0000-0000-0000-000000000001',
        'c0000000-0000-0000-0000-000000000001',
        'Q3 Curriculum alignment benchmark audit',
        'Completed alignment evaluation against NGSS standards.',
        'deliverable',
        'done',
        'medium',
        'a0000000-0000-0000-0000-000000000003',
        NOW() - INTERVAL '3 days',
        NOW(),
        NOW()
    )
ON CONFLICT (id) DO NOTHING;

-- ─── 7. Synthetic Work Item Dependencies ────────────────────────────

INSERT INTO work_item_dependencies (blocked_id, blocker_id, created_at)
VALUES
    ('e0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002', NOW())
ON CONFLICT (blocked_id, blocker_id) DO NOTHING;

-- ─── 8. Synthetic Entries (Private Note, Project Update, Decision Memo) 

INSERT INTO entries (id, company_id, project_id, author_id, type, title, content, visibility, published_at, version_count, created_at, updated_at)
VALUES
    (
        'f0000000-0000-0000-0000-000000000001',
        'c0000000-0000-0000-0000-000000000001',
        'b0000000-0000-0000-0000-000000000001',
        'a0000000-0000-0000-0000-000000000001',
        'note',
        'Founder Observations on Student Retention Drop',
        'Cohort retention decreases at module 4. Reviewing pacing with design lead next week.',
        'private',
        NULL,
        1,
        NOW(),
        NOW()
    ),
    (
        'f0000000-0000-0000-0000-000000000002',
        'c0000000-0000-0000-0000-000000000001',
        'b0000000-0000-0000-0000-000000000001',
        'a0000000-0000-0000-0000-000000000002',
        'update',
        'Sprint 42 Milestone Delivery Notice',
        'All baseline math exercise modules deployed to staging environment for beta testing.',
        'project',
        NOW(),
        1,
        NOW(),
        NOW()
    ),
    (
        'f0000000-0000-0000-0000-000000000003',
        'c0000000-0000-0000-0000-000000000001',
        'b0000000-0000-0000-0000-000000000001',
        'a0000000-0000-0000-0000-000000000001',
        'decision',
        'CDR-001: Adopt SVG Vector Rendering for Math Glyphs',
        'Evaluated Canvas vs SVG for math rendering. Selected SVG for accessibility and crisp mobile scaling.',
        'project',
        NOW(),
        1,
        NOW(),
        NOW()
    )
ON CONFLICT (id) DO NOTHING;

-- ─── 9. Synthetic Decision Record (CDR-001) ─────────────────────────

INSERT INTO decisions (entry_id, reversibility, status, approver_id, decided_at, rationale, created_at)
VALUES
    (
        'f0000000-0000-0000-0000-000000000003',
        'type_2',
        'approved',
        'a0000000-0000-0000-0000-000000000001',
        NOW(),
        'Two-way door: Can migrate to Canvas in Phase 3 if complex 3D plotting demands WebGL.',
        NOW()
    )
ON CONFLICT (entry_id) DO NOTHING;

-- ─── 10. Synthetic Metrics ──────────────────────────────────────────

INSERT INTO metrics (id, project_id, name, category, target_value, current_value, unit, period, freshness, created_at, updated_at)
VALUES
    (
        '90000000-0000-0000-0000-000000000001',
        'b0000000-0000-0000-0000-000000000001',
        'Monthly Active Students',
        'reach',
        50000,
        42500,
        'learners',
        'monthly',
        'fresh',
        NOW(),
        NOW()
    ),
    (
        '90000000-0000-0000-0000-000000000002',
        'b0000000-0000-0000-0000-000000000001',
        'Weekly Course Completion Rate',
        'engagement',
        85.0,
        78.4,
        '%',
        'weekly',
        'fresh',
        NOW(),
        NOW()
    )
ON CONFLICT (id) DO NOTHING;

-- ─── 11. Synthetic Audit Log Initial Entry ──────────────────────────

INSERT INTO audit_logs (id, company_id, actor_id, action, entity_type, entity_id, before_state, after_state, ip_address, created_at)
VALUES
    (
        '80000000-0000-0000-0000-000000000001',
        'c0000000-0000-0000-0000-000000000001',
        'a0000000-0000-0000-0000-000000000001',
        'create',
        'project',
        'b0000000-0000-0000-0000-000000000001',
        NULL,
        '{"name": "LearnPath", "stage": 3, "status": "active"}'::jsonb,
        '127.0.0.1',
        NOW()
    )
ON CONFLICT (id) DO NOTHING;
