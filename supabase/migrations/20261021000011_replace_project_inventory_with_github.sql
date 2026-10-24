-- ============================================================================
-- Crab Designer Platform — Migration 11: Real GitHub-Backed Project Inventory
-- Replaces synthetic demo projects with verified repositories for @brainyveiny.
-- Archives obsolete demo projects while preserving referential integrity and audit trails.
-- ============================================================================

\set ON_ERROR_STOP on

DO $$
DECLARE
    v_company_id UUID := 'c0000000-0000-0000-0000-000000000001';
    v_founder_id UUID := 'a0000000-0000-0000-0000-000000000001';
    v_lead_id    UUID := 'a0000000-0000-0000-0000-000000000002';
    v_member_id  UUID := 'a0000000-0000-0000-0000-000000000003';
    v_now        TIMESTAMPTZ := NOW();
BEGIN
    -- 1. Archive Obsolete Synthetic Demo Projects (Preserve Audit Integrity)
    UPDATE projects
    SET status = 'archived',
        updated_at = v_now
    WHERE company_id = v_company_id
      AND id IN (
          'b0000000-0000-0000-0000-000000000001',
          'b0000000-0000-0000-0000-000000000002',
          'b0000000-0000-0000-0000-000000000003'
      );

    -- 2. Upsert GitHub Account Connection for @brainyveiny
    INSERT INTO github_account_connections (
        id, company_id, user_id, github_user_id, github_username, avatar_url, scopes, status, encrypted_access_token, created_at, updated_at
    ) VALUES (
        '90000000-0000-0000-0000-000000000001',
        v_company_id,
        v_founder_id,
        167598898,
        'brainyveiny',
        'https://avatars.githubusercontent.com/u/167598898?v=4',
        ARRAY['read:user', 'public_repo', 'read:org'],
        'active',
        'mock_encrypted_oauth_token_vault_key',
        v_now,
        v_now
    )
    ON CONFLICT (company_id, github_user_id) DO UPDATE
    SET github_username = EXCLUDED.github_username,
        avatar_url = EXCLUDED.avatar_url,
        status = 'active',
        updated_at = v_now;

    -- 3. Upsert the 11 Real GitHub Repositories as Active Crab Projects
    -- Project 1: Pratibha-kannada (1410753734)
    INSERT INTO projects (
        id, company_id, name, purpose, stage, owner_id, status, visibility, color, icon,
        github_repo_id, github_owner, github_repo_name, github_repo_url, github_default_branch,
        github_visibility, github_pushed_at, github_synced_at, github_sync_status, created_at, updated_at
    ) VALUES (
        'b1000000-0000-0000-0000-000000000001', v_company_id, 'Pratibha-kannada',
        'Interactive cultural and language learning platform for curriculum empowerment.',
        3, v_founder_id, 'active', 'company', 'amber', 'BookOpen',
        1410753734, 'brainyveiny', 'Pratibha-kannada', 'https://github.com/brainyveiny/Pratibha-kannada',
        'main', 'public', '2026-10-12T17:40:33Z', v_now, 'connected', v_now, v_now
    ) ON CONFLICT (github_repo_id) DO UPDATE SET
        name = EXCLUDED.name, purpose = EXCLUDED.purpose, github_repo_name = EXCLUDED.github_repo_name,
        github_pushed_at = EXCLUDED.github_pushed_at, github_synced_at = v_now, github_sync_status = 'connected', updated_at = v_now;

    -- Project 2: seniors-platform (1142024754)
    INSERT INTO projects (
        id, company_id, name, purpose, stage, owner_id, status, visibility, color, icon,
        github_repo_id, github_owner, github_repo_name, github_repo_url, github_default_branch,
        github_visibility, github_pushed_at, github_synced_at, github_sync_status, created_at, updated_at
    ) VALUES (
        'b1000000-0000-0000-0000-000000000002', v_company_id, 'seniors-platform',
        'Personalized school-specific learning platform and interactive curriculum portal.',
        4, v_lead_id, 'active', 'company', 'blue', 'GraduationCap',
        1142024754, 'brainyveiny', 'seniors-platform', 'https://github.com/brainyveiny/seniors-platform',
        'main', 'public', '2026-09-09T03:39:12Z', v_now, 'connected', v_now, v_now
    ) ON CONFLICT (github_repo_id) DO UPDATE SET
        name = EXCLUDED.name, purpose = EXCLUDED.purpose, github_repo_name = EXCLUDED.github_repo_name,
        github_pushed_at = EXCLUDED.github_pushed_at, github_synced_at = v_now, github_sync_status = 'connected', updated_at = v_now;

    -- Project 3: Human-Tracking-Rover (1353701419)
    INSERT INTO projects (
        id, company_id, name, purpose, stage, owner_id, status, visibility, color, icon,
        github_repo_id, github_owner, github_repo_name, github_repo_url, github_default_branch,
        github_visibility, github_pushed_at, github_synced_at, github_sync_status, created_at, updated_at
    ) VALUES (
        'b1000000-0000-0000-0000-000000000003', v_company_id, 'Human-Tracking-Rover',
        'Autonomous human-tracking rover navigation, computer vision, and embedded telemetry system.',
        3, v_founder_id, 'active', 'company', 'emerald', 'Compass',
        1353701419, 'brainyveiny', 'Human-Tracking-Rover', 'https://github.com/brainyveiny/Human-Tracking-Rover',
        'main', 'public', '2026-09-01T15:25:26Z', v_now, 'connected', v_now, v_now
    ) ON CONFLICT (github_repo_id) DO UPDATE SET
        name = EXCLUDED.name, purpose = EXCLUDED.purpose, github_repo_name = EXCLUDED.github_repo_name,
        github_pushed_at = EXCLUDED.github_pushed_at, github_synced_at = v_now, github_sync_status = 'connected', updated_at = v_now;

    -- Project 4: Omniskills (1303927942)
    INSERT INTO projects (
        id, company_id, name, purpose, stage, owner_id, status, visibility, color, icon,
        github_repo_id, github_owner, github_repo_name, github_repo_url, github_default_branch,
        github_visibility, github_pushed_at, github_synced_at, github_sync_status, created_at, updated_at
    ) VALUES (
        'b1000000-0000-0000-0000-000000000004', v_company_id, 'Omniskills',
        'SIMS Omni skills landing page, competition portal, and automated skill-progression tracking.',
        3, v_member_id, 'active', 'company', 'purple', 'Zap',
        1303927942, 'brainyveiny', 'Omniskills', 'https://github.com/brainyveiny/Omniskills',
        'main', 'public', '2026-07-17T14:08:21Z', v_now, 'connected', v_now, v_now
    ) ON CONFLICT (github_repo_id) DO UPDATE SET
        name = EXCLUDED.name, purpose = EXCLUDED.purpose, github_repo_name = EXCLUDED.github_repo_name,
        github_pushed_at = EXCLUDED.github_pushed_at, github_synced_at = v_now, github_sync_status = 'connected', updated_at = v_now;

    -- Project 5: task-mgmt-app (1177521344)
    INSERT INTO projects (
        id, company_id, name, purpose, stage, owner_id, status, visibility, color, icon,
        github_repo_id, github_owner, github_repo_name, github_repo_url, github_default_branch,
        github_visibility, github_pushed_at, github_synced_at, github_sync_status, created_at, updated_at
    ) VALUES (
        'b1000000-0000-0000-0000-000000000005', v_company_id, 'task-mgmt-app',
        'TypeScript task management workspace with automated state handling and PostgreSQL persistence.',
        4, v_lead_id, 'active', 'company', 'indigo', 'CheckSquare',
        1177521344, 'brainyveiny', 'task-mgmt-app', 'https://github.com/brainyveiny/task-mgmt-app',
        'main', 'public', '2026-04-06T05:42:25Z', v_now, 'connected', v_now, v_now
    ) ON CONFLICT (github_repo_id) DO UPDATE SET
        name = EXCLUDED.name, purpose = EXCLUDED.purpose, github_repo_name = EXCLUDED.github_repo_name,
        github_pushed_at = EXCLUDED.github_pushed_at, github_synced_at = v_now, github_sync_status = 'connected', updated_at = v_now;

    -- Project 6: movie-mgmt-app (1176746648)
    INSERT INTO projects (
        id, company_id, name, purpose, stage, owner_id, status, visibility, color, icon,
        github_repo_id, github_owner, github_repo_name, github_repo_url, github_default_branch,
        github_visibility, github_pushed_at, github_synced_at, github_sync_status, created_at, updated_at
    ) VALUES (
        'b1000000-0000-0000-0000-000000000006', v_company_id, 'movie-mgmt-app',
        'Movie catalog management, personal recommendation engine, and watchlist coordinator.',
        1, v_founder_id, 'active', 'company', 'rose', 'Film',
        1176746648, 'brainyveiny', 'movie-mgmt-app', 'https://github.com/brainyveiny/movie-mgmt-app',
        'main', 'public', '2026-03-09T10:33:49Z', v_now, 'connected', v_now, v_now
    ) ON CONFLICT (github_repo_id) DO UPDATE SET
        name = EXCLUDED.name, purpose = EXCLUDED.purpose, github_repo_name = EXCLUDED.github_repo_name,
        github_pushed_at = EXCLUDED.github_pushed_at, github_synced_at = v_now, github_sync_status = 'connected', updated_at = v_now;

    -- Project 7: fastapi-items (1165518798)
    INSERT INTO projects (
        id, company_id, name, purpose, stage, owner_id, status, visibility, color, icon,
        github_repo_id, github_owner, github_repo_name, github_repo_url, github_default_branch,
        github_visibility, github_pushed_at, github_synced_at, github_sync_status, created_at, updated_at
    ) VALUES (
        'b1000000-0000-0000-0000-000000000007', v_company_id, 'fastapi-items',
        'High-performance FastAPI REST API service with item catalog, OpenAPI documentation, and logging.',
        2, v_lead_id, 'active', 'company', 'teal', 'Cpu',
        1165518798, 'brainyveiny', 'fastapi-items', 'https://github.com/brainyveiny/fastapi-items',
        'main', 'public', '2026-03-05T08:38:37Z', v_now, 'connected', v_now, v_now
    ) ON CONFLICT (github_repo_id) DO UPDATE SET
        name = EXCLUDED.name, purpose = EXCLUDED.purpose, github_repo_name = EXCLUDED.github_repo_name,
        github_pushed_at = EXCLUDED.github_pushed_at, github_synced_at = v_now, github_sync_status = 'connected', updated_at = v_now;

    -- Project 8: grocery-sql-assignment (1168300902)
    INSERT INTO projects (
        id, company_id, name, purpose, stage, owner_id, status, visibility, color, icon,
        github_repo_id, github_owner, github_repo_name, github_repo_url, github_default_branch,
        github_visibility, github_pushed_at, github_synced_at, github_sync_status, created_at, updated_at
    ) VALUES (
        'b1000000-0000-0000-0000-000000000008', v_company_id, 'grocery-sql-assignment',
        'Relational database schema, inventory models, and transaction queries for grocery management.',
        2, v_member_id, 'active', 'company', 'lime', 'Database',
        1168300902, 'brainyveiny', 'grocery-sql-assignment', 'https://github.com/brainyveiny/grocery-sql-assignment',
        'main', 'public', '2026-03-02T11:49:35Z', v_now, 'connected', v_now, v_now
    ) ON CONFLICT (github_repo_id) DO UPDATE SET
        name = EXCLUDED.name, purpose = EXCLUDED.purpose, github_repo_name = EXCLUDED.github_repo_name,
        github_pushed_at = EXCLUDED.github_pushed_at, github_synced_at = v_now, github_sync_status = 'connected', updated_at = v_now;

    -- Project 9: python-practice (1160541995)
    INSERT INTO projects (
        id, company_id, name, purpose, stage, owner_id, status, visibility, color, icon,
        github_repo_id, github_owner, github_repo_name, github_repo_url, github_default_branch,
        github_visibility, github_pushed_at, github_synced_at, github_sync_status, created_at, updated_at
    ) VALUES (
        'b1000000-0000-0000-0000-000000000009', v_company_id, 'python-practice',
        'Python computational exercises, data structures, algorithms, and automated test notebooks.',
        1, v_member_id, 'active', 'company', 'cyan', 'Terminal',
        1160541995, 'brainyveiny', 'python-practice', 'https://github.com/brainyveiny/python-practice',
        'main', 'public', '2026-02-18T04:18:11Z', v_now, 'connected', v_now, v_now
    ) ON CONFLICT (github_repo_id) DO UPDATE SET
        name = EXCLUDED.name, purpose = EXCLUDED.purpose, github_repo_name = EXCLUDED.github_repo_name,
        github_pushed_at = EXCLUDED.github_pushed_at, github_synced_at = v_now, github_sync_status = 'connected', updated_at = v_now;

    -- Project 10: calculator (1160535214)
    INSERT INTO projects (
        id, company_id, name, purpose, stage, owner_id, status, visibility, color, icon,
        github_repo_id, github_owner, github_repo_name, github_repo_url, github_default_branch,
        github_visibility, github_pushed_at, github_synced_at, github_sync_status, created_at, updated_at
    ) VALUES (
        'b1000000-0000-0000-0000-000000000010', v_company_id, 'calculator',
        'A functional calculator web application built with HTML, CSS, and modern JavaScript.',
        2, v_founder_id, 'active', 'company', 'orange', 'Calculator',
        1160535214, 'brainyveiny', 'calculator', 'https://github.com/brainyveiny/calculator',
        'main', 'public', '2026-02-18T04:05:23Z', v_now, 'connected', v_now, v_now
    ) ON CONFLICT (github_repo_id) DO UPDATE SET
        name = EXCLUDED.name, purpose = EXCLUDED.purpose, github_repo_name = EXCLUDED.github_repo_name,
        github_pushed_at = EXCLUDED.github_pushed_at, github_synced_at = v_now, github_sync_status = 'connected', updated_at = v_now;

    -- Project 11: python-course (1159903225)
    INSERT INTO projects (
        id, company_id, name, purpose, stage, owner_id, status, visibility, color, icon,
        github_repo_id, github_owner, github_repo_name, github_repo_url, github_default_branch,
        github_visibility, github_pushed_at, github_synced_at, github_sync_status, created_at, updated_at
    ) VALUES (
        'b1000000-0000-0000-0000-000000000011', v_company_id, 'python-course',
        'Comprehensive Python curriculum repository, course notes, and reference implementations.',
        1, v_lead_id, 'active', 'company', 'emerald', 'BookOpenCheck',
        1159903225, 'brainyveiny', 'python-course', 'https://github.com/brainyveiny/python-course',
        'main', 'public', '2026-02-17T09:59:05Z', v_now, 'connected', v_now, v_now
    ) ON CONFLICT (github_repo_id) DO UPDATE SET
        name = EXCLUDED.name, purpose = EXCLUDED.purpose, github_repo_name = EXCLUDED.github_repo_name,
        github_pushed_at = EXCLUDED.github_pushed_at, github_synced_at = v_now, github_sync_status = 'connected', updated_at = v_now;

    -- 4. Audit Log Entry Documenting Inventory Replacement
    INSERT INTO audit_logs (
        company_id, actor_id, action, entity_type, entity_id, before_state, after_state, created_at
    ) VALUES (
        v_company_id,
        v_founder_id,
        'archive',
        'project_inventory',
        '00000000-0000-0000-0000-000000000000',
        '{"action": "archive_synthetic_projects", "archived_count": 3, "target_profile": "brainyveiny"}'::jsonb,
        '{"action": "import_github_inventory", "imported_count": 11, "account": "brainyveiny", "status": "active"}'::jsonb,
        v_now
    );

END $$;
