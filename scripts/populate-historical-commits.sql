-- Auto-generated historical GitHub commit backfill
DO $$
BEGIN
  -- Commits for Pratibha-kannada (9 commits)
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 1410753734,
    '805b962c2abfcd646eaa4d11cb1195855e9b705a', 'feat: mobile UI refinement, typography hierarchy, and class numbering correction', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-10-12T17:39:43Z',
    '2026-10-12T17:39:43Z', 'https://github.com/brainyveiny/Pratibha-kannada/commit/805b962c2abfcd646eaa4d11cb1195855e9b705a'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 1410753734,
    'aec790f76fb0e9e52663631cbd06bb701cde8e4a', 'feat: restrict academic levels to Classes 8-10 & PUC and update complete documentation', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-10-11T07:44:42Z',
    '2026-10-11T07:44:42Z', 'https://github.com/brainyveiny/Pratibha-kannada/commit/aec790f76fb0e9e52663631cbd06bb701cde8e4a'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 1410753734,
    '7eb788758c300846f556febda05d94527223e847', 'Merge feature/stage-a-cms-detail-delivery: live Kannada particle background, iOS Liquid Glass, and restored ambient gradients', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-10-11T06:33:42Z',
    '2026-10-11T06:33:42Z', 'https://github.com/brainyveiny/Pratibha-kannada/commit/7eb788758c300846f556febda05d94527223e847'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 1410753734,
    '4208486aaebe8b01e251d43f25c87f3392f1b085', 'feat: live Kannada particle typography background, iOS Liquid Glass, and restored ambient gradients', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-10-11T06:26:25Z',
    '2026-10-11T06:26:25Z', 'https://github.com/brainyveiny/Pratibha-kannada/commit/4208486aaebe8b01e251d43f25c87f3392f1b085'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 1410753734,
    '42635caf696cd092b7e0cb046d6f495594a9e217', 'Merge pull request #1 from brainyveiny/feature/stage-a-cms-detail-delivery

Feature/stage a cms detail delivery', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-10-10T11:46:23Z',
    '2026-10-10T11:46:23Z', 'https://github.com/brainyveiny/Pratibha-kannada/commit/42635caf696cd092b7e0cb046d6f495594a9e217'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 1410753734,
    'e4e01891a31427e02cf23aa2de2c48199a861c64', 'feat: implement live autocomplete, transliteration search, and language mode polish

- Add persistent global language mode toggle (Kannada / English) with cookie & localStorage sync
- Implement accurate Kannada-English transliteration and partial-prefix keystroke autocomplete
- Implement general linguistic singular/plural normalization (stemming, -ಗಳು suffix derivation)
- Add accessible LiveSearchAutocomplete combobox component on Home hero and Dashboard
- Add expandable verified Kannada grammatical glossary and content audit CLI engine
- Polish Auth UI (login/register) with mobile-responsive, high-contrast, accessible forms
- Harden admin authorization with timingSafeEqual, strict ADMIN_EMAILS enforcement, and role safety
- Add comprehensive Jest unit test suites for transliteration, audit, security, and autocomplete', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-10-10T09:50:09Z',
    '2026-10-10T09:51:19Z', 'https://github.com/brainyveiny/Pratibha-kannada/commit/e4e01891a31427e02cf23aa2de2c48199a861c64'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 1410753734,
    'e951fd7545d4c1f15de80ce674406504cd576354', 'fix(stage-a): resolve CMS resources in detail route with UUID validation and React cache', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-10-09T05:07:20Z',
    '2026-10-09T05:07:20Z', 'https://github.com/brainyveiny/Pratibha-kannada/commit/e951fd7545d4c1f15de80ce674406504cd576354'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 1410753734,
    '7da0d658cf0a99147a11fd916fbf55dec4efa346', 'baseline: preserve admin CMS, dashboard integration, and untrack users.json', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-10-09T04:46:58Z',
    '2026-10-09T04:46:58Z', 'https://github.com/brainyveiny/Pratibha-kannada/commit/7da0d658cf0a99147a11fd916fbf55dec4efa346'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 1410753734,
    'ff543c69ee58ade7a57e5b4fc9d29fe2d9e7244c', 'Pratibha Kannada', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-10-08T18:05:24Z',
    '2026-10-08T18:05:24Z', 'https://github.com/brainyveiny/Pratibha-kannada/commit/ff543c69ee58ade7a57e5b4fc9d29fe2d9e7244c'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  UPDATE github_repository_mappings SET
    last_known_commit_sha = '805b962c2abfcd646eaa4d11cb1195855e9b705a',
    last_known_commit_at = '2026-10-12T17:39:43Z',
    last_successful_sync_at = now(),
    sync_status = 'healthy',
    sync_error = NULL,
    backfill_status = 'completed',
    backfill_progress = '{"page": 1, "total_commits": 9}'::jsonb
  WHERE id = 'e1000000-0000-0000-0000-000000000001';
  UPDATE projects SET
    latest_commit_sha = '805b962c2abfcd646eaa4d11cb1195855e9b705a',
    latest_commit_message = 'feat: mobile UI refinement, typography hierarchy, and class numbering correction',
    latest_commit_author = 'brainyveiny',
    latest_commit_date = '2026-10-12T17:39:43Z',
    github_synced_at = now(),
    github_sync_status = 'connected'
  WHERE id = 'b1000000-0000-0000-0000-000000000001';

  -- Commits for seniors-platform (54 commits)
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'f2685ccece0f674355ff5acc79fb20f8a3f85927', 'Migrate frontend to Next.js 14 + fix build errors

- Replace old HTML/CSS/JS frontend with Next.js 14 app
- Add Next.js app router with pages for student, teacher, school-admin, parent portals
- Add backend: studentController, studentRoutes, tenant middleware, errors/, services/
- Update authController, auth middleware, errorHandler, teacherRoutes, server.js
- Fix Button asChild TypeScript error in page.tsx
- Install @tailwindcss/typography
- Add frontend/.gitignore to exclude .next build artifacts', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-09-09T03:37:54Z',
    '2026-09-09T03:37:54Z', 'https://github.com/brainyveiny/seniors-platform/commit/f2685ccece0f674355ff5acc79fb20f8a3f85927'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'ad3cbd09f2a9be940ced33fde8672e1e6ee26767', 'feat: major update - payments, downloads, gamification, community features, and more', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-07-01T03:20:30Z',
    '2026-07-01T03:20:30Z', 'https://github.com/brainyveiny/seniors-platform/commit/ad3cbd09f2a9be940ced33fde8672e1e6ee26767'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '2dac3edfe09e168858457acca619da37629aea2d', 'fix: add root package.json and nixpacks.toml so Railway can find and start the backend', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-06-26T09:17:58Z',
    '2026-06-26T09:17:58Z', 'https://github.com/brainyveiny/seniors-platform/commit/2dac3edfe09e168858457acca619da37629aea2d'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '05795ba14b0034945af58f92e88ec501bb5f0467', 'fix: replace cors() package with raw manual CORS middleware to fix Railway preflight', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-06-26T09:11:45Z',
    '2026-06-26T09:11:45Z', 'https://github.com/brainyveiny/seniors-platform/commit/05795ba14b0034945af58f92e88ec501bb5f0467'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '03fe2a2e675071f59522f066f516f8b01af82d8a', 'fix: add explicit OPTIONS preflight handler to resolve CORS on Railway', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-06-26T09:09:40Z',
    '2026-06-26T09:09:40Z', 'https://github.com/brainyveiny/seniors-platform/commit/03fe2a2e675071f59522f066f516f8b01af82d8a'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'ecdbc8be19c6555c432a0b2b2b857bfa51e6101b', 'initial commit', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-02-11T07:30:33Z',
    '2026-02-11T07:30:33Z', 'https://github.com/brainyveiny/seniors-platform/commit/ecdbc8be19c6555c432a0b2b2b857bfa51e6101b'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'c39801fadbd101a20c43d8329953eb37195c7661', 'fix: Update login handlers and auth check for API response format

