-- ============================================================================
-- Crab Designer Platform — Real PostgreSQL Failure-Injection & Transaction Test
-- Database: crab_tx_test (PostgreSQL 16)
-- Tests: Atomicity, Failure Injection, Rollback, Idempotency, RBAC, Causal Edges
-- ============================================================================

\set ON_ERROR_STOP on

-- 1. Create Clean Test Database
DROP DATABASE IF EXISTS crab_tx_test;
CREATE DATABASE crab_tx_test;

\c crab_tx_test

-- Create Supabase roles if they do not exist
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

-- 2. Execute Migrations
\i supabase/migrations/20261021000000_core_schema.sql
\i supabase/migrations/20261021000001_rls_policies.sql
\i supabase/migrations/20261021000002_ventures_and_rbac.sql
\i supabase/migrations/20261021000003_submissions_domain.sql
\i supabase/migrations/20261021000004_submission_review_notes.sql
\i supabase/migrations/20261021000009_project_event_graph_and_readonly_github.sql
\i supabase/migrations/20261021000010_transactional_audit_integrity.sql

-- 3. Seed Multi-Tenant Test Data
DO $$
DECLARE
    c_alpha UUID := '11111111-1111-4111-a111-111111111111';
    c_beta  UUID := '22222222-2222-4222-a222-222222222222';
    u_alice UUID := 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    u_bob   UUID := 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
    u_chuck UUID := 'cccccccc-cccc-4ccc-cccc-cccccccccccc';
    p_core  UUID := '33333333-3333-4333-a333-333333333333';
BEGIN
    INSERT INTO companies (id, name, slug) VALUES 
        (c_alpha, 'Alpha Corp', 'alpha-corp'),
        (c_beta, 'Beta Labs', 'beta-labs');

    INSERT INTO users (id, company_id, email, name, role, status) VALUES 
        (u_alice, c_alpha, 'alice@alpha.inc', 'Alice Founder', 'founder', 'active'),
        (u_bob,   c_alpha, 'bob@alpha.inc', 'Bob Contributor', 'member', 'active'),
        (u_chuck, c_beta,  'chuck@beta.inc', 'Chuck Outsider', 'member', 'active');

    INSERT INTO projects (id, company_id, owner_id, name, status, visibility) VALUES
        (p_core, c_alpha, u_alice, 'Autonomous Quantum Engine', 'active', 'company');

    INSERT INTO project_members (project_id, user_id, role) VALUES
        (p_core, u_alice, 'owner'),
        (p_core, u_bob, 'contributor');
END $$;

-- 4. Test 1: Successful Atomic Mutation & Event Insertion
DO $$
DECLARE
    v_res JSONB;
    v_item_id UUID;
    v_evt_count INT;
    v_item_count INT;
BEGIN
    RAISE NOTICE '=== TEST 1: Atomic Work Item Mutation and Event Ledger Insertion ===';
    
    v_res := create_work_item_tx(
        p_project_id => '33333333-3333-4333-a333-333333333333',
        p_title => 'Deploy Zero-Knowledge Audit Circuit',
        p_description => 'Ensure tamper-evident logging',
        p_priority => 'urgent',
        p_caller_id => 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
    );

    ASSERT (v_res->>'success')::BOOLEAN = true, 'Test 1 Failed: RPC returned success=false';
    v_item_id := (v_res->'work_item'->>'id')::UUID;

    SELECT count(*) INTO v_item_count FROM work_items WHERE id = v_item_id;
    SELECT count(*) INTO v_evt_count FROM project_events WHERE related_entity_id = v_item_id::text AND event_type = 'task_created';

    ASSERT v_item_count = 1, 'Test 1 Failed: Work item row missing';
    ASSERT v_evt_count = 1, 'Test 1 Failed: Project event row missing';

    RAISE NOTICE '✓ TEST 1 PASSED: Work item % and event created atomically in single transaction.', v_item_id;
END $$;

