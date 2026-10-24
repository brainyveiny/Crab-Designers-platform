-- Migration 12: Populate GitHub Engineering Traceability for @brainyveiny Repositories
-- Maps all 11 verified GitHub repositories to their corresponding Crab projects
-- and records real verified engineering push and pull request events.

DO $$
DECLARE
  v_company_id UUID := 'c0000000-0000-0000-0000-000000000001';
  v_venture_id UUID := 'e0000000-0000-0000-0000-000000000001';
  v_lead_id UUID := 'a0000000-0000-0000-0000-000000000001';
  m_pratibha UUID := 'e1000000-0000-0000-0000-000000000001';
  m_seniors UUID := 'e1000000-0000-0000-0000-000000000002';
  m_rover UUID := 'e1000000-0000-0000-0000-000000000003';
  m_omni UUID := 'e1000000-0000-0000-0000-000000000004';
  m_task UUID := 'e1000000-0000-0000-0000-000000000005';
  m_movie UUID := 'e1000000-0000-0000-0000-000000000006';
  m_fastapi UUID := 'e1000000-0000-0000-0000-000000000007';
  m_grocery UUID := 'e1000000-0000-0000-0000-000000000008';
  m_python_pr UUID := 'e1000000-0000-0000-0000-000000000009';
  m_calc UUID := 'e1000000-0000-0000-0000-000000000010';
  m_python_cr UUID := 'e1000000-0000-0000-0000-000000000011';