- Fixed student and teacher login to handle backend response structure
- Backend returns {success, data: {user, token}} format
- Simplified checkAuth to prevent settings page redirect
- All authentication flows now working correctly', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-02-05T11:09:04Z',
    '2026-02-05T11:09:04Z', 'https://github.com/brainyveiny/seniors-platform/commit/c39801fadbd101a20c43d8329953eb37195c7661'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'ba15579d807ec3afe677c9e61aad7c08005d3b31', 'fix: Change protect to verifyToken in notification routes

- Fixed Railway deployment crash
- Updated middleware import to match auth.js exports', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-02-05T09:17:07Z',
    '2026-02-05T09:17:07Z', 'https://github.com/brainyveiny/seniors-platform/commit/ba15579d807ec3afe677c9e61aad7c08005d3b31'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '9b97157422ca34bb60fbe1613dcae2e7cef63b38', 'feat: Implement push notifications system

- Backend: Add web-push dependency and notification infrastructure
  - Created Notification and PushSubscription models
  - Built notificationController with subscribe/unsubscribe/send endpoints
  - Added notification routes with VAPID key support
  - Integrated notification table sync in server startup

- Frontend: Complete notification management system
  - Created notification-manager.js with subscription handling
  - Enhanced service worker with push event handlers
  - Added notification preferences UI to settings page
  - Implemented toggle, test notification, and status display

- Configuration: Added VAPID keys to .env.example
- Generated VAPID keys for secure push messaging', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-02-05T09:08:24Z',
    '2026-02-05T09:08:24Z', 'https://github.com/brainyveiny/seniors-platform/commit/9b97157422ca34bb60fbe1613dcae2e7cef63b38'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '702c253d13bf3653796a7b6a2315e95e4ab3bb74', 'Add test features, portal themes, and sync manager', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-02-05T08:55:13Z',
    '2026-02-05T08:55:13Z', 'https://github.com/brainyveiny/seniors-platform/commit/702c253d13bf3653796a7b6a2315e95e4ab3bb74'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '665608bc9bd170609ff4b2f5e4044522d68b64bc', 'Add content management, analytics routes, and Chart.js visualizations', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-29T09:57:09Z',
    '2026-01-29T09:57:09Z', 'https://github.com/brainyveiny/seniors-platform/commit/665608bc9bd170609ff4b2f5e4044522d68b64bc'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'd2e73572b333da686368ed5edfb9ab251893972f', 'Fix CORS to allow all Vercel domains', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-29T08:08:40Z',
    '2026-01-29T08:08:40Z', 'https://github.com/brainyveiny/seniors-platform/commit/d2e73572b333da686368ed5edfb9ab251893972f'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '55d73d0b73f1dc201364b46098fae3a14bf7b2a4', 'Fix vercel.json configuration', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-29T07:51:19Z',
    '2026-01-29T07:51:19Z', 'https://github.com/brainyveiny/seniors-platform/commit/55d73d0b73f1dc201364b46098fae3a14bf7b2a4'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'e2c50eccd3001cda9a724b23a5cc7a243c0d90bb', 'Add Dockerfile to fix Railway build', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-29T07:26:08Z',
    '2026-01-29T07:26:08Z', 'https://github.com/brainyveiny/seniors-platform/commit/e2c50eccd3001cda9a724b23a5cc7a243c0d90bb'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'af8253089fea0d3b0c5901f3bf2b07f3caf35857', 'Fix Railway Docker secret error', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-29T07:21:28Z',
    '2026-01-29T07:21:28Z', 'https://github.com/brainyveiny/seniors-platform/commit/af8253089fea0d3b0c5901f3bf2b07f3caf35857'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'c6951f7f9532cdb2e302645e73096308ffa616b1', 'Add nixpacks config to fix Railway build error', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-29T07:18:42Z',
    '2026-01-29T07:18:42Z', 'https://github.com/brainyveiny/seniors-platform/commit/c6951f7f9532cdb2e302645e73096308ffa616b1'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '841d514485da29bfb07feb1a7ab427a07d0e04c7', 'Fix: Replace authenticateToken with verifyToken in all routes', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-29T07:01:48Z',
    '2026-01-29T07:01:48Z', 'https://github.com/brainyveiny/seniors-platform/commit/841d514485da29bfb07feb1a7ab427a07d0e04c7'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '0c66bba08822b5281cb49ba58cad7c12900a7147', 'Fix: Export isStudent, isTeacher, isAdmin middleware', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-29T06:41:41Z',
    '2026-01-29T06:41:41Z', 'https://github.com/brainyveiny/seniors-platform/commit/0c66bba08822b5281cb49ba58cad7c12900a7147'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '72e124d3c67b233fa3430ec33e8d9c10c2bef8e9', 'Initial commit - Seniors Platform with all features', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-29T06:29:57Z',
    '2026-01-29T06:29:57Z', 'https://github.com/brainyveiny/seniors-platform/commit/72e124d3c67b233fa3430ec33e8d9c10c2bef8e9'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '5133cd09b827eafcf40428c60602ad1546692211', 'Implement production security: helmet, rate limiting, XSS protection, input validation, error handling, logging', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-28T11:01:43Z',
    '2026-01-28T11:01:43Z', 'https://github.com/brainyveiny/seniors-platform/commit/5133cd09b827eafcf40428c60602ad1546692211'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '1c8989c46651c671785fe1d79b49385a8ff9d362', 'Trigger Railway redeployment - v1.0.1', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-28T10:48:13Z',
    '2026-01-28T10:48:13Z', 'https://github.com/brainyveiny/seniors-platform/commit/1c8989c46651c671785fe1d79b49385a8ff9d362'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '587ec13d135a2ee0bf740a15f045094266fe62f4', 'Fix teacher dashboard JS and backend route imports', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-28T10:42:10Z',
    '2026-01-28T10:42:10Z', 'https://github.com/brainyveiny/seniors-platform/commit/587ec13d135a2ee0bf740a15f045094266fe62f4'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '9eae5459483e10221c3614bb4a0b4af723759798', 'feat: Fix teacher dashboard redirect and implement all teacher portal features