-- 5. Test 2: Injected Failure & Complete Transaction Rollback
-- We attach a temporary trigger to project_events that aborts insertion.
-- We verify that the domain work_item insertion is rolled back completely.
CREATE OR REPLACE FUNCTION inject_event_storage_failure()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'TEST_FAILURE_INJECTION: Storage subsystem unreachable';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_test_inject_failure
BEFORE INSERT ON project_events
FOR EACH ROW EXECUTE FUNCTION inject_event_storage_failure();

DO $$
DECLARE
    v_items_before INT;
    v_items_after INT;
    v_failed_as_expected BOOLEAN := false;
BEGIN
    RAISE NOTICE '=== TEST 2: Injected Event Failure Must Roll Back Business Mutation ===';

    SELECT count(*) INTO v_items_before FROM work_items;

    BEGIN
        PERFORM create_work_item_tx(
            p_project_id => '33333333-3333-4333-a333-333333333333',
            p_title => 'This task should NEVER persist due to event failure',
            p_priority => 'high',
            p_caller_id => 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
        );
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM LIKE '%TEST_FAILURE_INJECTION%' THEN
            v_failed_as_expected := true;
        ELSE
            RAISE EXCEPTION 'Unexpected error: %', SQLERRM;
        END IF;
    END;

    ASSERT v_failed_as_expected = true, 'Test 2 Failed: Transaction did not abort when event insertion failed';

    SELECT count(*) INTO v_items_after FROM work_items;
    ASSERT v_items_after = v_items_before, 'Test 2 Failed: ATOMICITY VIOLATED! Work item persisted despite event failure!';

    RAISE NOTICE '✓ TEST 2 PASSED: 100%% ACID atomicity verified. Work item completely rolled back when event ledger insert failed.';
END $$;

DROP TRIGGER trg_test_inject_failure ON project_events;
DROP FUNCTION inject_event_storage_failure();

-- 6. Test 3: Idempotent Retries Prevent Duplicate Mutations
DO $$
DECLARE
    v_res1 JSONB;
    v_res2 JSONB;
    v_count INT;
BEGIN
    RAISE NOTICE '=== TEST 3: Idempotency Under Retries ===';

    v_res1 := create_work_item_tx(
        p_project_id => '33333333-3333-4333-a333-333333333333',
        p_title => 'Webhook Delivered Task',
        p_idempotency_key => 'idemp-hook-delivery-999',
        p_caller_id => 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
    );

    v_res2 := create_work_item_tx(
        p_project_id => '33333333-3333-4333-a333-333333333333',
        p_title => 'Webhook Delivered Task (Duplicate Delivery)',
        p_idempotency_key => 'idemp-hook-delivery-999',
        p_caller_id => 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
    );

    ASSERT (v_res2->>'idempotent_replay')::BOOLEAN = true, 'Test 3 Failed: Second call was not marked idempotent replay';
    ASSERT (v_res1->'work_item'->>'id') = (v_res2->'work_item'->>'id'), 'Test 3 Failed: Different work items created for same idempotency key';

    SELECT count(*) INTO v_count FROM project_events WHERE idempotency_key = 'idemp-hook-delivery-999';
    ASSERT v_count = 1, 'Test 3 Failed: Duplicate project events created';

    RAISE NOTICE '✓ TEST 3 PASSED: Duplicate delivery deduplicated successfully; zero duplicate entities created.';
END $$;

-- 7. Test 4: Cross-Tenant Isolation Enforcement
DO $$
DECLARE
    v_cross_tenant_failed BOOLEAN := false;
BEGIN
    RAISE NOTICE '=== TEST 4: Cross-Tenant Boundary Enforcement ===';

    BEGIN
        -- Chuck from Beta Labs attempts to create a task in Alpha Corp's project
        PERFORM create_work_item_tx(
            p_project_id => '33333333-3333-4333-a333-333333333333',
            p_title => 'Malicious Cross-Tenant Task',
            p_caller_id => 'cccccccc-cccc-4ccc-cccc-cccccccccccc'
        );
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM LIKE '%Forbidden%' THEN
            v_cross_tenant_failed := true;
        ELSE
            RAISE EXCEPTION 'Unexpected error: %', SQLERRM;
        END IF;
    END;

    ASSERT v_cross_tenant_failed = true, 'Test 4 Failed: Cross-tenant access was NOT blocked!';

    RAISE NOTICE '✓ TEST 4 PASSED: Cross-tenant mutation securely rejected.';
