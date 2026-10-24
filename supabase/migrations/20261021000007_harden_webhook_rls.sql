-- Crab HQ — Hardening Webhook Row-Level Security & Engineering Event Provenance
-- Version: 20261021000007_harden_webhook_rls.sql
-- Description: Revokes client-side INSERT on engineering_events, drops permissive policy,
--              and strictly restricts evidence ingestion to privileged service_role context.

-- ─── 1. Drop Permissive Engineering Events Insert Policy ──────────────

DROP POLICY IF EXISTS "eng_events_insert_server" ON engineering_events;

-- ─── 2. Explicitly Deny Client-Side Insert on Engineering Events ──────
-- Authenticated users (members, founders, creators) cannot forge engineering events
-- or manipulate the verified flag directly over the Supabase client.
CREATE POLICY "eng_events_deny_client_insert" ON engineering_events
    FOR INSERT
    TO authenticated, anon
    WITH CHECK (false);

-- ─── 3. Enforce Strict Append-Only and Service-Role Grants ────────────
-- Revoke INSERT, UPDATE, DELETE from non-service-role database roles.
REVOKE INSERT, UPDATE, DELETE ON engineering_events FROM anon, authenticated;
GRANT SELECT ON engineering_events TO authenticated;

-- Ensure service_role has full management privileges (bypasses RLS by default)
GRANT ALL ON engineering_events TO service_role;
GRANT ALL ON github_repository_mappings TO service_role;

-- ─── 4. Comments Documenting Security Boundary ────────────────────────
COMMENT ON TABLE engineering_events IS
'Cryptographically verified engineering evidence streamed from external source providers (e.g. GitHub). Ingestion is strictly restricted to service_role context after HMAC-SHA256 signature verification. Client-side mutations are denied.';