- Fixed teacher-dashboard.js to prevent redirect to student dashboard
- Created My Students page with filtering and search
- Created My Classes page with class management
- Created Assignments page with active/grading/completed tabs
- Created Analytics page with performance metrics
- Updated teacher dashboard navigation links
- Implemented admin dashboard with content upload
- Added enhanced offline storage (500MB+)
- Added encryption service for student data security', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-27T08:53:43Z',
    '2026-01-27T08:53:43Z', 'https://github.com/brainyveiny/seniors-platform/commit/9eae5459483e10221c3614bb4a0b4af723759798'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'f312992892da8b70a37a237edae36c5fdc9e1b0c', 'feat: Add skeleton loaders, improve empty states, fix navigation redirects', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-27T08:13:20Z',
    '2026-01-27T08:13:20Z', 'https://github.com/brainyveiny/seniors-platform/commit/f312992892da8b70a37a237edae36c5fdc9e1b0c'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'e3e506e495af0b7910f7a3cbbf82333683237efe', 'Fix: Auth middleware import and re-enable gamification', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T17:56:06Z',
    '2026-01-26T17:56:06Z', 'https://github.com/brainyveiny/seniors-platform/commit/e3e506e495af0b7910f7a3cbbf82333683237efe'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '04c0a412a9d6c57aa6040e807b6b072c355d4b48', 'Emergency fix: Temporarily disable gamification to restore backend', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T17:48:32Z',
    '2026-01-26T17:48:32Z', 'https://github.com/brainyveiny/seniors-platform/commit/04c0a412a9d6c57aa6040e807b6b072c355d4b48'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'aadd6d578ec4df165790d03be6c3466e1e56e01c', 'Fix: Auto-sync gamification tables on server startup', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T17:43:12Z',
    '2026-01-26T17:43:12Z', 'https://github.com/brainyveiny/seniors-platform/commit/aadd6d578ec4df165790d03be6c3466e1e56e01c'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '364a984ff55fa1c93eb957db041338d13548e705', 'Complete gamification integration - points, badges, streaks, notifications', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T17:25:24Z',
    '2026-01-26T17:25:24Z', 'https://github.com/brainyveiny/seniors-platform/commit/364a984ff55fa1c93eb957db041338d13548e705'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'f5f36c12e3d6ed8bd6e965a04693bb7ea19b7c26', 'Add gamification frontend - badges, leaderboard, points system', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T17:14:44Z',
    '2026-01-26T17:14:44Z', 'https://github.com/brainyveiny/seniors-platform/commit/f5f36c12e3d6ed8bd6e965a04693bb7ea19b7c26'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '1bda6666203ace7a906d06afb784da79ab2a0f67', 'Add gamification system - points, badges, leaderboard', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T17:05:23Z',
    '2026-01-26T17:05:23Z', 'https://github.com/brainyveiny/seniors-platform/commit/1bda6666203ace7a906d06afb784da79ab2a0f67'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '0f95e58f10e23a70d19b096eca31a1b4a4a7e800', 'Add Vercel domain to CORS whitelist', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T14:50:22Z',
    '2026-01-26T14:50:22Z', 'https://github.com/brainyveiny/seniors-platform/commit/0f95e58f10e23a70d19b096eca31a1b4a4a7e800'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'd54bcc26cc36b5b32d456bb8b230920bad5b4bfb', 'Add rewrites to vercel.json', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T14:40:19Z',
    '2026-01-26T14:40:19Z', 'https://github.com/brainyveiny/seniors-platform/commit/d54bcc26cc36b5b32d456bb8b230920bad5b4bfb'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '6351063ea84956ed71ff619158c8c226522b7832', 'Fix broken HTML structure in login.html', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T14:31:02Z',
    '2026-01-26T14:31:02Z', 'https://github.com/brainyveiny/seniors-platform/commit/6351063ea84956ed71ff619158c8c226522b7832'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'fe07204e7c159720cd26fe1f0a033d38bbbb149c', 'Fix auth.js duplicates and add form IDs', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T14:13:48Z',
    '2026-01-26T14:13:48Z', 'https://github.com/brainyveiny/seniors-platform/commit/fe07204e7c159720cd26fe1f0a033d38bbbb149c'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '25a75e995609a52ebcb00a5305f5500d16dd6193', 'Simplify vercel config', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T13:22:57Z',
    '2026-01-26T13:22:57Z', 'https://github.com/brainyveiny/seniors-platform/commit/25a75e995609a52ebcb00a5305f5500d16dd6193'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '36e82f644f1305b767ef99c67b059798e042a69c', 'Use rewrites instead of outputDirectory', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T06:26:07Z',
    '2026-01-26T06:26:07Z', 'https://github.com/brainyveiny/seniors-platform/commit/36e82f644f1305b767ef99c67b059798e042a69c'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '81041608e242ddb16e84ef0e4f9805addb9fee06', 'Simplify Vercel config', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T06:23:21Z',
    '2026-01-26T06:23:21Z', 'https://github.com/brainyveiny/seniors-platform/commit/81041608e242ddb16e84ef0e4f9805addb9fee06'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '3513fbcb283b03f52ce196e917c0e196b189e185', 'Fix Vercel output directory configuration', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T06:15:19Z',
    '2026-01-26T06:15:19Z', 'https://github.com/brainyveiny/seniors-platform/commit/3513fbcb283b03f52ce196e917c0e196b189e185'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '3dffb51ad3f7ee7a8a196461291dadfc50327c2a', 'Fix Vercel deployment routing', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T06:12:44Z',
    '2026-01-26T06:12:44Z', 'https://github.com/brainyveiny/seniors-platform/commit/3dffb51ad3f7ee7a8a196461291dadfc50327c2a'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '056f021b5ce20f8b2c007d657772642f6085bf3c', 'Fix Vercel routing to frontend folder', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T06:00:59Z',
    '2026-01-26T06:00:59Z', 'https://github.com/brainyveiny/seniors-platform/commit/056f021b5ce20f8b2c007d657772642f6085bf3c'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'c09ddd052270d1fce481080714c059a36864a4bc', 'Fix Vercel routing', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T05:49:27Z',
    '2026-01-26T05:49:27Z', 'https://github.com/brainyveiny/seniors-platform/commit/c09ddd052270d1fce481080714c059a36864a4bc'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '6754764d9381f86cc22812a306e6a07170e1d1b2', 'Fix Vercel configuration for proper file serving', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T05:42:11Z',
    '2026-01-26T05:42:11Z', 'https://github.com/brainyveiny/seniors-platform/commit/6754764d9381f86cc22812a306e6a07170e1d1b2'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '39192d9f6fe6bd4b61a69f39f52abae9694c2e48', 'Fix vercel.json configuration', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T05:28:17Z',
    '2026-01-26T05:28:17Z', 'https://github.com/brainyveiny/seniors-platform/commit/39192d9f6fe6bd4b61a69f39f52abae9694c2e48'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '279dae78debc53c48cb8a23398047c21ca31a43c', 'Update frontend to use Railway production API', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T05:17:52Z',
    '2026-01-26T05:17:52Z', 'https://github.com/brainyveiny/seniors-platform/commit/279dae78debc53c48cb8a23398047c21ca31a43c'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '07f5e7f28c0f9bf2a80cdf23675ffac0ea1a207b', 'Update server.js comments for Railway deployment', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T04:50:58Z',
    '2026-01-26T04:50:58Z', 'https://github.com/brainyveiny/seniors-platform/commit/07f5e7f28c0f9bf2a80cdf23675ffac0ea1a207b'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'c79ae598c5cb67f9ec891f7f16bd74e103e8c44b', 'Fix Railway deployment - use Procfile instead of nixpacks', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-26T03:54:26Z',
    '2026-01-26T03:54:26Z', 'https://github.com/brainyveiny/seniors-platform/commit/c79ae598c5cb67f9ec891f7f16bd74e103e8c44b'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '37c07d5dec3be16af8ff1c3129b8367300d78d42', 'Fix Railway deployment - use nixpacksDir', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-25T22:36:14Z',
    '2026-01-25T22:36:14Z', 'https://github.com/brainyveiny/seniors-platform/commit/37c07d5dec3be16af8ff1c3129b8367300d78d42'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'a8a42cec0c5481c0f7c7d6715e5d95c49c739833', 'Fix Railway deployment configuration', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-25T22:31:08Z',
    '2026-01-25T22:31:08Z', 'https://github.com/brainyveiny/seniors-platform/commit/a8a42cec0c5481c0f7c7d6715e5d95c49c739833'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'ee73b8f7e42ee774cf8cee6f713b38d814ac59f4', 'Fix server to bind to 0.0.0.0 for Railway', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-25T22:26:12Z',
    '2026-01-25T22:26:12Z', 'https://github.com/brainyveiny/seniors-platform/commit/ee73b8f7e42ee774cf8cee6f713b38d814ac59f4'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'ec0e5a414ed678b0e91d6a638b48aaca9fd51054', 'Change seed endpoint to GET request', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-25T21:25:02Z',
    '2026-01-25T21:25:02Z', 'https://github.com/brainyveiny/seniors-platform/commit/ec0e5a414ed678b0e91d6a638b48aaca9fd51054'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '50f51b470bd8b6d025bd766bfd40b7aed61703af', 'Add database seed endpoint', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-25T21:20:00Z',
    '2026-01-25T21:20:00Z', 'https://github.com/brainyveiny/seniors-platform/commit/50f51b470bd8b6d025bd766bfd40b7aed61703af'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'f179bb20c44b1d77adfdbd7e939e3e143d4d3bf7', 'Add Railway configuration files', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-25T21:05:58Z',
    '2026-01-25T21:05:58Z', 'https://github.com/brainyveiny/seniors-platform/commit/f179bb20c44b1d77adfdbd7e939e3e143d4d3bf7'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    'ac8c68fd66638d9523fc222ffeeacb0d3a0d7e2f', 'Update database config for Railway deployment', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-25T20:55:44Z',
    '2026-01-25T20:55:44Z', 'https://github.com/brainyveiny/seniors-platform/commit/ac8c68fd66638d9523fc222ffeeacb0d3a0d7e2f'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1142024754,
    '4b749981e63f53bd29a52bfe6ecdfe984941dd06', 'Initial commit - Seniors platform', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-01-25T20:42:50Z',
    '2026-01-25T20:42:50Z', 'https://github.com/brainyveiny/seniors-platform/commit/4b749981e63f53bd29a52bfe6ecdfe984941dd06'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  UPDATE github_repository_mappings SET
    last_known_commit_sha = 'f2685ccece0f674355ff5acc79fb20f8a3f85927',
    last_known_commit_at = '2026-09-09T03:37:54Z',
    last_successful_sync_at = now(),
    sync_status = 'healthy',
    sync_error = NULL,
    backfill_status = 'completed',
    backfill_progress = '{"page": 1, "total_commits": 54}'::jsonb
  WHERE id = 'e1000000-0000-0000-0000-000000000002';
  UPDATE projects SET
    latest_commit_sha = 'f2685ccece0f674355ff5acc79fb20f8a3f85927',
    latest_commit_message = 'Migrate frontend to Next.js 14 + fix build errors',
    latest_commit_author = 'brainyveiny',
    latest_commit_date = '2026-09-09T03:37:54Z',
    github_synced_at = now(),
    github_sync_status = 'connected'
  WHERE id = 'b1000000-0000-0000-0000-000000000002';

  -- Commits for Human-Tracking-Rover (1 commits)
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000003', 1353701419,
    '137f5de0a5dc67737816b3a37fc70ca5dbdea992', 'Initial release: Autonomous Human-Tracking Rover

