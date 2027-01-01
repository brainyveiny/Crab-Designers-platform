-- Phase 4 universal log + channels + teams/sub-teams (LOCAL DESIGN ONLY — not applied anywhere).
-- One append-only hash-chained log for every movement; Discord-like channels per project;
-- sub-teams with manager-only add/remove/swap. Removal = soft (history preserved) + access revoked.
-- RLS enabled, no permissive policies: service-role/server access only until policies are designed.

-- Universal log extends the Phase 3 audit chain (same table, richer attribution).
ALTER TABLE hq_audit_chain ADD COLUMN IF NOT EXISTS project_id TEXT;
ALTER TABLE hq_audit_chain ADD COLUMN IF NOT EXISTS category TEXT
  CHECK (category IN ('ticket','access','break_glass','team','channel','standards','budget','kpi','privacy','system'));
-- Append-only: no UPDATE/DELETE for app roles (enforced again by RLS absence of policies).

CREATE TABLE IF NOT EXISTS hq_teams ( -- sub-teams under a project
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) >= 2), purpose TEXT NOT NULL DEFAULT '',
  archived_at TIMESTAMPTZ, created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS hq_team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES hq_teams(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  role TEXT NOT NULL CHECK (role IN ('manager','lead','member','viewer')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_at TIMESTAMPTZ, removed_by UUID REFERENCES users(id) -- soft removal: history preserved
);
-- One active membership per person per sub-team; re-adding after removal creates a new row.
CREATE UNIQUE INDEX IF NOT EXISTS hq_team_members_active_unique
  ON hq_team_members (team_id, user_id) WHERE removed_at IS NULL;

CREATE TABLE IF NOT EXISTS hq_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (name ~ '^[a-z0-9][a-z0-9-]{1,39}$'), topic TEXT NOT NULL DEFAULT '',
  visibility TEXT NOT NULL DEFAULT 'project' CHECK (visibility IN ('project','private')),
  archived_at TIMESTAMPTZ, created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS hq_channels_active_name_unique
  ON hq_channels (project_id, name) WHERE archived_at IS NULL;
CREATE TABLE IF NOT EXISTS hq_channel_members ( -- private channels: listed people only (+ managers)
  channel_id UUID NOT NULL REFERENCES hq_channels(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  PRIMARY KEY (channel_id, user_id)
);
CREATE TABLE IF NOT EXISTS hq_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id UUID NOT NULL REFERENCES hq_channels(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id),
  body TEXT NOT NULL CHECK (length(trim(body)) > 0 AND length(body) <= 2000),
  mentions UUID[] NOT NULL DEFAULT '{}', pinned BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMPTZ, deleted_by UUID REFERENCES users(id), -- soft delete (moderation)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS hq_channel_reads ( -- unread counts
  user_id UUID NOT NULL REFERENCES users(id),
  channel_id UUID NOT NULL REFERENCES hq_channels(id) ON DELETE CASCADE,
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, channel_id)
);

ALTER TABLE hq_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_channel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE hq_channel_reads ENABLE ROW LEVEL SECURITY;