END $$;

-- 8. Test 5: Decision Lifecycle, Causal Linking, and Immutability
DO $$
DECLARE
    c_alpha UUID := '11111111-1111-4111-a111-111111111111';
    u_alice UUID := 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    p_core  UUID := '33333333-3333-4333-a333-333333333333';
    v_entry_id UUID;
    v_prop_evt_id UUID;
    v_app_res JSONB;
    v_app_evt_id UUID;
    v_edge_count INT;
    v_reversal_res JSONB;
    v_all_events_count INT;
BEGIN
    RAISE NOTICE '=== TEST 5: Decision Lifecycle, Causal Linking & Append-Only History ===';

    -- 1. Create Decision Proposal Entry
    INSERT INTO entries (company_id, project_id, author_id, type, title, content, visibility)
    VALUES (c_alpha, p_core, u_alice, 'decision', 'Migrate to PostgreSQL 16 PL/pgSQL RPCs', 'Architecture consensus', 'company')
    RETURNING id INTO v_entry_id;

    INSERT INTO decisions (entry_id, reversibility, status)
    VALUES (v_entry_id, 'type_1', 'proposed');

    -- Proposal event
    INSERT INTO project_events (
        company_id, project_id, event_type, schema_version, actor_type, actor_id, actor_name,
        occurred_at, source_system, related_entity_type, related_entity_id, title
    ) VALUES (
        c_alpha, p_core, 'decision_proposed', 1, 'authenticated_user', u_alice::text, 'Alice',
        now() - INTERVAL '1 hour', 'crab', 'decision', v_entry_id::text, 'Decision proposed: PL/pgSQL'
    ) RETURNING id INTO v_prop_evt_id;

    -- 2. Approve Decision Transactionally
    v_app_res := approve_decision_tx(
        p_entry_id => v_entry_id,
        p_status => 'approved',
        p_rationale => 'Passed security architecture audit',
        p_caller_id => u_alice
    );

    v_app_evt_id := (v_app_res->>'event_id')::UUID;

    -- Verify causal edge was automatically created linking approval -> proposal
    SELECT count(*) INTO v_edge_count
    FROM project_event_edges
    WHERE source_event_id = v_app_evt_id
      AND target_event_id = v_prop_evt_id
      AND relationship_type = 'approves';

    ASSERT v_edge_count = 1, 'Test 5 Failed: Causal edge linking approval to proposal missing';

    -- 3. Now Reverse Decision (Status: rejected)
    v_reversal_res := approve_decision_tx(
        p_entry_id => v_entry_id,
        p_status => 'rejected',
        p_rationale => 'Superseded by distributed ledger requirement',
        p_caller_id => u_alice
    );

    -- 4. Verify Immutability: Previous proposal and approval events are STILL in the ledger!
    SELECT count(*) INTO v_all_events_count
    FROM project_events
    WHERE related_entity_id = v_entry_id::text;

    ASSERT v_all_events_count = 3, 'Test 5 Failed: Prior events were overwritten or deleted! Append-only violated.';

    RAISE NOTICE '✓ TEST 5 PASSED: Decision approved, causal edge formed, reversal appended without overwriting history (% events total).', v_all_events_count;
END $$;

-- 9. Test 6: Security Regression — Client Identity Spoofing Protection
DO $$
DECLARE
    u_alice UUID := 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    u_bob   UUID := 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
    p_core  UUID := '33333333-3333-4333-a333-333333333333';
    v_unauth_caught BOOLEAN := false;
    v_res JSONB;
    v_actor_recorded TEXT;