Distributed two-node robotic system:
- Raspberry Pi: MJPEG camera streamer + Flask REST server + GPIO motor/servo control + safety watchdog
- Laptop: YOLOv8n + KCF hybrid tracking + PD gimbal control + Flask-SocketIO web dashboard

Features:
- Hybrid perception pipeline (YOLOv8n every 3 frames, KCF tracking in between)
- 2-DOF PD pan/tilt gimbal centering with deadzone + forehead-targeting bias
- 5-frame median distance estimation for autonomous follow
- 500ms hardware safety watchdog on Pi
- Real-time web dashboard with WebSocket telemetry and WASD teleoperation
- Session MP4 video recording
- Legacy MobileNet-SSD prototype preserved in rover_laptop/ for reference

ECE Final Year Major Project', 'brainyveiny', 'brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'brainyveiny',
    'brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-09-01T15:21:21Z',
    '2026-09-01T15:21:21Z', 'https://github.com/brainyveiny/Human-Tracking-Rover/commit/137f5de0a5dc67737816b3a37fc70ca5dbdea992'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  UPDATE github_repository_mappings SET
    last_known_commit_sha = '137f5de0a5dc67737816b3a37fc70ca5dbdea992',
    last_known_commit_at = '2026-09-01T15:21:21Z',
    last_successful_sync_at = now(),
    sync_status = 'healthy',
    sync_error = NULL,
    backfill_status = 'completed',
    backfill_progress = '{"page": 1, "total_commits": 1}'::jsonb
  WHERE id = 'e1000000-0000-0000-0000-000000000003';
  UPDATE projects SET
    latest_commit_sha = '137f5de0a5dc67737816b3a37fc70ca5dbdea992',
    latest_commit_message = 'Initial release: Autonomous Human-Tracking Rover',
    latest_commit_author = 'brainyveiny',
    latest_commit_date = '2026-09-01T15:21:21Z',
    github_synced_at = now(),
    github_sync_status = 'connected'
  WHERE id = 'b1000000-0000-0000-0000-000000000003';

  -- Commits for Omniskills (4 commits)
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000004', 1303927942,
    '5be5fb6db78a3b13af350998736b5cf9ee115237', 'Remove stray duplicate photos and default vite SVG', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-07-17T14:08:20Z',
    '2026-07-17T14:08:20Z', 'https://github.com/brainyveiny/Omniskills/commit/5be5fb6db78a3b13af350998736b5cf9ee115237'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000004', 1303927942,
    'a8f6c85637e49447ce31c9331082a1bb66c926bc', 'Condense README to reduce verbosity while preserving design philosophy', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-07-17T14:01:23Z',
    '2026-07-17T14:01:23Z', 'https://github.com/brainyveiny/Omniskills/commit/a8f6c85637e49447ce31c9331082a1bb66c926bc'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000004', 1303927942,
    '27389e19331ce72c65d98ed181af9fff182b25b6', 'Remove emojis from README', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-07-17T13:55:21Z',
    '2026-07-17T13:55:21Z', 'https://github.com/brainyveiny/Omniskills/commit/27389e19331ce72c65d98ed181af9fff182b25b6'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000004', 1303927942,
    'a5b953e015dc3561bef78d88bc2fce74dce922fe', 'Initial commit of Omni Skills Olympiad landing page', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-07-17T13:48:58Z',
    '2026-07-17T13:48:58Z', 'https://github.com/brainyveiny/Omniskills/commit/a5b953e015dc3561bef78d88bc2fce74dce922fe'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  UPDATE github_repository_mappings SET
    last_known_commit_sha = '5be5fb6db78a3b13af350998736b5cf9ee115237',
    last_known_commit_at = '2026-07-17T14:08:20Z',
    last_successful_sync_at = now(),
    sync_status = 'healthy',
    sync_error = NULL,
    backfill_status = 'completed',
    backfill_progress = '{"page": 1, "total_commits": 4}'::jsonb
  WHERE id = 'e1000000-0000-0000-0000-000000000004';
  UPDATE projects SET
    latest_commit_sha = '5be5fb6db78a3b13af350998736b5cf9ee115237',
    latest_commit_message = 'Remove stray duplicate photos and default vite SVG',
    latest_commit_author = 'brainyveiny',
    latest_commit_date = '2026-07-17T14:08:20Z',
    github_synced_at = now(),
    github_sync_status = 'connected'
  WHERE id = 'b1000000-0000-0000-0000-000000000004';

  -- Commits for task-mgmt-app (36 commits)
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '353e8338ffec63bca445b47b52f063811e0a9e2c', 'refactor: fix load_dotenv order, guard int(user_id), clean README, update .gitignore', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-04-06T05:40:13Z',
    '2026-04-06T05:42:17Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/353e8338ffec63bca445b47b52f063811e0a9e2c'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '0557be4d8a2fe6a458269f549fcd270f0e10aab6', 'Merge pull request #4 from brainyveiny/feature/cleanup-and-fixes

