\set ON_ERROR_STOP on

-- Ensure Supabase roles
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        CREATE ROLE authenticated;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        CREATE ROLE anon;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
        CREATE ROLE service_role;
    END IF;
END $$;

\i supabase/migrations/20261021000000_core_schema.sql
\i supabase/migrations/20261021000001_rls_policies.sql
\i supabase/migrations/20261021000002_ventures_and_rbac.sql
\i supabase/migrations/20261021000003_submissions_domain.sql
\i supabase/migrations/20261021000004_submission_review_notes.sql
\i supabase/migrations/20261021000005_company_pulse_and_strategy.sql
\i supabase/migrations/20261021000006_strategy_and_github_traceability.sql
\i supabase/migrations/20261021000007_harden_webhook_rls.sql
\i supabase/migrations/20261021000008_github_portfolio_intelligence.sql
\i supabase/migrations/20261021000009_project_event_graph_and_readonly_github.sql
\i supabase/migrations/20261021000010_transactional_audit_integrity.sql
\i supabase/seed.sql
