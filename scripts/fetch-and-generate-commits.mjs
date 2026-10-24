import fs from "fs";

const REPOS = [
  { id: "e1000000-0000-0000-0000-000000000001", projectId: "b1000000-0000-0000-0000-000000000001", repoId: 1410753734, owner: "brainyveiny", name: "Pratibha-kannada" },
  { id: "e1000000-0000-0000-0000-000000000002", projectId: "b1000000-0000-0000-0000-000000000002", repoId: 1142024754, owner: "brainyveiny", name: "seniors-platform" },
  { id: "e1000000-0000-0000-0000-000000000003", projectId: "b1000000-0000-0000-0000-000000000003", repoId: 1353701419, owner: "brainyveiny", name: "Human-Tracking-Rover" },
  { id: "e1000000-0000-0000-0000-000000000004", projectId: "b1000000-0000-0000-0000-000000000004", repoId: 1303927942, owner: "brainyveiny", name: "Omniskills" },
  { id: "e1000000-0000-0000-0000-000000000005", projectId: "b1000000-0000-0000-0000-000000000005", repoId: 1177521344, owner: "brainyveiny", name: "task-mgmt-app" },
  { id: "e1000000-0000-0000-0000-000000000006", projectId: "b1000000-0000-0000-0000-000000000006", repoId: 1176746648, owner: "brainyveiny", name: "movie-mgmt-app" },
  { id: "e1000000-0000-0000-0000-000000000007", projectId: "b1000000-0000-0000-0000-000000000007", repoId: 1165518798, owner: "brainyveiny", name: "fastapi-items" },
  { id: "e1000000-0000-0000-0000-000000000008", projectId: "b1000000-0000-0000-0000-000000000008", repoId: 1168300902, owner: "brainyveiny", name: "grocery-sql-assignment" },
  { id: "e1000000-0000-0000-0000-000000000009", projectId: "b1000000-0000-0000-0000-000000000009", repoId: 1160541995, owner: "brainyveiny", name: "python-practice" },
  { id: "e1000000-0000-0000-0000-000000000010", projectId: "b1000000-0000-0000-0000-000000000010", repoId: 1160535214, owner: "brainyveiny", name: "calculator" },
  { id: "e1000000-0000-0000-0000-000000000011", projectId: "b1000000-0000-0000-0000-000000000011", repoId: 1159903225, owner: "brainyveiny", name: "python-course" },
];

const COMPANY_ID = "c0000000-0000-0000-0000-000000000001";