fix: resolve 500 error in PUT /tasks/{task_id} - safe due_date handli…', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-03-30T10:38:33Z',
    '2026-03-30T10:38:33Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/0557be4d8a2fe6a458269f549fcd270f0e10aab6'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'b6137559d49e4509a893067b4cb20c34643e3eb8', 'docs: add professional README with architecture, API, setup, and security sections', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-30T10:37:59Z',
    '2026-03-30T10:37:59Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/b6137559d49e4509a893067b4cb20c34643e3eb8'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'e14ba666f986243e8a5fca5144c01c2c0714a873', 'Fix: resolve 500 error in PUT /tasks/{task_id} - safe due_date handling', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-30T10:20:22Z',
    '2026-03-30T10:20:22Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/e14ba666f986243e8a5fca5144c01c2c0714a873'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '59ffeba241f3cdde036b1375dd04f250e81ff7b6', 'fix: resolve 500 error in PUT /tasks/{task_id} - safe due_date handling and explicit field updates', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-30T09:46:01Z',
    '2026-03-30T09:46:01Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/59ffeba241f3cdde036b1375dd04f250e81ff7b6'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '6fa49c4cdda5bb116f1766329acff8507bcf1848', 'Merge pull request #3 from brainyveiny/feature/cleanup-and-fixes

Updated task management with fixed backend issues & frontend improvement.', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-03-30T09:28:10Z',
    '2026-03-30T09:28:10Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/6fa49c4cdda5bb116f1766329acff8507bcf1848'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'b70e545916c29d2ac7ecf1a17b827955df49c5a1', 'Updated task management with fixed backend issues &  frontend improvements', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-30T09:26:14Z',
    '2026-03-30T09:26:14Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/b70e545916c29d2ac7ecf1a17b827955df49c5a1'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '53f54fc909f2e247f0ff518f7a0dc27fa81e51ef', 'final: formatting, comments, cleanup, and fixes', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-24T06:50:39Z',
    '2026-03-24T06:50:39Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/53f54fc909f2e247f0ff518f7a0dc27fa81e51ef'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '143630454facb6768816b3b5c8b8e97aa80663f8', 'docs: add project README', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-23T06:49:40Z',
    '2026-03-23T06:49:40Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/143630454facb6768816b3b5c8b8e97aa80663f8'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'f5091cd810304f74a2a5c2c732adaf0079601892', 'docs: update README', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-23T06:42:51Z',
    '2026-03-23T06:42:51Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/f5091cd810304f74a2a5c2c732adaf0079601892'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '4d1e01fc15a8c15803ed25b2ec4ae1833796bbe0', 'add structured context-based comments to .ts files', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-19T06:32:01Z',
    '2026-03-19T06:32:01Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/4d1e01fc15a8c15803ed25b2ec4ae1833796bbe0'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'fd61bf15e8ae2e29aa3d0a7dc81c92a50d2707b0', 'updating comments for .Ts files', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-19T05:59:00Z',
    '2026-03-19T05:59:00Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/fd61bf15e8ae2e29aa3d0a7dc81c92a50d2707b0'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'eec867461489f10a6cbf36ebf53c6393348b7590', 'chore: update .gitignore and untrack production environment file', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-18T17:01:24Z',
    '2026-03-18T17:01:24Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/eec867461489f10a6cbf36ebf53c6393348b7590'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'ee5cc66c64d9e96c2ac8c3bea277868ed3836c9f', 'docs: add error handling, logging, concepts, and git sections to README', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-18T16:49:22Z',
    '2026-03-18T16:49:22Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/ee5cc66c64d9e96c2ac8c3bea277868ed3836c9f'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '8e874afc8fd3f1761c0afff3be1f8f3076cfca8c', 'docs: rewrite README based on actual codebase', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-18T16:44:34Z',
    '2026-03-18T16:44:34Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/8e874afc8fd3f1761c0afff3be1f8f3076cfca8c'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '0fa147e7b7c3e4c57c70a7c51f4bb07f6e3003ce', 'docs: update README to reflect current codebase', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-18T16:38:31Z',
    '2026-03-18T16:38:31Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/0fa147e7b7c3e4c57c70a7c51f4bb07f6e3003ce'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '32d6d4ec8716839ef1482111cd8e526a25d71d22', 'Merge pull request #2 from brainyveiny/refactor/backend-frontend-fixes