BEGIN
    RAISE NOTICE '=== TEST 6: Security Regression — Caller Spoofing Defense ===';

    -- Subtest 6A: Authenticated client without JWT claims attempts to pass arbitrary p_caller_id
    SET ROLE authenticated;
    PERFORM set_config('request.jwt.claim.sub', '', false);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', false);

    BEGIN
        PERFORM create_work_item_tx(
            p_project_id => p_core,
            p_title => 'Spoof Attempt Without JWT',
            p_caller_id => u_bob
        );
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM LIKE '%Caller identity could not be verified%' THEN
            v_unauth_caught := true;
        ELSE
            RAISE EXCEPTION 'Unexpected error: %', SQLERRM;
        END IF;
    END;

    ASSERT v_unauth_caught = true, 'Test 6A Failed: Untrusted caller succeeded without valid JWT';

    -- Subtest 6B: Authenticated client with Alice JWT attempts to spoof Bob in p_caller_id
    PERFORM set_config('request.jwt.claim.sub', u_alice::text, false);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', false);

    v_res := create_work_item_tx(
        p_project_id => p_core,
        p_title => 'Alice Task with Spoofed Bob Parameter',
        p_caller_id => u_bob
    );

    SELECT actor_id INTO v_actor_recorded
    FROM project_events
    WHERE related_entity_id = (v_res->'work_item'->>'id');

    ASSERT v_actor_recorded = u_alice::text, 'Test 6B Failed: Spoofed Bob actor ID was accepted over Alice JWT claim';

    RESET ROLE;
    PERFORM set_config('request.jwt.claim.sub', '', false);
    PERFORM set_config('request.jwt.claim.role', '', false);

    RAISE NOTICE '✓ TEST 6 PASSED: Caller spoofing securely rejected and authenticated JWT strictly enforced.';
END $$;

-- 10. Test 7: Idempotency Key Isolation across Entities and Projects
DO $$
DECLARE
    p_core UUID := '33333333-3333-4333-a333-333333333333';
    u_alice UUID := 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    v_key TEXT := 'shared-idemp-key-xyz';
    v_res_task JSONB;
    v_res_project JSONB;
BEGIN
    RAISE NOTICE '=== TEST 7: Cross-Entity Idempotency Key Isolation ===';

    -- 1. Create a task with key
    v_res_task := create_work_item_tx(
        p_project_id => p_core,
        p_title => 'Task With Idemp Key',
        p_idempotency_key => v_key,
        p_caller_id => u_alice
    );
    ASSERT (v_res_task->>'success')::BOOLEAN = true, 'Test 7 Failed: Task creation failed';

    -- 2. Retry identical task creation with same key -> Must replay cleanly
    DECLARE
        v_res_replay JSONB;
        v_cross_op_rejected BOOLEAN := false;
    BEGIN
        v_res_replay := create_work_item_tx(
            p_project_id => p_core,
            p_title => 'Task With Idemp Key (Retry)',
            p_idempotency_key => v_key,
            p_caller_id => u_alice
        );
        ASSERT (v_res_replay->>'idempotent_replay')::BOOLEAN = true, 'Test 7 Failed: Should be idempotent replay';
        ASSERT (v_res_replay->'work_item'->>'id') = (v_res_task->'work_item'->>'id'), 'Test 7 Failed: Replay returned different ID';

        -- 3. Attempt to reuse the SAME key for a different operation (create_project_tx)
        BEGIN
            PERFORM create_project_tx(
                p_name => 'Project With Reused Idemp Key',
                p_idempotency_key => v_key,
                p_caller_id => u_alice
            );
        EXCEPTION WHEN OTHERS THEN
            IF SQLERRM LIKE '%Conflict: Idempotency key%' THEN
                v_cross_op_rejected := true;
            ELSE
                RAISE EXCEPTION 'Unexpected error: %', SQLERRM;
            END IF;
        END;

        ASSERT v_cross_op_rejected = true, 'Test 7 Failed: Reusing idempotency key across different operations was NOT rejected!';
    END;

    RAISE NOTICE '✓ TEST 7 PASSED: Idempotency replay confirmed and cross-operation key reuse strictly rejected.';
END $$;