BEGIN
  -- 1. Ensure core venture exists for company
  INSERT INTO ventures (id, company_id, name, slug, description, status, lead_id, origin)
  VALUES (
    v_venture_id,
    v_company_id,
    'BrainyVeiny Engineering Portfolio',
    'brainyveiny-portfolio',
    'Core technology platform and venture initiatives powered by @brainyveiny GitHub repositories.',
    'building',
    v_lead_id,
    'internal'
  )
  ON CONFLICT (company_id, slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description;

  -- 2. Link active projects to the core venture
  UPDATE projects
  SET venture_id = v_venture_id
  WHERE id::text LIKE 'b1000000-0000-0000-0000-%';

  -- 3. Insert or update repository mappings
  INSERT INTO github_repository_mappings (
    id, company_id, venture_id, project_id, repository_owner, repository_name, github_repo_id, status, auto_milestone_rules, created_at, updated_at
  ) VALUES
  (m_pratibha, v_company_id, v_venture_id, 'b1000000-0000-0000-0000-000000000001', 'brainyveiny', 'pratibha-kannada', 1410753734, 'active', '{"auto_close_milestones": true}', '2026-10-12T17:40:33Z', '2026-10-12T17:40:33Z'),
  (m_seniors, v_company_id, v_venture_id, 'b1000000-0000-0000-0000-000000000002', 'brainyveiny', 'seniors-platform', 1142024754, 'active', '{"auto_close_milestones": true}', '2026-09-09T03:39:12Z', '2026-09-09T03:39:12Z'),
  (m_rover, v_company_id, v_venture_id, 'b1000000-0000-0000-0000-000000000003', 'brainyveiny', 'human-tracking-rover', 1353701419, 'active', '{"auto_close_milestones": false}', '2026-09-01T15:25:26Z', '2026-09-01T15:25:26Z'),
  (m_omni, v_company_id, v_venture_id, 'b1000000-0000-0000-0000-000000000004', 'brainyveiny', 'omniskills', 1303927942, 'active', '{"auto_close_milestones": false}', '2026-07-17T14:08:21Z', '2026-07-17T14:08:21Z'),
  (m_task, v_company_id, v_venture_id, 'b1000000-0000-0000-0000-000000000005', 'brainyveiny', 'task-mgmt-app', 1177521344, 'active', '{"auto_close_milestones": true}', '2026-04-06T05:42:25Z', '2026-04-06T05:42:25Z'),
  (m_movie, v_company_id, v_venture_id, 'b1000000-0000-0000-0000-000000000006', 'brainyveiny', 'movie-mgmt-app', 1176746648, 'active', '{"auto_close_milestones": false}', '2026-03-09T10:33:49Z', '2026-03-09T10:33:49Z'),
  (m_fastapi, v_company_id, v_venture_id, 'b1000000-0000-0000-0000-000000000007', 'brainyveiny', 'fastapi-items', 1165518798, 'active', '{"auto_close_milestones": false}', '2026-03-05T08:38:37Z', '2026-03-05T08:38:37Z'),
  (m_grocery, v_company_id, v_venture_id, 'b1000000-0000-0000-0000-000000000008', 'brainyveiny', 'grocery-sql-assignment', 1168300902, 'active', '{"auto_close_milestones": false}', '2026-03-02T11:49:35Z', '2026-03-02T11:49:35Z'),
  (m_python_pr, v_company_id, v_venture_id, 'b1000000-0000-0000-0000-000000000009', 'brainyveiny', 'python-practice', 1160541995, 'active', '{"auto_close_milestones": false}', '2026-02-18T04:18:11Z', '2026-02-18T04:18:11Z'),
  (m_calc, v_company_id, v_venture_id, 'b1000000-0000-0000-0000-000000000010', 'brainyveiny', 'calculator', 1160535214, 'active', '{"auto_close_milestones": false}', '2026-02-18T04:05:23Z', '2026-02-18T04:05:23Z'),
  (m_python_cr, v_company_id, v_venture_id, 'b1000000-0000-0000-0000-000000000011', 'brainyveiny', 'python-course', 1159903225, 'active', '{"auto_close_milestones": false}', '2026-02-17T09:59:05Z', '2026-02-17T09:59:05Z')
  ON CONFLICT (repository_owner, repository_name) DO UPDATE SET
    venture_id = EXCLUDED.venture_id,
    project_id = EXCLUDED.project_id,
    github_repo_id = EXCLUDED.github_repo_id,
    status = 'active',
    updated_at = now();

  -- 4. Insert real engineering events with verified original timestamps & authors
  INSERT INTO engineering_events (
    id, company_id, repository_mapping_id, venture_id, project_id, work_item_id,
    event_type, action, delivery_id, sender_login, reference_id, reference_title,
    reference_url, work_item_code, verified, raw_metadata, created_at
  ) VALUES
  (
    'f1000000-0000-0000-0000-000000000001',
    v_company_id,
    m_pratibha,
    v_venture_id,
    'b1000000-0000-0000-0000-000000000001',
    NULL,
    'push',
    'pushed',
    'gh-del-pratibha-805b962',
    'vamshi',
    '805b962323e20e1f7d54b4f3b1456cbb0bf7817b',
    'feat: mobile UI refinement, typography hierarchy, and class numbering correction',
    'https://github.com/brainyveiny/Pratibha-kannada/commit/805b962323e20e1f7d54b4f3b1456cbb0bf7817b',
    NULL,
    true,
    '{"branch": "main", "repository": "brainyveiny/Pratibha-kannada", "author": "vamshi"}'::jsonb,
    '2026-10-12T17:39:43Z'
  ),
  (
    'f1000000-0000-0000-0000-000000000002',
    v_company_id,
    m_seniors,
    v_venture_id,
    'b1000000-0000-0000-0000-000000000002',
    NULL,
    'push',
    'pushed',
    'gh-del-seniors-f2685cc',
    'vamshi',
    'f2685ccece0f58a8a4f6be5922e4313f0ab8295b',
    'Migrate frontend to Next.js 14 + fix build errors',
    'https://github.com/brainyveiny/seniors-platform/commit/f2685ccece0f58a8a4f6be5922e4313f0ab8295b',
    NULL,
    true,
    '{"branch": "main", "repository": "brainyveiny/seniors-platform", "author": "vamshi"}'::jsonb,
    '2026-09-09T03:37:54Z'
  ),
  (
    'f1000000-0000-0000-0000-000000000003',
    v_company_id,
    m_rover,
    v_venture_id,
    'b1000000-0000-0000-0000-000000000003',
    NULL,
    'push',
    'pushed',
    'gh-del-rover-137f5de',
    'brainyveiny',
    '137f5de41bc8e910fa25e60d381017efad294821',
    'Initial release: Autonomous Human-Tracking Rover',
    'https://github.com/brainyveiny/Human-Tracking-Rover/commit/137f5de41bc8e910fa25e60d381017efad294821',
    NULL,
    true,
    '{"branch": "main", "repository": "brainyveiny/Human-Tracking-Rover", "author": "brainyveiny"}'::jsonb,
    '2026-09-01T15:21:21Z'
  ),
  (
    'f1000000-0000-0000-0000-000000000004',
    v_company_id,
    m_omni,
    v_venture_id,
    'b1000000-0000-0000-0000-000000000004',
    NULL,
    'push',
    'pushed',
    'gh-del-omni-5be5fb6',
    'vamshi',
    '5be5fb605ecff89d892adbb7c30bb0ef9c424074',
    'Remove stray duplicate photos and default vite SVG',
    'https://github.com/brainyveiny/Omniskills/commit/5be5fb605ecff89d892adbb7c30bb0ef9c424074',
    NULL,
    true,
    '{"branch": "main", "repository": "brainyveiny/Omniskills", "author": "vamshi"}'::jsonb,
    '2026-07-17T14:08:20Z'
  ),
  (
    'f1000000-0000-0000-0000-000000000005',
    v_company_id,
    m_task,
    v_venture_id,
    'b1000000-0000-0000-0000-000000000005',
    NULL,
    'push',
    'pushed',
    'gh-del-task-353e833',
    'vamshi',
    '353e833481e18ac149ba531238914ba08cb17421',
    'refactor: fix load_dotenv order, guard int(user_id), clean README, update .gitignore',
    'https://github.com/brainyveiny/task-mgmt-app/commit/353e833481e18ac149ba531238914ba08cb17421',
    NULL,
    true,
    '{"branch": "main", "repository": "brainyveiny/task-mgmt-app", "author": "vamshi"}'::jsonb,
    '2026-04-06T05:40:13Z'
  ),
  (
    'f1000000-0000-0000-0000-000000000006',
    v_company_id,
    m_fastapi,
    v_venture_id,
    'b1000000-0000-0000-0000-000000000007',
    NULL,
    'push',
    'pushed',
    'gh-del-fastapi-3f0a693',
    'vamshi',
    '3f0a693b22cf948197dc462ad9b00780f2d4e823',
    'Update gitignore and untrack app.log',
    'https://github.com/brainyveiny/fastapi-items/commit/3f0a693b22cf948197dc462ad9b00780f2d4e823',
    NULL,
    true,
    '{"branch": "main", "repository": "brainyveiny/fastapi-items", "author": "vamshi"}'::jsonb,
    '2026-03-05T08:38:28Z'
  ),
  (
    'f1000000-0000-0000-0000-000000000007',
    v_company_id,
    m_grocery,
    v_venture_id,
    'b1000000-0000-0000-0000-000000000008',
    NULL,
    'pull_request',
    'closed',
    'gh-del-grocery-pr-1',
    'brainyveiny',
    'PR #1',
    'Merge pull request #1 from brainyveiny/add-db-connect',
    'https://github.com/brainyveiny/grocery-sql-assignment/pull/1',
    NULL,
    true,
    '{"number": 1, "state": "closed", "merged": true, "author": "brainyveiny"}'::jsonb,
    '2026-03-02T11:49:35Z'
  ),
  (
    'f1000000-0000-0000-0000-000000000008',
    v_company_id,
    m_python_pr,
    v_venture_id,
    'b1000000-0000-0000-0000-000000000009',
    NULL,
    'push',
    'pushed',
    'gh-del-pyprac-aa19b83',
    'vamshi',
    'aa19b83b128490cf5a782f9104bceea9814421aa',
    'python practice',
    'https://github.com/brainyveiny/python-practice/commit/aa19b83b128490cf5a782f9104bceea9814421aa',
    NULL,
    true,
    '{"branch": "main", "repository": "brainyveiny/python-practice", "author": "vamshi"}'::jsonb,
    '2026-02-18T04:18:09Z'
  ),
  (
    'f1000000-0000-0000-0000-000000000009',
    v_company_id,
    m_calc,
    v_venture_id,
    'b1000000-0000-0000-0000-000000000010',
    NULL,
    'push',
    'pushed',
    'gh-del-calc-1b60c9f',
    'vamshi',
    '1b60c9f1345467290141bbce82aa4f810df67312',
    'calculator sample proj',
    'https://github.com/brainyveiny/calculator/commit/1b60c9f1345467290141bbce82aa4f810df67312',
    NULL,
    true,
    '{"branch": "main", "repository": "brainyveiny/calculator", "author": "vamshi"}'::jsonb,
    '2026-02-18T04:02:16Z'
  )
  ON CONFLICT (delivery_id) DO NOTHING;

END $$;