Refactor/backend frontend fixes', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-03-18T16:21:37Z',
    '2026-03-18T16:21:37Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/32d6d4ec8716839ef1482111cd8e526a25d71d22'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'ce37d7fa54fb9533e08c667e6dcf6be4eda02ec7', 'final: fix performance, validation, alerts, and UI improvements', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-18T16:15:47Z',
    '2026-03-18T16:18:52Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/ce37d7fa54fb9533e08c667e6dcf6be4eda02ec7'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '467e11fb75da44f8b2f9303135276a6e6526d24a', 'docs: add Features section, fix task_status param, add Improvements', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-18T08:20:51Z',
    '2026-03-18T16:18:52Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/467e11fb75da44f8b2f9303135276a6e6526d24a'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '20bea86ecf6e62e8b1cef89b723364d96b5864de', 'final: fix performance, validation, alerts, and UI improvements', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-18T16:15:47Z',
    '2026-03-18T16:15:47Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/20bea86ecf6e62e8b1cef89b723364d96b5864de'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'ed95b1d3577aa7ac3edf8f5f5a5bb5011d9e9bd2', 'docs: add Features section, fix task_status param, add Improvements', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-18T08:20:51Z',
    '2026-03-18T08:20:51Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/ed95b1d3577aa7ac3edf8f5f5a5bb5011d9e9bd2'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'ac8b1c518e0209e45c3046e6f91da28ef904a7bb', 'Merge pull request #1 from brainyveiny/refactor/backend fixes

refactor: fix backend security + validation, clean frontend TS comments', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-03-18T07:39:13Z',
    '2026-03-18T07:39:13Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/ac8b1c518e0209e45c3046e6f91da28ef904a7bb'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '470fbfebec0c0f68384eb2be4d25163bbc9af1ae', 'refactor: fix backend security + validation, clean frontend TS comments', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-18T07:30:55Z',
    '2026-03-18T07:30:55Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/470fbfebec0c0f68384eb2be4d25163bbc9af1ae'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'f819feaddf4a2d64f08801a01f106967ff51908b', 'fix: drag and drop task status update', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-17T06:18:34Z',
    '2026-03-17T06:18:34Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/f819feaddf4a2d64f08801a01f106967ff51908b'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '457d81636f0df4c6b931b4b1830dd5e6aac04ccf', 'Merge refactor-dashboard-template: Use ng-template for task cards', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-17T05:31:26Z',
    '2026-03-17T05:31:26Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/457d81636f0df4c6b931b4b1830dd5e6aac04ccf'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'b63f51ea8dec0b76fa4a5bb0908c8f886956c0d0', 'Refactor dashboard to use ng-template for task cards', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-17T05:29:31Z',
    '2026-03-17T05:29:31Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/b63f51ea8dec0b76fa4a5bb0908c8f886956c0d0'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'd727a6666aee4662effac92f86fc34043d908614', 'Fix page title from Frontend to Task Management App', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-17T05:27:10Z',
    '2026-03-17T05:27:10Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/d727a6666aee4662effac92f86fc34043d908614'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'fcf22b6e84727782584a2385f14b6b523ad76e58', 'Add README with setup instructions and API docs', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-14T18:45:42Z',
    '2026-03-14T18:45:42Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/fcf22b6e84727782584a2385f14b6b523ad76e58'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '17b73ffeedf92a960d88b62ac8aa1fb06a70ad9d', 'Add JWT interceptor and auth guard', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-14T18:45:30Z',
    '2026-03-14T18:45:30Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/17b73ffeedf92a960d88b62ac8aa1fb06a70ad9d'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'fba6d58385c588238a6f5b9977285d2163184449', 'Add task dashboard and task form components', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-14T18:45:16Z',
    '2026-03-14T18:45:16Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/fba6d58385c588238a6f5b9977285d2163184449'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '7ece07e5153134dd97341ae5d54da560a2ce858d', 'Add login and registration pages with form validation', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-14T18:44:37Z',
    '2026-03-14T18:44:37Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/7ece07e5153134dd97341ae5d54da560a2ce858d'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'e787a54e87f300a2cea73d5a0af70811cc30587f', 'Initialize Angular frontend with routing and app config', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-14T18:44:18Z',
    '2026-03-14T18:44:18Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/e787a54e87f300a2cea73d5a0af70811cc30587f'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '2467755f94452cdd71cf50a085be8bb2371fc759', 'Add FastAPI app entry point with CORS and request logging', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-14T18:43:43Z',
    '2026-03-14T18:43:43Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/2467755f94452cdd71cf50a085be8bb2371fc759'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    'c647d439ed163bf13ff017314ee66d45cce32cef', 'Add task CRUD endpoints with status filter and search', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-14T18:43:02Z',
    '2026-03-14T18:43:02Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/c647d439ed163bf13ff017314ee66d45cce32cef'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '68f5408fac2c8f2f7fc43813d9f4b16e635985d9', 'Add user registration and login with JWT authentication', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-14T18:42:46Z',
    '2026-03-14T18:42:46Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/68f5408fac2c8f2f7fc43813d9f4b16e635985d9'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 1177521344,
    '55e771883afb63cbf85617416e8f850fd69c018f', 'Set up backend with PostgreSQL, models and schemas', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-14T18:42:29Z',
    '2026-03-14T18:42:29Z', 'https://github.com/brainyveiny/task-mgmt-app/commit/55e771883afb63cbf85617416e8f850fd69c018f'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  UPDATE github_repository_mappings SET
    last_known_commit_sha = '353e8338ffec63bca445b47b52f063811e0a9e2c',
    last_known_commit_at = '2026-04-06T05:42:17Z',
    last_successful_sync_at = now(),
    sync_status = 'healthy',
    sync_error = NULL,
    backfill_status = 'completed',
    backfill_progress = '{"page": 1, "total_commits": 36}'::jsonb
  WHERE id = 'e1000000-0000-0000-0000-000000000005';
  UPDATE projects SET
    latest_commit_sha = '353e8338ffec63bca445b47b52f063811e0a9e2c',
    latest_commit_message = 'refactor: fix load_dotenv order, guard int(user_id), clean README, update .gitignore',
    latest_commit_author = 'brainyveiny',
    latest_commit_date = '2026-04-06T05:42:17Z',
    github_synced_at = now(),
    github_sync_status = 'connected'
  WHERE id = 'b1000000-0000-0000-0000-000000000005';

  -- Empty repository: movie-mgmt-app
  UPDATE github_repository_mappings SET backfill_status = 'completed', backfill_progress = '{"page": 1, "total_commits": 0}'::jsonb, sync_status = 'healthy', last_successful_sync_at = now() WHERE id = 'e1000000-0000-0000-0000-000000000006';
  -- Commits for fastapi-items (17 commits)
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    '3f0a69336648ce2946cdf110549258c077bd58c7', 'Update gitignore and untrack app.log', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-05T08:38:28Z',
    '2026-03-05T08:38:28Z', 'https://github.com/brainyveiny/fastapi-items/commit/3f0a69336648ce2946cdf110549258c077bd58c7'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    'd119552e1ce7e3b51c7b6ace7e410acc9498c723', 'Add app.log to gitignore', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-05T08:36:41Z',
    '2026-03-05T08:36:41Z', 'https://github.com/brainyveiny/fastapi-items/commit/d119552e1ce7e3b51c7b6ace7e410acc9498c723'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    '091d9bd006f00614ac3e85e0c700d46887dd397a', 'Merge branch ''main'' of https://github.com/brainyveiny/fastapi-items', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-05T08:34:03Z',
    '2026-03-05T08:34:03Z', 'https://github.com/brainyveiny/fastapi-items/commit/091d9bd006f00614ac3e85e0c700d46887dd397a'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    'fc74eb4f4907c5532bcc21b77f2c579b140b94e5', 'Add JWT auth, dependency injection, pydantic models, and logging', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-05T08:32:46Z',
    '2026-03-05T08:32:46Z', 'https://github.com/brainyveiny/fastapi-items/commit/fc74eb4f4907c5532bcc21b77f2c579b140b94e5'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    '6b54a04a974f39f5da42350a2ba43577ecd3b02e', 'Merge pull request #5 from brainyveiny/postgres-rawsql-crud