-- 11. Test 8: Transactional Submission Lifecycle & Review Outcomes
DO $$
DECLARE
    u_alice UUID := 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    u_bob   UUID := 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
    u_chuck UUID := 'cccccccc-cccc-4ccc-cccc-cccccccccccc';
    v_sub_res JSONB;
    v_sub_id UUID;
    v_review_res JSONB;
    v_unauth_caught BOOLEAN := false;
    v_cross_tenant_caught BOOLEAN := false;
    v_evt_count INT;
BEGIN
    RAISE NOTICE '=== TEST 8: Transactional Submissions & Review Outcomes ===';

    -- 1. Alice creates submission atomically
    v_sub_res := create_submission_tx(
        p_title => 'Autonomous Space Drone Protocol',
        p_description => 'Decentralized orbital coordination network',
        p_problem => 'Latency in orbital telemetry',
        p_solution => 'Mesh routing via low-earth orbit relays',
        p_caller_id => u_alice
    );
    ASSERT (v_sub_res->>'success')::BOOLEAN = true, 'Test 8 Failed: create_submission_tx failed';
    v_sub_id := (v_sub_res->'submission'->>'id')::UUID;

    -- Verify submission and initial event persisted atomically
    SELECT count(*) INTO v_evt_count FROM project_events 
    WHERE related_entity_id = v_sub_id::text AND event_type = 'concept_proposed';
    ASSERT v_evt_count = 1, 'Test 8 Failed: concept_proposed event not created';

    -- 2. Cross-Tenant review rejection: Chuck (from Beta Labs) tries to review Alpha Corp's submission
    BEGIN
        PERFORM update_submission_status_tx(
            p_submission_id => v_sub_id,
            p_target_status => 'under_review',
            p_caller_id => u_chuck
        );
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM LIKE '%Forbidden%' THEN
            v_cross_tenant_caught := true;
        END IF;
    END;
    ASSERT v_cross_tenant_caught = true, 'Test 8 Failed: Cross-tenant review was not blocked!';

    -- 3. Bob reviews submission to 'under_review'
    v_review_res := update_submission_status_tx(
        p_submission_id => v_sub_id,
        p_target_status => 'under_review',
        p_caller_id => u_bob
    );
    ASSERT (v_review_res->>'success')::BOOLEAN = true, 'Test 8 Failed: update to under_review failed';

    -- 4. Bob accepts submission with rationale
    v_review_res := update_submission_status_tx(
        p_submission_id => v_sub_id,
        p_target_status => 'accepted',
        p_rationale => 'Passed strategic feasibility assessment',
        p_caller_id => u_bob
    );
    ASSERT (v_review_res->>'success')::BOOLEAN = true, 'Test 8 Failed: update to accepted failed';

    -- Verify work_accepted event recorded
    SELECT count(*) INTO v_evt_count FROM project_events 
    WHERE related_entity_id = v_sub_id::text AND event_type = 'work_accepted';
    ASSERT v_evt_count = 1, 'Test 8 Failed: work_accepted event not created';

    RAISE NOTICE '✓ TEST 8 PASSED: Submission lifecycle and review outcome transactions verified with RBAC & tenant isolation.';
END $$;

-- 12. Test 9: Complete Atomic Submission Conversion & Injected Edge Failure Rollback
CREATE OR REPLACE FUNCTION inject_edge_storage_failure()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'TEST_EDGE_FAILURE_INJECTION: Edge graph subsystem failure';
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    u_alice UUID := 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    v_sub_res JSONB;
    v_sub_id UUID;
    v_conv_res JSONB;
    v_proj_id UUID;
    v_edge_count INT;
    v_dup_rejected BOOLEAN := false;
    v_sub2_res JSONB;
    v_sub2_id UUID;
    v_proj_count_before INT;
    v_proj_count_after INT;
    v_edge_failure_caught BOOLEAN := false;