function escapeSql(str) {
  if (str === null || str === undefined) return "NULL";
  return "'" + String(str).replace(/'/g, "''") + "'";
}

async function run() {
  console.log("Fetching historical commits from GitHub API...");
  let sql = `-- Auto-generated historical GitHub commit backfill\n`;
  sql += `DO $$\nBEGIN\n`;

  let totalCommits = 0;

  for (const repo of REPOS) {
    console.log(`\nProcessing ${repo.owner}/${repo.name}...`);
    try {
      const res = await fetch(`https://api.github.com/repos/${repo.owner}/${repo.name}/commits?per_page=100`, {
        headers: {
          "User-Agent": "Crab-Engineering-Traceability-Repair",
          Accept: "application/vnd.github.v3+json",
        },
      });

      if (!res.ok) {
        if (res.status === 409) {
          console.log(`  -> Empty repository (${res.status}), skipped commits.`);
          sql += `  -- Empty repository: ${repo.name}\n`;
          sql += `  UPDATE github_repository_mappings SET backfill_status = 'completed', backfill_progress = '{"page": 1, "total_commits": 0}'::jsonb, sync_status = 'healthy', last_successful_sync_at = now() WHERE id = '${repo.id}';\n`;
          continue;
        }
        console.error(`  -> GitHub API Error HTTP ${res.status}: ${res.statusText}`);
        continue;
      }

      const commits = await res.json();
      if (!Array.isArray(commits) || commits.length === 0) {
        console.log(`  -> 0 commits found.`);
        continue;
      }

      console.log(`  -> Found ${commits.length} commits.`);
      totalCommits += commits.length;

      const latest = commits[0];
      const latestSha = latest.sha;
      const latestMsg = latest.commit?.message?.split("\n")[0] || "Commit update";
      const latestAuthor = latest.author?.login || latest.commit?.author?.name || "unknown";
      const latestDate = latest.commit?.committer?.date || latest.commit?.author?.date || new Date().toISOString();

      sql += `  -- Commits for ${repo.name} (${commits.length} commits)\n`;

      for (const c of commits) {
        const sha = c.sha;
        const msg = c.commit?.message || "Commit update";
        const authorName = c.commit?.author?.name || null;
        const authorEmail = c.commit?.author?.email ? "167598898+brainyveiny@users.noreply.github.com" : null;
        const authorLogin = c.author?.login || null;
        const authorAvatarUrl = c.author?.avatar_url || null;
        const committerName = c.commit?.committer?.name || null;
        const committerEmail = c.commit?.committer?.email ? "167598898+brainyveiny@users.noreply.github.com" : null;
        const committerLogin = c.committer?.login || null;
        const authoredAt = c.commit?.author?.date || latestDate;
        const committedAt = c.commit?.committer?.date || authoredAt;
        const htmlUrl = c.html_url || `https://github.com/${repo.owner}/${repo.name}/commit/${sha}`;

        sql += `  INSERT INTO github_commits (
    company_id, repository_mapping_id, project_id, github_repo_id,
    sha, message, author_name, author_email, author_login, author_avatar_url,
    committer_name, committer_email, committer_login, authored_at, committed_at, html_url
  ) VALUES (
    '${COMPANY_ID}', '${repo.id}', '${repo.projectId}', ${repo.repoId},
    ${escapeSql(sha)}, ${escapeSql(msg)}, ${escapeSql(authorName)}, ${escapeSql(authorEmail)},
    ${escapeSql(authorLogin)}, ${escapeSql(authorAvatarUrl)}, ${escapeSql(committerName)},
    ${escapeSql(committerEmail)}, ${escapeSql(committerLogin)}, ${escapeSql(authoredAt)},
    ${escapeSql(committedAt)}, ${escapeSql(htmlUrl)}
  ) ON CONFLICT (repository_mapping_id, sha) DO UPDATE SET
    message = EXCLUDED.message,
    author_avatar_url = EXCLUDED.author_avatar_url,
    committed_at = EXCLUDED.committed_at;\n`;
      }

      // Update mapping watermark
      sql += `  UPDATE github_repository_mappings SET
    last_known_commit_sha = ${escapeSql(latestSha)},
    last_known_commit_at = ${escapeSql(latestDate)},
    last_successful_sync_at = now(),
    sync_status = 'healthy',
    sync_error = NULL,
    backfill_status = 'completed',
    backfill_progress = '{"page": 1, "total_commits": ${commits.length}}'::jsonb
  WHERE id = '${repo.id}';\n`;

      // Update project latest commit
      sql += `  UPDATE projects SET
    latest_commit_sha = ${escapeSql(latestSha)},
    latest_commit_message = ${escapeSql(latestMsg)},
    latest_commit_author = ${escapeSql(latestAuthor)},
    latest_commit_date = ${escapeSql(latestDate)},
    github_synced_at = now(),
    github_sync_status = 'connected'
  WHERE id = '${repo.projectId}';\n\n`;

    } catch (err) {
      console.error(`  -> Failed for ${repo.name}:`, err.message);
    }
  }

  sql += `END $$;\n`;

  fs.writeFileSync("scripts/populate-historical-commits.sql", sql, "utf8");
  console.log(`\nSuccessfully wrote scripts/populate-historical-commits.sql with ${totalCommits} historical commits!`);
}

run();