Postgres rawsql crud', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-03-04T08:32:21Z',
    '2026-03-04T08:32:21Z', 'https://github.com/brainyveiny/fastapi-items/commit/6b54a04a974f39f5da42350a2ba43577ecd3b02e'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    '607469847f7be489c33d724c1435595e59168beb', 'Updated database connection to practice_db on port 5433', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-04T08:24:40Z',
    '2026-03-04T08:25:38Z', 'https://github.com/brainyveiny/fastapi-items/commit/607469847f7be489c33d724c1435595e59168beb'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    '2f9da35460dd51bb919e80f41f3c610d3e4e11b4', 'Renamed default tag to CRUD opp in Swagger UI', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-02T12:17:32Z',
    '2026-03-04T08:25:38Z', 'https://github.com/brainyveiny/fastapi-items/commit/2f9da35460dd51bb919e80f41f3c610d3e4e11b4'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    'c594ebc35d1c2c5facd1ec62cca7312a8e06540b', 'Updated database connection to practice_db on port 5433', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-04T08:24:40Z',
    '2026-03-04T08:24:40Z', 'https://github.com/brainyveiny/fastapi-items/commit/c594ebc35d1c2c5facd1ec62cca7312a8e06540b'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    '9c452b4d6a30e05099f13889c0e06b83fde53938', 'Renamed default tag to CRUD opp in Swagger UI', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-02T12:17:32Z',
    '2026-03-02T12:17:32Z', 'https://github.com/brainyveiny/fastapi-items/commit/9c452b4d6a30e05099f13889c0e06b83fde53938'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    '8abf34cab01af671868692236c2e4d6d8abb2934', 'Merge pull request #4 from brainyveiny/postgres-rawsql-crud

RAW Query', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-03-02T10:53:38Z',
    '2026-03-02T10:53:38Z', 'https://github.com/brainyveiny/fastapi-items/commit/8abf34cab01af671868692236c2e4d6d8abb2934'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    'db3bed5f91087a9e570d700a32587e821a7835d2', 'RAW Query', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-02T10:52:04Z',
    '2026-03-02T10:52:04Z', 'https://github.com/brainyveiny/fastapi-items/commit/db3bed5f91087a9e570d700a32587e821a7835d2'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    'e386612d8ea5f820dffbba9650352cb799003d22', 'Merge pull request #3 from brainyveiny/sqlite_as_db

SQLite as database', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-02-25T16:46:54Z',
    '2026-02-25T16:46:54Z', 'https://github.com/brainyveiny/fastapi-items/commit/e386612d8ea5f820dffbba9650352cb799003d22'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    '4d85d165daf2aa807af660f7cd1be66d3c9ed687', 'SQLite as database', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-02-25T11:18:23Z',
    '2026-02-25T16:36:58Z', 'https://github.com/brainyveiny/fastapi-items/commit/4d85d165daf2aa807af660f7cd1be66d3c9ed687'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    'fc39c594662b65a1197385d77f153c38109c687c', 'Merge pull request #2 from brainyveiny/sqlite_as_db

Sqlite as db', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-02-25T11:22:17Z',
    '2026-02-25T11:22:17Z', 'https://github.com/brainyveiny/fastapi-items/commit/fc39c594662b65a1197385d77f153c38109c687c'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    '06ab706582a8050eb928a916084a327a03e66d4f', 'feat: use SQLite as database via SQLAlchemy', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-02-25T11:18:23Z',
    '2026-02-25T11:18:23Z', 'https://github.com/brainyveiny/fastapi-items/commit/06ab706582a8050eb928a916084a327a03e66d4f'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    '2dc18eb3ae79b8b15c26f7f855e0ddaa3fc63713', 'feat: use JSON file as database', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-02-24T09:40:51Z',
    '2026-02-24T09:40:51Z', 'https://github.com/brainyveiny/fastapi-items/commit/2dc18eb3ae79b8b15c26f7f855e0ddaa3fc63713'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 1165518798,
    '45d254677f916c5ec8e19f38988c9bcfba39143e', 'Initial commit: FastAPI CRUD app with in-memory storage', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-02-24T08:52:04Z',
    '2026-02-24T08:52:04Z', 'https://github.com/brainyveiny/fastapi-items/commit/45d254677f916c5ec8e19f38988c9bcfba39143e'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  UPDATE github_repository_mappings SET
    last_known_commit_sha = '3f0a69336648ce2946cdf110549258c077bd58c7',
    last_known_commit_at = '2026-03-05T08:38:28Z',
    last_successful_sync_at = now(),
    sync_status = 'healthy',
    sync_error = NULL,
    backfill_status = 'completed',
    backfill_progress = '{"page": 1, "total_commits": 17}'::jsonb
  WHERE id = 'e1000000-0000-0000-0000-000000000007';
  UPDATE projects SET
    latest_commit_sha = '3f0a69336648ce2946cdf110549258c077bd58c7',
    latest_commit_message = 'Update gitignore and untrack app.log',
    latest_commit_author = 'brainyveiny',
    latest_commit_date = '2026-03-05T08:38:28Z',
    github_synced_at = now(),
    github_sync_status = 'connected'
  WHERE id = 'b1000000-0000-0000-0000-000000000007';

  -- Commits for grocery-sql-assignment (4 commits)
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000008', 'b1000000-0000-0000-0000-000000000008', 1168300902,
    'ea43bc30489d097e84fb483a21f41c5f675fb083', 'Merge pull request #1 from brainyveiny/add-db-connect