BEGIN
    RAISE NOTICE '=== TEST 9: Atomic Submission Conversion & Injected Edge Failure Rollback ===';

    -- 1. Create and accept a submission
    v_sub_res := create_submission_tx(
        p_title => 'Project Conversion Opportunity',
        p_description => 'Ready for project graduation',
        p_caller_id => u_alice
    );
    v_sub_id := (v_sub_res->'submission'->>'id')::UUID;

    PERFORM update_submission_status_tx(
        p_submission_id => v_sub_id,
        p_target_status => 'under_review',
        p_caller_id => u_alice
    );
    PERFORM update_submission_status_tx(
        p_submission_id => v_sub_id,
        p_target_status => 'accepted',
        p_rationale => 'Approved for conversion',
        p_caller_id => u_alice
    );

    -- 2. Convert submission to project atomically
    v_conv_res := convert_submission_tx(
        p_submission_id => v_sub_id,
        p_target_type => 'project',
        p_caller_id => u_alice
    );
    ASSERT (v_conv_res->>'success')::BOOLEAN = true, 'Test 9 Failed: convert_submission_tx failed';
    v_proj_id := (v_conv_res->>'entity_id')::UUID;

    -- Verify causal edge was created linking project_created -> concept_proposed
    SELECT count(*) INTO v_edge_count FROM project_event_edges
    WHERE project_id = v_proj_id AND relationship_type = 'caused_by';
    ASSERT v_edge_count = 1, 'Test 9 Failed: Causal edge caused_by missing for converted project';

    -- 3. Duplicate Conversion Prevention: Calling again on same submission MUST fail with Conflict
    BEGIN
        PERFORM convert_submission_tx(
            p_submission_id => v_sub_id,
            p_target_type => 'project',
            p_caller_id => u_alice
        );
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM LIKE '%Conflict: Submission has already been converted%' THEN
            v_dup_rejected := true;
        END IF;
    END;
    ASSERT v_dup_rejected = true, 'Test 9 Failed: Duplicate conversion was not rejected!';

    -- 4. Injected Edge Failure: If edge graph insertion fails, entire conversion MUST rollback!
    -- Create another accepted submission
    v_sub2_res := create_submission_tx(
        p_title => 'Failing Conversion Opportunity',
        p_description => 'Must roll back on edge failure',
        p_caller_id => u_alice
    );
    v_sub2_id := (v_sub2_res->'submission'->>'id')::UUID;
    PERFORM update_submission_status_tx(p_submission_id => v_sub2_id, p_target_status => 'under_review', p_caller_id => u_alice);
    PERFORM update_submission_status_tx(p_submission_id => v_sub2_id, p_target_status => 'accepted', p_rationale => 'Approved', p_caller_id => u_alice);

    SELECT count(*) INTO v_proj_count_before FROM projects;

    -- Attach failure injection trigger to project_event_edges
    CREATE TRIGGER trg_test_inject_edge_failure
    BEFORE INSERT ON project_event_edges
    FOR EACH ROW EXECUTE FUNCTION inject_edge_storage_failure();

    BEGIN
        PERFORM convert_submission_tx(
            p_submission_id => v_sub2_id,
            p_target_type => 'project',
            p_caller_id => u_alice
        );
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM LIKE '%TEST_EDGE_FAILURE_INJECTION%' THEN
            v_edge_failure_caught := true;
        END IF;
    END;

    DROP TRIGGER trg_test_inject_edge_failure ON project_event_edges;

    ASSERT v_edge_failure_caught = true, 'Test 9 Failed: Injected edge failure did not abort transaction';

    SELECT count(*) INTO v_proj_count_after FROM projects;
    ASSERT v_proj_count_after = v_proj_count_before, 'Test 9 Failed: ATOMICITY VIOLATION! Project row persisted despite edge failure!';

    -- Verify submission was NOT converted
    ASSERT (SELECT converted_entity_id FROM submissions WHERE id = v_sub2_id) IS NULL, 'Test 9 Failed: Submission conversion state persisted!';

    RAISE NOTICE '✓ TEST 9 PASSED: Submission conversion ACID atomicity verified under edge failure injection and duplicate prevention confirmed.';
END $$;

DROP FUNCTION inject_edge_storage_failure();

