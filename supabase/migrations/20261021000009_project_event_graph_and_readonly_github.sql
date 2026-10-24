-- Crab Designer Platform — Unified Project Event Graph & Immutable Audit Ledger
-- Version: 20261021000009_project_event_graph_and_readonly_github.sql
-- Description: Establishes append-only, immutable project event ledger and causal relationship graph
--              capturing external GitHub evidence and native Crab actions.

-- ─── 1. Project Events Table (Append-Only Unified Event Ledger) ─────────

CREATE TABLE IF NOT EXISTS project_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (length(trim(event_type)) > 0),
    schema_version INT NOT NULL DEFAULT 1,
    actor_type TEXT NOT NULL CHECK (actor_type IN ('authenticated_user', 'github_identity', 'integration', 'system')),
    actor_id TEXT NULL,
    actor_name TEXT NOT NULL CHECK (length(trim(actor_name)) > 0),
    occurred_at TIMESTAMPTZ NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    source_system TEXT NOT NULL CHECK (source_system IN ('crab', 'github', 'system')),
    external_event_id TEXT NULL,
    related_entity_type TEXT NULL,
    related_entity_id TEXT NULL,
    correlation_id UUID NULL,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    summary TEXT NOT NULL DEFAULT '',
    structured_details JSONB NOT NULL DEFAULT '{}'::jsonb,
    evidence_references JSONB NOT NULL DEFAULT '[]'::jsonb,
    idempotency_key TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Idempotency and Performance Indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_project_events_idempotency 
    ON project_events (company_id, idempotency_key) 
    WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_project_events_project_time 
    ON project_events (project_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_project_events_company_time 
    ON project_events (company_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_project_events_entity 
    ON project_events (related_entity_type, related_entity_id);

CREATE INDEX IF NOT EXISTS idx_project_events_source 
    ON project_events (source_system, event_type);

CREATE INDEX IF NOT EXISTS idx_project_events_correlation 
    ON project_events (correlation_id);

-- ─── 2. Project Event Edges Table (Causal & Relational Graph) ───────────

CREATE TABLE IF NOT EXISTS project_event_edges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    source_event_id UUID NOT NULL REFERENCES project_events(id) ON DELETE CASCADE,
    target_event_id UUID NOT NULL REFERENCES project_events(id) ON DELETE CASCADE,
    relationship_type TEXT NOT NULL CHECK (relationship_type IN (
        'caused_by',
        'responds_to',
        'implements',
        'verifies',
        'supersedes',
        'blocks',
        'unblocks',
        'references',
        'approves',
        'rejects',
        'resolves',
        'disputes'
    )),
    confidence TEXT NOT NULL DEFAULT 'confirmed_external' CHECK (confidence IN (
        'confirmed_external',
        'confirmed_native',
        'manual',
        'inferred'
    )),
    rationale TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_event_edge UNIQUE (source_event_id, target_event_id, relationship_type),
    CONSTRAINT chk_event_edge_no_self_link CHECK (source_event_id <> target_event_id)
);

CREATE INDEX IF NOT EXISTS idx_project_event_edges_source 
    ON project_event_edges (source_event_id);

CREATE INDEX IF NOT EXISTS idx_project_event_edges_target 
    ON project_event_edges (target_event_id);

CREATE INDEX IF NOT EXISTS idx_project_event_edges_project 
    ON project_event_edges (project_id);

-- ─── 3. Database-Level Immutability Enforcement ────────────────────────

CREATE OR REPLACE FUNCTION prevent_project_event_tampering()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Project event graph records are strictly immutable. Modification or deletion is forbidden.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_project_events_immutable ON project_events;
CREATE TRIGGER trg_project_events_immutable
    BEFORE UPDATE OR DELETE ON project_events
    FOR EACH ROW
    EXECUTE FUNCTION prevent_project_event_tampering();

DROP TRIGGER IF EXISTS trg_project_event_edges_immutable ON project_event_edges;
CREATE TRIGGER trg_project_event_edges_immutable
    BEFORE UPDATE OR DELETE ON project_event_edges
    FOR EACH ROW
    EXECUTE FUNCTION prevent_project_event_tampering();

-- ─── 4. Row-Level Security (RLS) & Tenant Isolation ────────────────────

ALTER TABLE project_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_event_edges ENABLE ROW LEVEL SECURITY;

-- 4.1 Select: Project events visible to company members with project read access
CREATE POLICY "project_events_select_company" ON project_events
    FOR SELECT
    USING (company_id = auth_user_company_id());

CREATE POLICY "project_event_edges_select_company" ON project_event_edges
    FOR SELECT
    USING (company_id = auth_user_company_id());

-- 4.2 Explicitly Deny Client-Side Insert/Update/Delete
-- Prevents untrusted clients from inserting fabricated external evidence or forging timestamps
CREATE POLICY "project_events_deny_client_mutation" ON project_events
    FOR ALL
    TO authenticated, anon
    USING (false)
    WITH CHECK (false);

CREATE POLICY "project_event_edges_deny_client_mutation" ON project_event_edges
    FOR ALL
    TO authenticated, anon
    USING (false)
    WITH CHECK (false);

-- 4.3 Grants: Revoke direct mutation from standard roles, grant select to authenticated, manage to service_role
REVOKE INSERT, UPDATE, DELETE ON project_events FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON project_event_edges FROM anon, authenticated;
GRANT SELECT ON project_events TO authenticated;
GRANT SELECT ON project_event_edges TO authenticated;

GRANT ALL ON project_events TO service_role;
GRANT ALL ON project_event_edges TO service_role;

-- ─── 5. Comments Documenting Security & Immutability Contract ──────────

COMMENT ON TABLE project_events IS
'Append-only, immutable event ledger unifying external GitHub evidence and Crab-native project actions. Client-side mutations are denied. Enforced by database triggers and service-role ingestion.';

COMMENT ON TABLE project_event_edges IS
'Causal and relational directed graph edges connecting project events with explicit relationship types and confidence classifications.';