add db_connect.py to grocery_db', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-03-02T11:49:35Z',
    '2026-03-02T11:49:35Z', 'https://github.com/brainyveiny/grocery-sql-assignment/commit/ea43bc30489d097e84fb483a21f41c5f675fb083'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000008', 'b1000000-0000-0000-0000-000000000008', 1168300902,
    '4b339a9a5347a42610f0a2a17807b53a21b7eee0', 'add db_connect.py to connect and setup grocery_db', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-03-02T11:43:31Z',
    '2026-03-02T11:43:31Z', 'https://github.com/brainyveiny/grocery-sql-assignment/commit/4b339a9a5347a42610f0a2a17807b53a21b7eee0'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000008', 'b1000000-0000-0000-0000-000000000008', 1168300902,
    '2413ef157d33a13f3ece99dea28e321085a1f6d5', 'Assignment Commit', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-02-27T08:44:45Z',
    '2026-02-27T08:44:45Z', 'https://github.com/brainyveiny/grocery-sql-assignment/commit/2413ef157d33a13f3ece99dea28e321085a1f6d5'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000008', 'b1000000-0000-0000-0000-000000000008', 1168300902,
    '46ab6e3a086545803a33e09ceb84be68ac1ac9ec', 'Initial commit', 'brainyveiny', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'GitHub',
    'noreply@github.com', 'web-flow', '2026-02-27T08:25:21Z',
    '2026-02-27T08:25:21Z', 'https://github.com/brainyveiny/grocery-sql-assignment/commit/46ab6e3a086545803a33e09ceb84be68ac1ac9ec'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  UPDATE github_repository_mappings SET
    last_known_commit_sha = 'ea43bc30489d097e84fb483a21f41c5f675fb083',
    last_known_commit_at = '2026-03-02T11:49:35Z',
    last_successful_sync_at = now(),
    sync_status = 'healthy',
    sync_error = NULL,
    backfill_status = 'completed',
    backfill_progress = '{"page": 1, "total_commits": 4}'::jsonb
  WHERE id = 'e1000000-0000-0000-0000-000000000008';
  UPDATE projects SET
    latest_commit_sha = 'ea43bc30489d097e84fb483a21f41c5f675fb083',
    latest_commit_message = 'Merge pull request #1 from brainyveiny/add-db-connect',
    latest_commit_author = 'brainyveiny',
    latest_commit_date = '2026-03-02T11:49:35Z',
    github_synced_at = now(),
    github_sync_status = 'connected'
  WHERE id = 'b1000000-0000-0000-0000-000000000008';

  -- Commits for python-practice (1 commits)
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000009', 'b1000000-0000-0000-0000-000000000009', 1160541995,
    'aa19b83b5db27597472bd43dc9e9f6ef5ca53183', 'python practice', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-02-18T04:18:09Z',
    '2026-02-18T04:18:09Z', 'https://github.com/brainyveiny/python-practice/commit/aa19b83b5db27597472bd43dc9e9f6ef5ca53183'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  UPDATE github_repository_mappings SET
    last_known_commit_sha = 'aa19b83b5db27597472bd43dc9e9f6ef5ca53183',
    last_known_commit_at = '2026-02-18T04:18:09Z',
    last_successful_sync_at = now(),
    sync_status = 'healthy',
    sync_error = NULL,
    backfill_status = 'completed',
    backfill_progress = '{"page": 1, "total_commits": 1}'::jsonb
  WHERE id = 'e1000000-0000-0000-0000-000000000009';
  UPDATE projects SET
    latest_commit_sha = 'aa19b83b5db27597472bd43dc9e9f6ef5ca53183',
    latest_commit_message = 'python practice',
    latest_commit_author = 'brainyveiny',
    latest_commit_date = '2026-02-18T04:18:09Z',
    github_synced_at = now(),
    github_sync_status = 'connected'
  WHERE id = 'b1000000-0000-0000-0000-000000000009';

  -- Commits for calculator (1 commits)
  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    'c0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000010', 'b1000000-0000-0000-0000-000000000010', 1160535214,
    '1b60c9fd3c59e6f203a4466f0596fba6d72b84e0', 'calculator sample proj', 'vamshi', '167598898+brainyveiny@users.noreply.github.com',
    'brainyveiny', 'https://avatars.githubusercontent.com/u/167598898?v=4', 'vamshi',
    '167598898+brainyveiny@users.noreply.github.com', 'brainyveiny', '2026-02-18T04:02:16Z',
    '2026-02-18T04:05:20Z', 'https://github.com/brainyveiny/calculator/commit/1b60c9fd3c59e6f203a4466f0596fba6d72b84e0'
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;
  UPDATE github_repository_mappings SET
    last_known_commit_sha = '1b60c9fd3c59e6f203a4466f0596fba6d72b84e0',
    last_known_commit_at = '2026-02-18T04:05:20Z',
    last_successful_sync_at = now(),
    sync_status = 'healthy',
    sync_error = NULL,
    backfill_status = 'completed',
    backfill_progress = '{"page": 1, "total_commits": 1}'::jsonb
  WHERE id = 'e1000000-0000-0000-0000-000000000010';
  UPDATE projects SET
    latest_commit_sha = '1b60c9fd3c59e6f203a4466f0596fba6d72b84e0',
    latest_commit_message = 'calculator sample proj',
    latest_commit_author = 'brainyveiny',
    latest_commit_date = '2026-02-18T04:05:20Z',
    github_synced_at = now(),
    github_sync_status = 'connected'
  WHERE id = 'b1000000-0000-0000-0000-000000000010';

  -- Empty repository: python-course
  UPDATE github_repository_mappings SET backfill_status = 'completed', backfill_progress = '{"page": 1, "total_commits": 0}'::jsonb, sync_status = 'healthy', last_successful_sync_at = now() WHERE id = 'e1000000-0000-0000-0000-000000000011';
END $$;