-- 13. Test 10: Atomic Dispute Recording, Edge Failure Rollback & Idempotency
CREATE OR REPLACE FUNCTION inject_dispute_edge_failure()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.relationship_type = 'disputes' THEN
        RAISE EXCEPTION 'TEST_DISPUTE_EDGE_FAILURE: Injected edge write failure';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    u_alice UUID := 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    p_core  UUID := '33333333-3333-4333-a333-333333333333';
    v_task_res JSONB;
    v_target_evt_id UUID;
    v_dispute_res JSONB;
    v_dispute_evt_id UUID;
    v_edge_count INT;
    v_dispute_count_before INT;
    v_dispute_count_after INT;
    v_edge_failure_caught BOOLEAN := false;
BEGIN
    RAISE NOTICE '=== TEST 10: Atomic Dispute Recording, Injected Failure & Graph Integrity ===';

    -- 1. Create a task to get an event
    v_task_res := create_work_item_tx(
        p_project_id => p_core,
        p_title => 'Task Subject to Dispute',
        p_caller_id => u_alice
    );
    v_target_evt_id := (v_task_res->>'event_id')::UUID;

    -- 2. Record dispute atomically
    v_dispute_res := record_dispute_tx(
        p_project_id => p_core,
        p_target_event_id => v_target_evt_id,
        p_dispute_reason => 'Incorrect specifications applied',
        p_suggested_correction => 'Update circuit parameters to 256-bit',
        p_idempotency_key => 'dispute-key-001',
        p_caller_id => u_alice
    );
    ASSERT (v_dispute_res->>'success')::BOOLEAN = true, 'Test 10 Failed: record_dispute_tx failed';
    v_dispute_evt_id := (v_dispute_res->>'event_id')::UUID;

    -- Verify causal edge linking dispute -> target event
    SELECT count(*) INTO v_edge_count FROM project_event_edges
    WHERE source_event_id = v_dispute_evt_id
      AND target_event_id = v_target_evt_id
      AND relationship_type = 'disputes';
    ASSERT v_edge_count = 1, 'Test 10 Failed: disputes edge missing';

    -- 3. Idempotency replay check
    v_dispute_res := record_dispute_tx(
        p_project_id => p_core,
        p_target_event_id => v_target_evt_id,
        p_dispute_reason => 'Incorrect specifications applied (Retry)',
        p_idempotency_key => 'dispute-key-001',
        p_caller_id => u_alice
    );
    ASSERT (v_dispute_res->>'idempotent_replay')::BOOLEAN = true, 'Test 10 Failed: Dispute retry was not idempotent';

    -- 4. Injected Edge Failure Rollback:
    SELECT count(*) INTO v_dispute_count_before FROM project_events WHERE event_type = 'dispute_recorded';

    CREATE TRIGGER trg_test_dispute_edge_failure
    BEFORE INSERT ON project_event_edges
    FOR EACH ROW EXECUTE FUNCTION inject_dispute_edge_failure();

    BEGIN
        PERFORM record_dispute_tx(
            p_project_id => p_core,
            p_target_event_id => v_target_evt_id,
            p_dispute_reason => 'This dispute must NOT persist due to edge failure',
            p_caller_id => u_alice
        );
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM LIKE '%TEST_DISPUTE_EDGE_FAILURE%' THEN
            v_edge_failure_caught := true;
        END IF;
    END;

    DROP TRIGGER trg_test_dispute_edge_failure ON project_event_edges;

    ASSERT v_edge_failure_caught = true, 'Test 10 Failed: Injected failure did not abort';

    SELECT count(*) INTO v_dispute_count_after FROM project_events WHERE event_type = 'dispute_recorded';
    ASSERT v_dispute_count_after = v_dispute_count_before, 'Test 10 Failed: ATOMICITY VIOLATION! Dispute event persisted when edge failed!';

    RAISE NOTICE '✓ TEST 10 PASSED: Dispute recording and causal edge atomicity verified with complete failure rollback.';
END $$;

DROP FUNCTION inject_dispute_edge_failure();

\echo '============================================================================'
\echo 'ALL REAL POSTGRESQL 16 FAILURE-INJECTION AND TRANSACTION TESTS PASSED!'
\echo '============================================================================'
