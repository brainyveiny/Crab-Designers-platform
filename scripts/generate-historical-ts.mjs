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

async function main() {
  const allCommits = [];

  for (const repo of REPOS) {
    try {
      const res = await fetch(`https://api.github.com/repos/${repo.owner}/${repo.name}/commits?per_page=100`, {
        headers: {
          "User-Agent": "Crab-Traceability",
          Accept: "application/vnd.github.v3+json",
        },
      });
      if (!res.ok) continue;
      const commits = await res.json();
      if (!Array.isArray(commits)) continue;

      for (let i = 0; i < commits.length; i++) {
        const c = commits[i];
        const sha = c.sha;
        allCommits.push({
          id: `c${(allCommits.length + 1).toString().padStart(31, "0")}`,
          companyId: COMPANY_ID,
          repositoryMappingId: repo.id,
          projectId: repo.projectId,
          githubRepoId: repo.repoId,
          sha: sha,
          message: c.commit?.message || "",
          authorName: c.commit?.author?.name || null,
          authorEmail: c.commit?.author?.email ? "167598898+brainyveiny@users.noreply.github.com" : null,
          authorLogin: c.author?.login || null,
          authorAvatarUrl: c.author?.avatar_url || null,
          committerName: c.commit?.committer?.name || null,
          committerEmail: c.commit?.committer?.email ? "167598898+brainyveiny@users.noreply.github.com" : null,
          committerLogin: c.committer?.login || null,
          authoredAt: c.commit?.author?.date || new Date().toISOString(),
          committedAt: c.commit?.committer?.date || c.commit?.author?.date || new Date().toISOString(),
          htmlUrl: c.html_url || `https://github.com/${repo.owner}/${repo.name}/commit/${sha}`,
          additions: 0,
          deletions: 0,
          changedFiles: [],
          rawMetadata: {},
          createdAt: c.commit?.committer?.date || new Date().toISOString(),
        });
      }
    } catch (e) {
      console.error(repo.name, e);
    }
  }

  const fileContent = `import "server-only";
import type { GithubCommit } from "@/types";

export const HISTORICAL_GITHUB_COMMITS: GithubCommit[] = ${JSON.stringify(allCommits, null, 2)};

export function getHistoricalCommitsForMapping(mappingId: string, page = 1, pageSize = 20) {
  const matching = HISTORICAL_GITHUB_COMMITS.filter((c) => c.repositoryMappingId === mappingId);
  const fromIndex = (page - 1) * pageSize;
  const commits = matching.slice(fromIndex, fromIndex + pageSize);
  return {
    commits,
    totalCount: matching.length,
    page,
    pageSize,
    hasMore: fromIndex + commits.length < matching.length,
  };
}

export function getHistoricalCommitsCountForRepo(repoName: string): number {
  const repo = ${JSON.stringify(REPOS)}.find((r) => r.name.toLowerCase() === repoName.toLowerCase());
  if (!repo) return 0;
  return HISTORICAL_GITHUB_COMMITS.filter((c) => c.repositoryMappingId === repo.id).length;
}
`;

  fs.writeFileSync("src/lib/server/github-historical-commits.ts", fileContent, "utf8");
  console.log(`Successfully wrote ${allCommits.length} commits to src/lib/server/github-historical-commits.ts`);
}

main();
