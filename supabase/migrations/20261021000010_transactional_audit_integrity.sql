-- Crab Designer Platform — Transactional Audit Integrity
-- Version: 20261021000010_transactional_audit_integrity.sql
-- Description: Establishes single-transaction PostgreSQL RPC functions guaranteeing that domain mutations
--              and their corresponding immutable project events commit atomically. Prevents partial failures,
--              enforces caller-authenticated identity, and eliminates unaudited state changes.

-- ─── 0. Schema Relaxation: Allow Company-Level Events (Nullable project_id) ──
-- Submissions, initial venture concepts, and company-level decisions occur before
-- a project is provisioned. Dropping NOT NULL on project_id permits unified event recording.
ALTER TABLE public.project_events ALTER COLUMN project_id DROP NOT NULL;
ALTER TABLE public.project_event_edges ALTER COLUMN project_id DROP NOT NULL;

-- ─── 1. Helper: Resolve Caller Identity & Authorization ────────────────
-- Returns caller's user record. Rejects unauthenticated or suspended callers.
-- In client context, auth.uid() is strictly authoritative and cannot be spoofed.
-- p_override_user_id is strictly ignored unless called in a trusted service_role / superuser context.

CREATE OR REPLACE FUNCTION resolve_tx_caller(p_override_user_id UUID DEFAULT NULL)
RETURNS TABLE (
    user_id UUID,
    company_id UUID,
    role TEXT,
    name TEXT,
    email TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_target_id UUID;
    v_active_role TEXT;
    v_jwt_role TEXT;
    v_is_untrusted BOOLEAN;
BEGIN
    v_active_role := COALESCE(current_setting('role', true), '');
    v_jwt_role := COALESCE(current_setting('request.jwt.claim.role', true), '');

    -- If either session role or JWT role indicates an untrusted client (authenticated or anon)
    v_is_untrusted := (v_active_role IN ('authenticated', 'anon') OR v_jwt_role IN ('authenticated', 'anon'));

    IF v_is_untrusted THEN
        -- Untrusted client context: auth.uid() is strictly mandatory; overrides any user parameter
        v_target_id := auth.uid();
    ELSE
        -- Trusted internal context (service_role, postgres, supabase_admin):
        -- explicit override takes precedence when provided by trusted backend
        v_target_id := COALESCE(p_override_user_id, auth.uid());
    END IF;

    IF v_target_id IS NULL THEN
        RAISE EXCEPTION 'Unauthorized: Caller identity could not be verified.';
    END IF;

    RETURN QUERY
    SELECT u.id, u.company_id, u.role, u.name, u.email
    FROM public.users u
    WHERE u.id = v_target_id AND u.status = 'active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Forbidden: Active user profile not found for actor %', v_target_id;
    END IF;

    -- Establish transaction-local auth context for downstream triggers
    PERFORM set_config('request.jwt.claim.sub', v_target_id::text, true);
END;
$$;

-- ─── 2. Transactional Work Item Creation ───────────────────────────────

CREATE OR REPLACE FUNCTION create_work_item_tx(
    p_project_id UUID,
    p_title TEXT,
    p_description TEXT DEFAULT '',
    p_type TEXT DEFAULT 'task',
    p_priority TEXT DEFAULT 'medium',
    p_owner_id UUID DEFAULT NULL,
    p_due_date TIMESTAMPTZ DEFAULT NULL,
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_project RECORD;
    v_owner_id UUID;
    v_work_item RECORD;
    v_event_id UUID;
    v_is_member BOOLEAN;
    v_existing_event RECORD;
BEGIN
    -- 1. Verify caller identity
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    -- 2. Verify project existence and company boundary
    SELECT * INTO v_project FROM public.projects
    WHERE id = p_project_id AND company_id = v_caller.company_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Forbidden: Project not found or inaccessible within company.';
    END IF;

    -- 3. Verify project access authorization
    IF v_caller.role NOT IN ('founder', 'admin') THEN
        SELECT EXISTS(
            SELECT 1 FROM public.project_members
            WHERE project_id = p_project_id AND user_id = v_caller.user_id
        ) INTO v_is_member;

        IF NOT v_is_member THEN
            RAISE EXCEPTION 'Forbidden: You must be a project member to create tasks.';
        END IF;
    END IF;

    -- 4. Idempotency Check (strictly scoped to this company and operation)
    IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
        SELECT id, event_type, related_entity_type, related_entity_id, project_id INTO v_existing_event
        FROM public.project_events
        WHERE company_id = v_caller.company_id
          AND idempotency_key = p_idempotency_key;

        IF FOUND THEN
            IF v_existing_event.event_type = 'task_created' 
               AND v_existing_event.related_entity_type = 'work_item'
               AND v_existing_event.project_id = p_project_id THEN
                SELECT * INTO v_work_item FROM public.work_items WHERE id = v_existing_event.related_entity_id::UUID;
                RETURN jsonb_build_object(
                    'success', true,
                    'idempotent_replay', true,
                    'work_item', to_jsonb(v_work_item),
                    'event_id', v_existing_event.id
                );
            ELSE
                RAISE EXCEPTION 'Conflict: Idempotency key "%" has already been used for a different operation or project.', p_idempotency_key;
            END IF;
        END IF;
    END IF;

    -- 5. Owner Assignment (default to caller if not provided)
    v_owner_id := COALESCE(p_owner_id, v_caller.user_id);
    IF v_owner_id <> v_caller.user_id THEN
        -- Validate assignee belongs to the same tenant
        IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = v_owner_id AND company_id = v_caller.company_id AND status = 'active') THEN
            RAISE EXCEPTION 'Forbidden: Task assignee must be an active member of your company.';
        END IF;
    END IF;

    -- 6. Atomic Mutation: Insert Work Item
    INSERT INTO public.work_items (
        project_id,
        company_id,
        title,
        description,
        type,
        status,
        priority,
        owner_id,
        due_date
    ) VALUES (
        p_project_id,
        v_caller.company_id,
        trim(p_title),
        COALESCE(p_description, ''),
        p_type,
        'todo',
        p_priority,
        v_owner_id,
        p_due_date
    )
    RETURNING * INTO v_work_item;

    -- 7. Atomic Audit Log
    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'create',
        'work_item',
        v_work_item.id,
        to_jsonb(v_work_item)
    );

    -- 8. Atomic Project Event Insertion
    INSERT INTO public.project_events (
        company_id,
        project_id,
        event_type,
        schema_version,
        actor_type,
        actor_id,
        actor_name,
        occurred_at,
        recorded_at,
        source_system,
        related_entity_type,
        related_entity_id,
        title,
        summary,
        structured_details,
        evidence_references,
        idempotency_key
    ) VALUES (
        v_caller.company_id,
        p_project_id,
        'task_created',
        1,
        'authenticated_user',
        v_caller.user_id::text,
        COALESCE(v_caller.name, v_caller.email),
        now(),
        now(),
        'crab',
        'work_item',
        v_work_item.id::text,
        'Task created: ' || v_work_item.title,
        CASE WHEN length(trim(v_work_item.description)) > 0
             THEN substring(v_work_item.description from 1 for 150)
             ELSE 'Task registered in project workspace'
        END,
        jsonb_build_object(
            'type', v_work_item.type,
            'priority', v_work_item.priority,
            'status', v_work_item.status,
            'ownerId', v_work_item.owner_id,
            'dueDate', v_work_item.due_date
        ),
        jsonb_build_array(jsonb_build_object(
            'title', v_work_item.title,
            'type', 'crab_task',
            'id', v_work_item.id::text
        )),
        p_idempotency_key
    )
    RETURNING id INTO v_event_id;

    RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', false,
        'work_item', to_jsonb(v_work_item),
        'event_id', v_event_id
    );
END;
$$;

-- ─── 3. Transactional Work Item Update (Status & Assignment) ───────────

CREATE OR REPLACE FUNCTION update_work_item_tx(
    p_item_id UUID,
    p_title TEXT DEFAULT NULL,
    p_description TEXT DEFAULT NULL,
    p_type TEXT DEFAULT NULL,
    p_status TEXT DEFAULT NULL,
    p_priority TEXT DEFAULT NULL,
    p_owner_id UUID DEFAULT NULL,
    p_due_date TIMESTAMPTZ DEFAULT NULL,
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_old RECORD;
    v_updated RECORD;
    v_event_id UUID;
    v_has_access BOOLEAN;
    v_status_changed BOOLEAN;
    v_owner_changed BOOLEAN;
BEGIN
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    SELECT * INTO v_old FROM public.work_items
    WHERE id = p_item_id AND company_id = v_caller.company_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Forbidden: Work item not found or inaccessible.';
    END IF;

    -- Verify caller authorization
    IF v_caller.role NOT IN ('founder', 'admin') THEN
        SELECT (v_old.owner_id = v_caller.user_id) OR EXISTS(
            SELECT 1 FROM public.project_members
            WHERE project_id = v_old.project_id AND user_id = v_caller.user_id
              AND role IN ('owner', 'manager', 'contributor')
        ) INTO v_has_access;

        IF NOT v_has_access THEN
            RAISE EXCEPTION 'Forbidden: Insufficient permissions to update this work item.';
        END IF;
    END IF;

    -- If owner changed, validate tenant
    IF p_owner_id IS NOT NULL AND p_owner_id <> v_old.owner_id THEN
        IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = p_owner_id AND company_id = v_caller.company_id AND status = 'active') THEN
            RAISE EXCEPTION 'Forbidden: New assignee must belong to the same company.';
        END IF;
    END IF;

    v_status_changed := (p_status IS NOT NULL AND p_status <> v_old.status);
    v_owner_changed := (p_owner_id IS NOT NULL AND p_owner_id <> v_old.owner_id);

    -- Atomic Update
    UPDATE public.work_items
    SET title = COALESCE(trim(p_title), title),
        description = COALESCE(p_description, description),
        type = COALESCE(p_type, type),
        status = COALESCE(p_status, status),
        priority = COALESCE(p_priority, priority),
        owner_id = COALESCE(p_owner_id, owner_id),
        due_date = COALESCE(p_due_date, due_date),
        updated_at = now()
    WHERE id = p_item_id
    RETURNING * INTO v_updated;

    -- Audit Log
    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        before_state,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'update',
        'work_item',
        p_item_id,
        to_jsonb(v_old),
        to_jsonb(v_updated)
    );

    -- Project Event: Status Change
    IF v_status_changed THEN
        INSERT INTO public.project_events (
            company_id,
            project_id,
            event_type,
            schema_version,
            actor_type,
            actor_id,
            actor_name,
            occurred_at,
            recorded_at,
            source_system,
            related_entity_type,
            related_entity_id,
            title,
            summary,
            structured_details,
            evidence_references,
            idempotency_key
        ) VALUES (
            v_caller.company_id,
            v_updated.project_id,
            'task_status_changed',
            1,
            'authenticated_user',
            v_caller.user_id::text,
            COALESCE(v_caller.name, v_caller.email),
            now(),
            now(),
            'crab',
            'work_item',
            v_updated.id::text,
            'Task status changed: ' || v_updated.title || ' -> ' || v_updated.status,
            'Status updated from ' || v_old.status || ' to ' || v_updated.status,
            jsonb_build_object(
                'previousStatus', v_old.status,
                'newStatus', v_updated.status
            ),
            jsonb_build_array(jsonb_build_object(
                'title', v_updated.title,
                'type', 'crab_task',
                'id', v_updated.id::text
            )),
            p_idempotency_key
        ) RETURNING id INTO v_event_id;
    END IF;

    -- Project Event: Reassignment
    IF v_owner_changed THEN
        INSERT INTO public.project_events (
            company_id,
            project_id,
            event_type,
            schema_version,
            actor_type,
            actor_id,
            actor_name,
            occurred_at,
            recorded_at,
            source_system,
            related_entity_type,
            related_entity_id,
            title,
            summary,
            structured_details,
            evidence_references
        ) VALUES (
            v_caller.company_id,
            v_updated.project_id,
            'task_assigned',
            1,
            'authenticated_user',
            v_caller.user_id::text,
            COALESCE(v_caller.name, v_caller.email),
            now(),
            now(),
            'crab',
            'work_item',
            v_updated.id::text,
            'Task reassigned: ' || v_updated.title,
            'Assignee updated',
            jsonb_build_object(
                'previousOwnerId', v_old.owner_id,
                'newOwnerId', v_updated.owner_id
            ),
            jsonb_build_array(jsonb_build_object(
                'title', v_updated.title,
                'type', 'crab_task',
                'id', v_updated.id::text
            ))
        ) RETURNING id INTO v_event_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'work_item', to_jsonb(v_updated),
        'event_id', v_event_id
    );
END;
$$;

-- ─── 4. Transactional Project Creation ─────────────────────────────────

CREATE OR REPLACE FUNCTION create_project_tx(
    p_name TEXT,
    p_purpose TEXT DEFAULT '',
    p_division_id UUID DEFAULT NULL,
    p_venture_id UUID DEFAULT NULL,
    p_status TEXT DEFAULT 'planning',
    p_visibility TEXT DEFAULT 'company',
    p_color TEXT DEFAULT 'slate',
    p_icon TEXT DEFAULT 'Folder',
    p_enabled_sections TEXT[] DEFAULT ARRAY['overview', 'work', 'updates', 'notes', 'research', 'decisions', 'metrics', 'history'],
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_project RECORD;
    v_existing_event RECORD;
    v_event_id UUID;
    v_target_venture_id UUID;
BEGIN
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    IF v_caller.role NOT IN ('founder', 'admin', 'manager') THEN
        RAISE EXCEPTION 'Forbidden: Insufficient permissions to create a project.';
    END IF;

    -- Validate venture if provided
    v_target_venture_id := COALESCE(p_venture_id, p_division_id);
    IF v_target_venture_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM public.ventures WHERE id = v_target_venture_id AND company_id = v_caller.company_id) THEN
            RAISE EXCEPTION 'Forbidden: Venture not found or inaccessible.';
        END IF;
    END IF;

    -- Idempotency check (scoped to project_created event)
    IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
        SELECT id, event_type, related_entity_type, related_entity_id INTO v_existing_event
        FROM public.project_events
        WHERE company_id = v_caller.company_id
          AND idempotency_key = p_idempotency_key;

        IF FOUND THEN
            IF v_existing_event.event_type = 'project_created' AND v_existing_event.related_entity_type = 'project' THEN
                SELECT * INTO v_project FROM public.projects WHERE id = v_existing_event.related_entity_id::UUID;
                RETURN jsonb_build_object(
                    'success', true,
                    'idempotent_replay', true,
                    'project', to_jsonb(v_project),
                    'event_id', v_existing_event.id
                );
            ELSE
                RAISE EXCEPTION 'Conflict: Idempotency key "%" has already been used for a different operation.', p_idempotency_key;
            END IF;
        END IF;
    END IF;

    -- Atomic Insert Project
    INSERT INTO public.projects (
        company_id,
        owner_id,
        name,
        purpose,
        division_id,
        venture_id,
        status,
        visibility,
        color,
        icon,
        enabled_sections
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        trim(p_name),
        COALESCE(p_purpose, ''),
        v_target_venture_id,
        v_target_venture_id,
        p_status,
        p_visibility,
        p_color,
        p_icon,
        p_enabled_sections
    )
    RETURNING * INTO v_project;

    -- Atomic Insert Project Membership for creator as Owner
    INSERT INTO public.project_members (project_id, user_id, role)
    VALUES (v_project.id, v_caller.user_id, 'owner')
    ON CONFLICT (project_id, user_id) DO NOTHING;

    -- Audit Log
    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'create',
        'project',
        v_project.id,
        to_jsonb(v_project)
    );

    -- Unified Immutable Project Event
    INSERT INTO public.project_events (
        company_id,
        project_id,
        event_type,
        schema_version,
        actor_type,
        actor_id,
        actor_name,
        occurred_at,
        recorded_at,
        source_system,
        related_entity_type,
        related_entity_id,
        title,
        summary,
        structured_details,
        evidence_references,
        idempotency_key
    ) VALUES (
        v_caller.company_id,
        v_project.id,
        'project_created',
        1,
        'authenticated_user',
        v_caller.user_id::text,
        COALESCE(v_caller.name, v_caller.email),
        now(),
        now(),
        'crab',
        'project',
        v_project.id::text,
        'Project created: ' || v_project.name,
        COALESCE(NULLIF(v_project.purpose, ''), 'New project initiated'),
        jsonb_build_object(
            'status', v_project.status,
            'visibility', v_project.visibility,
            'ventureId', v_project.venture_id
        ),
        '[]'::jsonb,
        p_idempotency_key
    )
    RETURNING id INTO v_event_id;

    RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', false,
        'project', to_jsonb(v_project),
        'event_id', v_event_id
    );
END;
$$;

-- ─── 5. Transactional Project Update ───────────────────────────────────

CREATE OR REPLACE FUNCTION update_project_tx(
    p_project_id UUID,
    p_name TEXT DEFAULT NULL,
    p_purpose TEXT DEFAULT NULL,
    p_status TEXT DEFAULT NULL,
    p_visibility TEXT DEFAULT NULL,
    p_color TEXT DEFAULT NULL,
    p_icon TEXT DEFAULT NULL,
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_old RECORD;
    v_updated RECORD;
    v_is_authorized BOOLEAN;
    v_event_id UUID;
BEGIN
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    SELECT * INTO v_old FROM public.projects
    WHERE id = p_project_id AND company_id = v_caller.company_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Forbidden: Project not found or inaccessible.';
    END IF;

    IF v_caller.role NOT IN ('founder', 'admin') THEN
        SELECT EXISTS (
            SELECT 1 FROM public.project_members
            WHERE project_id = p_project_id AND user_id = v_caller.user_id AND role IN ('owner', 'manager')
        ) INTO v_is_authorized;

        IF NOT v_is_authorized THEN
            RAISE EXCEPTION 'Forbidden: Only project leads or workspace admins can update project settings.';
        END IF;
    END IF;

    UPDATE public.projects
    SET name = COALESCE(trim(p_name), name),
        purpose = COALESCE(p_purpose, purpose),
        status = COALESCE(p_status, status),
        visibility = COALESCE(p_visibility, visibility),
        color = COALESCE(p_color, color),
        icon = COALESCE(p_icon, icon),
        updated_at = now()
    WHERE id = p_project_id
    RETURNING * INTO v_updated;

    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        before_state,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'update',
        'project',
        p_project_id,
        to_jsonb(v_old),
        to_jsonb(v_updated)
    );

    INSERT INTO public.project_events (
        company_id,
        project_id,
        event_type,
        schema_version,
        actor_type,
        actor_id,
        actor_name,
        occurred_at,
        recorded_at,
        source_system,
        related_entity_type,
        related_entity_id,
        title,
        summary,
        structured_details,
        evidence_references,
        idempotency_key
    ) VALUES (
        v_caller.company_id,
        p_project_id,
        'project_updated',
        1,
        'authenticated_user',
        v_caller.user_id::text,
        COALESCE(v_caller.name, v_caller.email),
        now(),
        now(),
        'crab',
        'project',
        p_project_id::text,
        'Project updated: ' || v_updated.name,
        'Project configuration updated',
        jsonb_build_object('status', v_updated.status, 'visibility', v_updated.visibility),
        '[]'::jsonb,
        p_idempotency_key
    ) RETURNING id INTO v_event_id;

    RETURN jsonb_build_object(
        'success', true,
        'project', to_jsonb(v_updated),
        'event_id', v_event_id
    );
END;
$$;

-- ─── 6. Transactional Project Membership Changes ───────────────────────

CREATE OR REPLACE FUNCTION add_project_member_tx(
    p_project_id UUID,
    p_user_id UUID,
    p_role TEXT DEFAULT 'contributor',
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_project RECORD;
    v_target_user RECORD;
    v_is_authorized BOOLEAN;
    v_existing_event RECORD;
    v_event_id UUID;
BEGIN
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    SELECT * INTO v_project FROM public.projects
    WHERE id = p_project_id AND company_id = v_caller.company_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Forbidden: Project not found or inaccessible.';
    END IF;

    -- Caller must be project owner or workspace admin
    IF v_caller.role NOT IN ('founder', 'admin') THEN
        SELECT EXISTS (
            SELECT 1 FROM public.project_members
            WHERE project_id = p_project_id AND user_id = v_caller.user_id AND role = 'owner'
        ) INTO v_is_authorized;

        IF NOT v_is_authorized THEN
            RAISE EXCEPTION 'Forbidden: Only project leads or admins can manage project membership.';
        END IF;
    END IF;

    -- Validate target user belongs to same company
    SELECT * INTO v_target_user FROM public.users
    WHERE id = p_user_id AND company_id = v_caller.company_id AND status = 'active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Forbidden: Target member does not belong to your organization.';
    END IF;

    -- Idempotency check
    IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
        SELECT id, event_type, related_entity_type, related_entity_id, project_id INTO v_existing_event
        FROM public.project_events
        WHERE company_id = v_caller.company_id
          AND idempotency_key = p_idempotency_key;

        IF FOUND THEN
            IF v_existing_event.event_type = 'member_added' 
               AND v_existing_event.related_entity_type = 'project_member'
               AND v_existing_event.project_id = p_project_id
               AND v_existing_event.related_entity_id = p_user_id::text THEN
                RETURN jsonb_build_object(
                    'success', true,
                    'idempotent_replay', true,
                    'project_id', p_project_id,
                    'user_id', p_user_id,
                    'role', p_role,
                    'event_id', v_existing_event.id
                );
            ELSE
                RAISE EXCEPTION 'Conflict: Idempotency key "%" has already been used for a different operation or membership.', p_idempotency_key;
            END IF;
        END IF;
    END IF;

    -- Insert or update membership
    INSERT INTO public.project_members (project_id, user_id, role, joined_at)
    VALUES (p_project_id, p_user_id, p_role, now())
    ON CONFLICT (project_id, user_id)
    DO UPDATE SET role = EXCLUDED.role;

    -- Audit Log
    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'create',
        'project_member',
        p_project_id,
        jsonb_build_object('project_id', p_project_id, 'user_id', p_user_id, 'role', p_role)
    );

    -- Unified Immutable Project Event
    INSERT INTO public.project_events (
        company_id,
        project_id,
        event_type,
        schema_version,
        actor_type,
        actor_id,
        actor_name,
        occurred_at,
        recorded_at,
        source_system,
        related_entity_type,
        related_entity_id,
        title,
        summary,
        structured_details,
        evidence_references,
        idempotency_key
    ) VALUES (
        v_caller.company_id,
        p_project_id,
        'member_added',
        1,
        'authenticated_user',
        v_caller.user_id::text,
        COALESCE(v_caller.name, v_caller.email),
        now(),
        now(),
        'crab',
        'project_member',
        p_user_id::text,
        'Team member added: role ' || p_role,
        'Assigned user ' || v_target_user.name || ' to project',
        jsonb_build_object('targetUserId', p_user_id, 'role', p_role),
        '[]'::jsonb,
        p_idempotency_key
    )
    RETURNING id INTO v_event_id;

    RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', false,
        'project_id', p_project_id,
        'user_id', p_user_id,
        'role', p_role,
        'event_id', v_event_id
    );
END;
$$;

CREATE OR REPLACE FUNCTION remove_project_member_tx(
    p_project_id UUID,
    p_user_id UUID,
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_project RECORD;
    v_old_membership RECORD;
    v_is_authorized BOOLEAN;
    v_existing_event RECORD;
    v_event_id UUID;
BEGIN
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    SELECT * INTO v_project FROM public.projects
    WHERE id = p_project_id AND company_id = v_caller.company_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Forbidden: Project not found or inaccessible.';
    END IF;

    IF v_caller.role NOT IN ('founder', 'admin') THEN
        SELECT EXISTS (
            SELECT 1 FROM public.project_members
            WHERE project_id = p_project_id AND user_id = v_caller.user_id AND role = 'owner'
        ) INTO v_is_authorized;

        IF NOT v_is_authorized THEN
            RAISE EXCEPTION 'Forbidden: Only project leads or admins can remove members.';
        END IF;
    END IF;

    -- Idempotency check
    IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
        SELECT id, event_type, related_entity_type, related_entity_id, project_id INTO v_existing_event
        FROM public.project_events
        WHERE company_id = v_caller.company_id
          AND idempotency_key = p_idempotency_key;

        IF FOUND THEN
            IF v_existing_event.event_type = 'member_removed' 
               AND v_existing_event.related_entity_type = 'project_member'
               AND v_existing_event.project_id = p_project_id
               AND v_existing_event.related_entity_id = p_user_id::text THEN
                RETURN jsonb_build_object(
                    'success', true,
                    'idempotent_replay', true,
                    'event_id', v_existing_event.id
                );
            ELSE
                RAISE EXCEPTION 'Conflict: Idempotency key "%" has already been used for a different operation or membership.', p_idempotency_key;
            END IF;
        END IF;
    END IF;

    SELECT * INTO v_old_membership FROM public.project_members
    WHERE project_id = p_project_id AND user_id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Not Found: Project member does not exist.';
    END IF;

    DELETE FROM public.project_members
    WHERE project_id = p_project_id AND user_id = p_user_id;

    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        before_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'delete',
        'project_member',
        p_project_id,
        to_jsonb(v_old_membership)
    );

    INSERT INTO public.project_events (
        company_id,
        project_id,
        event_type,
        schema_version,
        actor_type,
        actor_id,
        actor_name,
        occurred_at,
        recorded_at,
        source_system,
        related_entity_type,
        related_entity_id,
        title,
        summary,
        structured_details,
        evidence_references,
        idempotency_key
    ) VALUES (
        v_caller.company_id,
        p_project_id,
        'member_removed',
        1,
        'authenticated_user',
        v_caller.user_id::text,
        COALESCE(v_caller.name, v_caller.email),
        now(),
        now(),
        'crab',
        'project_member',
        p_user_id::text,
        'Team member removed from project',
        'Removed member ' || p_user_id::text,
        jsonb_build_object('targetUserId', p_user_id, 'previousRole', v_old_membership.role),
        '[]'::jsonb,
        p_idempotency_key
    )
    RETURNING id INTO v_event_id;

    RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', false,
        'event_id', v_event_id
    );
END;
$$;

-- ─── 7. Transactional Entry / Requirement Update ───────────────────────

CREATE OR REPLACE FUNCTION update_entry_tx(
    p_entry_id UUID,
    p_title TEXT DEFAULT NULL,
    p_content TEXT DEFAULT NULL,
    p_visibility TEXT DEFAULT NULL,
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_old RECORD;
    v_updated RECORD;
    v_event_id UUID;
    v_event_type TEXT;
BEGIN
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    SELECT * INTO v_old FROM public.entries
    WHERE id = p_entry_id AND company_id = v_caller.company_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Not Found: Entry not found or inaccessible.';
    END IF;

    -- Strict authorization: author only
    IF v_old.author_id <> v_caller.user_id THEN
        RAISE EXCEPTION 'Forbidden: Only the original author can edit this entry.';
    END IF;

    UPDATE public.entries
    SET title = COALESCE(trim(p_title), title),
        content = COALESCE(p_content, content),
        visibility = COALESCE(p_visibility, visibility),
        version_count = version_count + 1,
        updated_at = now()
    WHERE id = p_entry_id
    RETURNING * INTO v_updated;

    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        before_state,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'update',
        'entry',
        p_entry_id,
        to_jsonb(v_old),
        to_jsonb(v_updated)
    );

    IF v_updated.project_id IS NOT NULL THEN
        v_event_type := CASE WHEN v_updated.type = 'decision' THEN 'decision_revised' ELSE 'requirement_changed' END;

        INSERT INTO public.project_events (
            company_id,
            project_id,
            event_type,
            schema_version,
            actor_type,
            actor_id,
            actor_name,
            occurred_at,
            recorded_at,
            source_system,
            related_entity_type,
            related_entity_id,
            title,
            summary,
            structured_details,
            evidence_references,
            idempotency_key
        ) VALUES (
            v_caller.company_id,
            v_updated.project_id,
            v_event_type,
            1,
            'authenticated_user',
            v_caller.user_id::text,
            COALESCE(v_caller.name, v_caller.email),
            now(),
            now(),
            'crab',
            'entry',
            p_entry_id::text,
            CASE WHEN v_updated.type = 'decision' THEN 'Decision revised: ' || v_updated.title ELSE 'Requirement updated: ' || v_updated.title END,
            substring(COALESCE(v_updated.content, '') from 1 for 150),
            jsonb_build_object('entryType', v_updated.type, 'versionCount', v_updated.version_count),
            jsonb_build_array(jsonb_build_object('title', v_updated.title, 'type', CASE WHEN v_updated.type = 'decision' THEN 'crab_decision' ELSE 'crab_task' END, 'id', p_entry_id::text)),
            p_idempotency_key
        ) RETURNING id INTO v_event_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'entry', to_jsonb(v_updated),
        'event_id', v_event_id
    );
END;
$$;

-- ─── 8. Transactional Decision Approval & Rejection ────────────────────

CREATE OR REPLACE FUNCTION approve_decision_tx(
    p_entry_id UUID,
    p_status TEXT, -- 'approved' or 'rejected'
    p_rationale TEXT DEFAULT NULL,
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_entry RECORD;
    v_decision RECORD;
    v_is_authorized BOOLEAN;
    v_event_type TEXT;
    v_event_id UUID;
    v_proposal_event_id UUID;
    v_existing_event RECORD;
BEGIN
    IF p_status NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION 'Invalid decision status: must be approved or rejected.';
    END IF;

    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    SELECT * INTO v_entry FROM public.entries
    WHERE id = p_entry_id AND company_id = v_caller.company_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Not Found: Decision entry not found.';
    END IF;

    SELECT * INTO v_decision FROM public.decisions WHERE entry_id = p_entry_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Not Found: Decision record missing.';
    END IF;

    -- Authorization: Founder, admin, or project lead
    IF v_caller.role NOT IN ('founder', 'admin') THEN
        IF v_entry.project_id IS NOT NULL THEN
            SELECT EXISTS (
                SELECT 1 FROM public.project_members
                WHERE project_id = v_entry.project_id AND user_id = v_caller.user_id AND role = 'owner'
            ) INTO v_is_authorized;
            IF NOT v_is_authorized THEN
                RAISE EXCEPTION 'Forbidden: Only project owners or workspace admins can approve decisions.';
            END IF;
        ELSE
            RAISE EXCEPTION 'Forbidden: Only founders or admins can approve company-wide decisions.';
        END IF;
    END IF;

    -- Idempotency Check
    IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
        SELECT id, event_type, related_entity_type, related_entity_id INTO v_existing_event
        FROM public.project_events
        WHERE company_id = v_caller.company_id
          AND idempotency_key = p_idempotency_key;

        IF FOUND THEN
            IF v_existing_event.related_entity_type = 'decision' 
               AND v_existing_event.related_entity_id = p_entry_id::text THEN
                RETURN jsonb_build_object(
                    'success', true,
                    'idempotent_replay', true,
                    'entry_id', p_entry_id,
                    'status', p_status,
                    'event_id', v_existing_event.id
                );
            ELSE
                RAISE EXCEPTION 'Conflict: Idempotency key "%" has already been used for a different operation or decision.', p_idempotency_key;
            END IF;
        END IF;
    END IF;

    -- Update decision state
    UPDATE public.decisions
    SET status = p_status,
        approver_id = v_caller.user_id,
        decided_at = now(),
        rationale = p_rationale
    WHERE entry_id = p_entry_id;

    -- Audit Log
    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        before_state,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'status_change',
        'decision',
        p_entry_id,
        to_jsonb(v_decision),
        jsonb_build_object('status', p_status, 'approver_id', v_caller.user_id, 'rationale', p_rationale)
    );

    -- Append Immutable Decision Event
    IF v_entry.project_id IS NOT NULL THEN
        v_event_type := CASE WHEN p_status = 'approved' THEN 'decision_approved' ELSE 'decision_reversed' END;

        INSERT INTO public.project_events (
            company_id,
            project_id,
            event_type,
            schema_version,
            actor_type,
            actor_id,
            actor_name,
            occurred_at,
            recorded_at,
            source_system,
            related_entity_type,
            related_entity_id,
            title,
            summary,
            structured_details,
            evidence_references,
            idempotency_key
        ) VALUES (
            v_caller.company_id,
            v_entry.project_id,
            v_event_type,
            1,
            'authenticated_user',
            v_caller.user_id::text,
            COALESCE(v_caller.name, v_caller.email),
            now(),
            now(),
            'crab',
            'decision',
            p_entry_id::text,
            'Decision ' || p_status || ': ' || v_entry.title,
            COALESCE(p_rationale, 'Decision status changed to ' || p_status),
            jsonb_build_object('status', p_status, 'rationale', p_rationale, 'decidedAt', now()),
            jsonb_build_array(jsonb_build_object(
                'title', v_entry.title,
                'type', 'crab_decision',
                'id', p_entry_id::text
            )),
            p_idempotency_key
        )
        RETURNING id INTO v_event_id;

        -- Connect Causal Edge to the original proposal event if it exists
        SELECT id INTO v_proposal_event_id FROM public.project_events
        WHERE project_id = v_entry.project_id
          AND related_entity_id = p_entry_id::text
          AND event_type = 'decision_proposed'
        ORDER BY occurred_at DESC
        LIMIT 1;

        IF v_proposal_event_id IS NOT NULL THEN
            INSERT INTO public.project_event_edges (
                company_id,
                project_id,
                source_event_id,
                target_event_id,
                relationship_type,
                confidence,
                rationale
            ) VALUES (
                v_caller.company_id,
                v_entry.project_id,
                v_event_id,
                v_proposal_event_id,
                CASE WHEN p_status = 'approved' THEN 'approves' ELSE 'rejects' END,
                'confirmed_native',
                'Formal review decided by ' || COALESCE(v_caller.name, v_caller.email)
            )
            ON CONFLICT DO NOTHING;
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', false,
        'entry_id', p_entry_id,
        'status', p_status,
        'event_id', v_event_id
    );
END;
$$;

-- ─── 9. Function Grants & Permissions Hardening ────────────────────────
-- Revoke ALL execution from PUBLIC and anon.
-- resolve_tx_caller is strictly internal / service_role.

REVOKE ALL ON FUNCTION resolve_tx_caller(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION create_work_item_tx(UUID, TEXT, TEXT, TEXT, TEXT, UUID, TIMESTAMPTZ, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION update_work_item_tx(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, UUID, TIMESTAMPTZ, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION create_project_tx(TEXT, TEXT, UUID, UUID, TEXT, TEXT, TEXT, TEXT, TEXT[], TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION update_project_tx(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION add_project_member_tx(UUID, UUID, TEXT, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION remove_project_member_tx(UUID, UUID, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION update_entry_tx(UUID, TEXT, TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION approve_decision_tx(UUID, TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION resolve_tx_caller(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION create_work_item_tx(UUID, TEXT, TEXT, TEXT, TEXT, UUID, TIMESTAMPTZ, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION update_work_item_tx(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, UUID, TIMESTAMPTZ, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION create_project_tx(TEXT, TEXT, UUID, UUID, TEXT, TEXT, TEXT, TEXT, TEXT[], TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION update_project_tx(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION add_project_member_tx(UUID, UUID, TEXT, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION remove_project_member_tx(UUID, UUID, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION update_entry_tx(UUID, TEXT, TEXT, TEXT, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION approve_decision_tx(UUID, TEXT, TEXT, TEXT, UUID) TO authenticated, service_role;

-- ─── 10. Transactional Submission Creation ─────────────────────────────

CREATE OR REPLACE FUNCTION create_submission_tx(
    p_title TEXT,
    p_description TEXT DEFAULT '',
    p_problem TEXT DEFAULT '',
    p_solution TEXT DEFAULT '',
    p_requested_support JSONB DEFAULT '[]'::jsonb,
    p_origin TEXT DEFAULT NULL,
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_origin TEXT;
    v_submission RECORD;
    v_existing_event RECORD;
    v_event_id UUID;
BEGIN
    -- 1. Caller identity
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    -- 2. Validate origin: creator role is strictly forced to external
    IF v_caller.role = 'creator' THEN
        v_origin := 'external';
    ELSE
        v_origin := COALESCE(p_origin, 'internal');
    END IF;

    -- Validate title
    IF length(trim(COALESCE(p_title, ''))) = 0 THEN
        RAISE EXCEPTION 'Validation error: Title cannot be empty.';
    END IF;

    -- 3. Idempotency Check
    IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
        SELECT id, event_type, related_entity_type, related_entity_id INTO v_existing_event
        FROM public.project_events
        WHERE company_id = v_caller.company_id
          AND idempotency_key = p_idempotency_key;

        IF FOUND THEN
            IF v_existing_event.event_type = 'concept_proposed' 
               AND v_existing_event.related_entity_type = 'submission' THEN
                SELECT * INTO v_submission FROM public.submissions WHERE id = v_existing_event.related_entity_id::UUID;
                RETURN jsonb_build_object(
                    'success', true,
                    'idempotent_replay', true,
                    'submission', to_jsonb(v_submission),
                    'event_id', v_existing_event.id
                );
            ELSE
                RAISE EXCEPTION 'Conflict: Idempotency key "%" has already been used for a different operation.', p_idempotency_key;
            END IF;
        END IF;
    END IF;

    -- 4. Atomic Insert Submission
    INSERT INTO public.submissions (
        company_id,
        submitter_id,
        origin,
        title,
        description,
        problem,
        solution,
        requested_support,
        status
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        v_origin,
        trim(p_title),
        COALESCE(p_description, ''),
        COALESCE(p_problem, ''),
        COALESCE(p_solution, ''),
        COALESCE(p_requested_support, '[]'::jsonb),
        'submitted'
    )
    RETURNING * INTO v_submission;

    -- 5. Insert initial submission_reviews row
    INSERT INTO public.submission_reviews (
        submission_id,
        company_id,
        actor_id,
        action,
        from_status,
        to_status,
        rationale,
        is_internal
    ) VALUES (
        v_submission.id,
        v_caller.company_id,
        v_caller.user_id,
        'submit',
        'none',
        'submitted',
        'Initial opportunity submission.',
        false
    );

    -- 6. Insert audit log
    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'create',
        'submission',
        v_submission.id,
        to_jsonb(v_submission)
    );

    -- 7. Insert into project_events (concept_proposed)
    INSERT INTO public.project_events (
        company_id,
        project_id,
        event_type,
        schema_version,
        actor_type,
        actor_id,
        actor_name,
        occurred_at,
        recorded_at,
        source_system,
        related_entity_type,
        related_entity_id,
        title,
        summary,
        structured_details,
        evidence_references,
        idempotency_key
    ) VALUES (
        v_caller.company_id,
        NULL,
        'concept_proposed',
        1,
        'authenticated_user',
        v_caller.user_id::text,
        COALESCE(v_caller.name, v_caller.email),
        now(),
        now(),
        'crab',
        'submission',
        v_submission.id::text,
        'Submission created: ' || v_submission.title,
        CASE WHEN length(trim(v_submission.description)) > 0
             THEN substring(v_submission.description from 1 for 150)
             ELSE 'Opportunity submitted for review'
        END,
        jsonb_build_object(
            'origin', v_submission.origin,
            'status', v_submission.status
        ),
        jsonb_build_array(jsonb_build_object(
            'title', v_submission.title,
            'type', 'crab_submission',
            'id', v_submission.id::text
        )),
        p_idempotency_key
    )
    RETURNING id INTO v_event_id;

    RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', false,
        'submission', to_jsonb(v_submission),
        'event_id', v_event_id
    );
END;
$$;

-- ─── 11. Transactional Submission Status / Review Outcome ──────────────

CREATE OR REPLACE FUNCTION update_submission_status_tx(
    p_submission_id UUID,
    p_target_status TEXT,
    p_rationale TEXT DEFAULT NULL,
    p_reviewer_id UUID DEFAULT NULL,
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_submission RECORD;
    v_existing_event RECORD;
    v_reviewer_id UUID;
    v_review_action TEXT;
    v_event_type TEXT;
    v_event_title TEXT;
    v_event_id UUID;
    v_is_terminal BOOLEAN;
BEGIN
    -- 1. Caller identity
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    -- 2. Verify submission exists in caller's company
    SELECT * INTO v_submission FROM public.submissions
    WHERE id = p_submission_id AND company_id = v_caller.company_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Forbidden: Submission not found or inaccessible.';
    END IF;

    -- 3. Reviewer authorization check
    IF v_caller.role = 'creator' THEN
        RAISE EXCEPTION 'Forbidden: Creators cannot record review decisions.';
    END IF;

    -- 4. State machine validation
    IF v_submission.status = 'submitted' AND p_target_status NOT IN ('under_review', 'rejected', 'deferred') THEN
        RAISE EXCEPTION 'Invalid lifecycle transition: cannot move from submitted to %', p_target_status;
    ELSIF v_submission.status = 'under_review' AND p_target_status NOT IN ('needs_information', 'accepted', 'rejected', 'deferred') THEN
        RAISE EXCEPTION 'Invalid lifecycle transition: cannot move from under_review to %', p_target_status;
    ELSIF v_submission.status = 'needs_information' AND p_target_status NOT IN ('under_review') THEN
        RAISE EXCEPTION 'Invalid lifecycle transition: cannot move from needs_information to %', p_target_status;
    ELSIF v_submission.status = 'deferred' AND p_target_status NOT IN ('under_review') THEN
        RAISE EXCEPTION 'Invalid lifecycle transition: cannot move from deferred to %', p_target_status;
    ELSIF v_submission.status IN ('accepted', 'rejected', 'withdrawn') THEN
        RAISE EXCEPTION 'Cannot alter terminal submission status "%"', v_submission.status;
    END IF;

    -- Decisions require rationale
    IF p_target_status IN ('rejected', 'deferred', 'needs_information') AND length(trim(COALESCE(p_rationale, ''))) = 0 THEN
        RAISE EXCEPTION 'Validation error: A rationale is required when transitioning to %', p_target_status;
    END IF;

    -- Determine review action and project event type
    IF p_target_status = 'needs_information' THEN
        v_review_action := 'request_information';
        v_event_type := 'review_requested';
        v_event_title := 'Review: Information requested on ' || v_submission.title;
    ELSIF p_target_status = 'accepted' THEN
        v_review_action := 'accept';
        v_event_type := 'work_accepted';
        v_event_title := 'Submission accepted: ' || v_submission.title;
    ELSIF p_target_status = 'rejected' THEN
        v_review_action := 'reject';
        v_event_type := 'work_rejected';
        v_event_title := 'Submission rejected: ' || v_submission.title;
    ELSIF p_target_status = 'deferred' THEN
        v_review_action := 'defer';
        v_event_type := 'review_requested';
        v_event_title := 'Submission deferred: ' || v_submission.title;
    ELSE
        v_review_action := 'start_review';
        v_event_type := 'review_requested';
        v_event_title := 'Review started: ' || v_submission.title;
    END IF;

    -- Idempotency check
    IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
        SELECT id, event_type, related_entity_type, related_entity_id INTO v_existing_event
        FROM public.project_events
        WHERE company_id = v_caller.company_id
          AND idempotency_key = p_idempotency_key;

        IF FOUND THEN
            IF v_existing_event.event_type = v_event_type 
               AND v_existing_event.related_entity_type = 'submission'
               AND v_existing_event.related_entity_id = p_submission_id::text THEN
                SELECT * INTO v_submission FROM public.submissions WHERE id = p_submission_id;
                RETURN jsonb_build_object(
                    'success', true,
                    'idempotent_replay', true,
                    'submission', to_jsonb(v_submission),
                    'event_id', v_existing_event.id
                );
            ELSE
                RAISE EXCEPTION 'Conflict: Idempotency key "%" has already been used for a different operation.', p_idempotency_key;
            END IF;
        END IF;
    END IF;

    v_reviewer_id := COALESCE(p_reviewer_id, v_submission.reviewer_id, v_caller.user_id);
    v_is_terminal := p_target_status IN ('accepted', 'rejected', 'deferred');

    -- Atomic Update Submission
    UPDATE public.submissions
    SET status = p_target_status,
        reviewer_id = v_reviewer_id,
        decision_rationale = COALESCE(p_rationale, decision_rationale),
        decision_date = CASE WHEN v_is_terminal THEN now() ELSE decision_date END,
        updated_at = now()
    WHERE id = p_submission_id
    RETURNING * INTO v_submission;

    -- Atomic Insert Review History
    INSERT INTO public.submission_reviews (
        submission_id,
        company_id,
        actor_id,
        action,
        from_status,
        to_status,
        rationale,
        is_internal
    ) VALUES (
        p_submission_id,
        v_caller.company_id,
        v_caller.user_id,
        v_review_action,
        v_submission.status,
        p_target_status,
        p_rationale,
        false
    );

    -- Atomic Audit Log
    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'update',
        'submission',
        p_submission_id,
        jsonb_build_object(
            'status', p_target_status,
            'rationale', p_rationale,
            'reviewerId', v_reviewer_id
        )
    );

    -- Atomic Project Event
    INSERT INTO public.project_events (
        company_id,
        project_id,
        event_type,
        schema_version,
        actor_type,
        actor_id,
        actor_name,
        occurred_at,
        recorded_at,
        source_system,
        related_entity_type,
        related_entity_id,
        title,
        summary,
        structured_details,
        evidence_references,
        idempotency_key
    ) VALUES (
        v_caller.company_id,
        NULL,
        v_event_type,
        1,
        'authenticated_user',
        v_caller.user_id::text,
        COALESCE(v_caller.name, v_caller.email),
        now(),
        now(),
        'crab',
        'submission',
        p_submission_id::text,
        v_event_title,
        COALESCE(p_rationale, 'Submission transitioned to ' || p_target_status),
        jsonb_build_object(
            'fromStatus', v_submission.status,
            'toStatus', p_target_status,
            'reviewerId', v_reviewer_id
        ),
        jsonb_build_array(jsonb_build_object(
            'title', v_submission.title,
            'type', 'crab_submission',
            'id', p_submission_id::text
        )),
        p_idempotency_key
    )
    RETURNING id INTO v_event_id;

    RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', false,
        'submission', to_jsonb(v_submission),
        'event_id', v_event_id
    );
END;
$$;

-- ─── 12. Transactional Submission Conversion ───────────────────────────

CREATE OR REPLACE FUNCTION convert_submission_tx(
    p_submission_id UUID,
    p_target_type TEXT,
    p_name TEXT DEFAULT NULL,
    p_purpose TEXT DEFAULT NULL,
    p_venture_id UUID DEFAULT NULL,
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_submission RECORD;
    v_existing_event RECORD;
    v_created_entity_id UUID;
    v_project RECORD;
    v_venture RECORD;
    v_name TEXT;
    v_purpose TEXT;
    v_slug TEXT;
    v_concept_event_id UUID;
    v_project_event_id UUID;
    v_edge_id UUID;
BEGIN
    -- 1. Caller identity
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    -- 2. Validate permission: only founders, admins, or managers can convert submissions
    IF v_caller.role NOT IN ('founder', 'admin', 'manager') THEN
        RAISE EXCEPTION 'Forbidden: Only administrators or managers can convert submissions.';
    END IF;

    -- Converting to a Venture requires Founder or Admin role
    IF p_target_type = 'venture' AND v_caller.role NOT IN ('founder', 'admin') THEN
        RAISE EXCEPTION 'Forbidden: Converting an opportunity into a new Venture requires Founder or Admin authorization.';
    END IF;

    -- 3. Concurrency Lock: SELECT FOR UPDATE on submission prevents concurrent duplicate conversion
    SELECT * INTO v_submission
    FROM public.submissions
    WHERE id = p_submission_id AND company_id = v_caller.company_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Forbidden: Submission not found or inaccessible.';
    END IF;

    IF v_submission.status <> 'accepted' THEN
        RAISE EXCEPTION 'Cannot convert submission with status "%". Only accepted submissions can be converted.', v_submission.status;
    END IF;

    -- Prevent duplicate conversion
    IF v_submission.converted_entity_id IS NOT NULL OR v_submission.converted_entity_type IS NOT NULL THEN
        RAISE EXCEPTION 'Conflict: Submission has already been converted to a % (ID: %)', 
            v_submission.converted_entity_type, v_submission.converted_entity_id;
    END IF;

    IF p_target_type NOT IN ('project', 'venture') THEN
        RAISE EXCEPTION 'Invalid target_type: must be "project" or "venture".';
    END IF;

    v_name := COALESCE(NULLIF(trim(p_name), ''), v_submission.title);
    v_purpose := COALESCE(NULLIF(trim(p_purpose), ''), v_submission.description, 'Initiated from opportunity');

    -- 4. Idempotency Check
    IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
        SELECT id, event_type, related_entity_type, related_entity_id INTO v_existing_event
        FROM public.project_events
        WHERE company_id = v_caller.company_id
          AND idempotency_key = p_idempotency_key;

        IF FOUND THEN
            IF v_existing_event.event_type = 'concept_proposed' 
               AND v_existing_event.related_entity_id = p_submission_id::text THEN
                RETURN jsonb_build_object(
                    'success', true,
                    'idempotent_replay', true,
                    'submission_id', p_submission_id,
                    'entity_id', v_submission.converted_entity_id,
                    'entity_type', v_submission.converted_entity_type,
                    'event_id', v_existing_event.id
                );
            ELSE
                RAISE EXCEPTION 'Conflict: Idempotency key "%" has already been used for a different operation.', p_idempotency_key;
            END IF;
        END IF;
    END IF;

    -- 5. Execute Domain Entity Creation
    IF p_target_type = 'project' THEN
        -- Insert project
        INSERT INTO public.projects (
            company_id,
            owner_id,
            name,
            purpose,
            venture_id,
            status,
            visibility
        ) VALUES (
            v_caller.company_id,
            v_caller.user_id,
            v_name,
            v_purpose,
            p_venture_id,
            'active',
            'company'
        )
        RETURNING * INTO v_project;

        v_created_entity_id := v_project.id;

        -- Assign submitter and creator as project members
        INSERT INTO public.project_members (project_id, user_id, role, joined_at)
        VALUES (v_created_entity_id, v_caller.user_id, 'owner', now());

        IF v_submission.submitter_id <> v_caller.user_id THEN
            INSERT INTO public.project_members (project_id, user_id, role, joined_at)
            VALUES (v_created_entity_id, v_submission.submitter_id, 'contributor', now())
            ON CONFLICT (project_id, user_id) DO NOTHING;
        END IF;

        -- Project event: project_created
        INSERT INTO public.project_events (
            company_id,
            project_id,
            event_type,
            schema_version,
            actor_type,
            actor_id,
            actor_name,
            occurred_at,
            recorded_at,
            source_system,
            related_entity_type,
            related_entity_id,
            title,
            summary,
            structured_details,
            evidence_references
        ) VALUES (
            v_caller.company_id,
            v_created_entity_id,
            'project_created',
            1,
            'authenticated_user',
            v_caller.user_id::text,
            COALESCE(v_caller.name, v_caller.email),
            now(),
            now(),
            'crab',
            'project',
            v_created_entity_id::text,
            'Project created: ' || v_project.name,
            v_purpose,
            jsonb_build_object(
                'status', v_project.status,
                'visibility', v_project.visibility,
                'sourceSubmissionId', p_submission_id
            ),
            jsonb_build_array(jsonb_build_object(
                'title', v_submission.title,
                'type', 'crab_submission',
                'id', p_submission_id::text
            ))
        )
        RETURNING id INTO v_project_event_id;

        -- Project event: concept_proposed
        INSERT INTO public.project_events (
            company_id,
            project_id,
            event_type,
            schema_version,
            actor_type,
            actor_id,
            actor_name,
            occurred_at,
            recorded_at,
            source_system,
            related_entity_type,
            related_entity_id,
            title,
            summary,
            structured_details,
            evidence_references,
            idempotency_key
        ) VALUES (
            v_caller.company_id,
            v_created_entity_id,
            'concept_proposed',
            1,
            'authenticated_user',
            v_caller.user_id::text,
            COALESCE(v_caller.name, v_caller.email),
            now(),
            now(),
            'crab',
            'submission',
            p_submission_id::text,
            'Concept proposed: ' || v_submission.title,
            v_submission.description,
            jsonb_build_object(
                'sourceSubmissionId', p_submission_id,
                'origin', v_submission.origin
            ),
            jsonb_build_array(jsonb_build_object(
                'title', v_submission.title,
                'type', 'crab_submission',
                'id', p_submission_id::text
            )),
            p_idempotency_key
        )
        RETURNING id INTO v_concept_event_id;

        -- Causal edge linking project_created -> concept_proposed ('caused_by')
        INSERT INTO public.project_event_edges (
            company_id,
            project_id,
            source_event_id,
            target_event_id,
            relationship_type,
            confidence,
            rationale
        ) VALUES (
            v_caller.company_id,
            v_created_entity_id,
            v_project_event_id,
            v_concept_event_id,
            'caused_by',
            'confirmed_native',
            'Project originated from accepted opportunity proposal'
        )
        RETURNING id INTO v_edge_id;

    ELSE
        -- target_type = 'venture'
        v_slug := lower(regexp_replace(v_name, '[^a-zA-Z0-9]+', '-', 'g'));
        v_slug := trim(both '-' from v_slug);
        v_slug := substring(v_slug from 1 for 40) || '-' || substring(md5(random()::text) from 1 for 6);

        INSERT INTO public.ventures (
            company_id,
            name,
            slug,
            description,
            status,
            origin,
            source_submission_id,
            lead_id
        ) VALUES (
            v_caller.company_id,
            v_name,
            v_slug,
            v_purpose,
            'discovery',
            CASE WHEN v_submission.origin = 'external' THEN 'creator' ELSE 'internal' END,
            p_submission_id,
            v_caller.user_id
        )
        RETURNING * INTO v_venture;

        v_created_entity_id := v_venture.id;

        -- Assign lead membership
        INSERT INTO public.venture_members (venture_id, user_id, role, joined_at)
        VALUES (v_created_entity_id, v_caller.user_id, 'lead', now());

        IF v_submission.submitter_id <> v_caller.user_id THEN
            INSERT INTO public.venture_members (venture_id, user_id, role, joined_at)
            VALUES (v_created_entity_id, v_submission.submitter_id, 'contributor', now())
            ON CONFLICT (venture_id, user_id) DO NOTHING;
        END IF;

        -- Event: concept_proposed
        INSERT INTO public.project_events (
            company_id,
            project_id,
            event_type,
            schema_version,
            actor_type,
            actor_id,
            actor_name,
            occurred_at,
            recorded_at,
            source_system,
            related_entity_type,
            related_entity_id,
            title,
            summary,
            structured_details,
            evidence_references,
            idempotency_key
        ) VALUES (
            v_caller.company_id,
            NULL,
            'concept_proposed',
            1,
            'authenticated_user',
            v_caller.user_id::text,
            COALESCE(v_caller.name, v_caller.email),
            now(),
            now(),
            'crab',
            'venture',
            v_created_entity_id::text,
            'Venture initiated: ' || v_venture.name,
            v_purpose,
            jsonb_build_object(
                'sourceSubmissionId', p_submission_id,
                'origin', v_venture.origin,
                'slug', v_venture.slug
            ),
            jsonb_build_array(jsonb_build_object(
                'title', v_submission.title,
                'type', 'crab_submission',
                'id', p_submission_id::text
            )),
            p_idempotency_key
        )
        RETURNING id INTO v_concept_event_id;
    END IF;

    -- 6. Update Submission link
    UPDATE public.submissions
    SET converted_entity_type = p_target_type,
        converted_entity_id = v_created_entity_id,
        updated_at = now()
    WHERE id = p_submission_id;

    -- 7. Insert submission_reviews record
    INSERT INTO public.submission_reviews (
        submission_id,
        company_id,
        actor_id,
        action,
        from_status,
        to_status,
        rationale,
        is_internal
    ) VALUES (
        p_submission_id,
        v_caller.company_id,
        v_caller.user_id,
        'convert',
        v_submission.status,
        v_submission.status,
        'Converted accepted submission to ' || p_target_type || ' (ID: ' || v_created_entity_id::text || ').',
        false
    );

    -- 8. Insert Audit Log
    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'update',
        'submission',
        p_submission_id,
        jsonb_build_object(
            'converted_entity_type', p_target_type,
            'converted_entity_id', v_created_entity_id
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', false,
        'submission_id', p_submission_id,
        'entity_id', v_created_entity_id,
        'entity_type', p_target_type,
        'event_id', v_concept_event_id
    );
END;
$$;

-- ─── 13. Transactional Venture Creation ────────────────────────────────

CREATE OR REPLACE FUNCTION create_venture_tx(
    p_name TEXT,
    p_slug TEXT,
    p_description TEXT DEFAULT '',
    p_status TEXT DEFAULT 'discovery',
    p_origin TEXT DEFAULT 'internal',
    p_source_submission_id UUID DEFAULT NULL,
    p_lead_id UUID DEFAULT NULL,
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_venture RECORD;
    v_lead_id UUID;
    v_existing_event RECORD;
    v_event_id UUID;
BEGIN
    -- 1. Caller identity
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    -- 2. Authorization: founders and admins only
    IF v_caller.role NOT IN ('founder', 'admin') THEN
        RAISE EXCEPTION 'Forbidden: Only founders or admins can create ventures.';
    END IF;

    -- Validate input
    IF length(trim(COALESCE(p_name, ''))) = 0 THEN
        RAISE EXCEPTION 'Validation error: Venture name is required.';
    END IF;

    IF length(trim(COALESCE(p_slug, ''))) = 0 OR p_slug !~ '^[a-z0-9-]+$' THEN
        RAISE EXCEPTION 'Validation error: Slug must be lowercase alphanumeric and hyphens.';
    END IF;

    -- Lead assignment
    v_lead_id := COALESCE(p_lead_id, v_caller.user_id);
    IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = v_lead_id AND company_id = v_caller.company_id AND status = 'active') THEN
        RAISE EXCEPTION 'Forbidden: Venture lead must be an active user in your organization.';
    END IF;

    -- 3. Idempotency Check
    IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
        SELECT id, event_type, related_entity_type, related_entity_id INTO v_existing_event
        FROM public.project_events
        WHERE company_id = v_caller.company_id
          AND idempotency_key = p_idempotency_key;

        IF FOUND THEN
            IF v_existing_event.event_type = 'concept_proposed' 
               AND v_existing_event.related_entity_type = 'venture' THEN
                SELECT * INTO v_venture FROM public.ventures WHERE id = v_existing_event.related_entity_id::UUID;
                RETURN jsonb_build_object(
                    'success', true,
                    'idempotent_replay', true,
                    'venture', to_jsonb(v_venture),
                    'event_id', v_existing_event.id
                );
            ELSE
                RAISE EXCEPTION 'Conflict: Idempotency key "%" has already been used for a different operation.', p_idempotency_key;
            END IF;
        END IF;
    END IF;

    -- 4. Atomic Insert Venture
    INSERT INTO public.ventures (
        company_id,
        name,
        slug,
        description,
        status,
        origin,
        source_submission_id,
        lead_id
    ) VALUES (
        v_caller.company_id,
        trim(p_name),
        trim(p_slug),
        COALESCE(p_description, ''),
        COALESCE(p_status, 'discovery'),
        COALESCE(p_origin, 'internal'),
        p_source_submission_id,
        v_lead_id
    )
    RETURNING * INTO v_venture;

    -- 5. Atomic Insert Venture Member (Lead)
    INSERT INTO public.venture_members (venture_id, user_id, role, joined_at)
    VALUES (v_venture.id, v_lead_id, 'lead', now());

    -- 6. Atomic Audit Log
    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'create',
        'venture',
        v_venture.id,
        to_jsonb(v_venture)
    );

    -- 7. Atomic Project Event (concept_proposed for venture)
    INSERT INTO public.project_events (
        company_id,
        project_id,
        event_type,
        schema_version,
        actor_type,
        actor_id,
        actor_name,
        occurred_at,
        recorded_at,
        source_system,
        related_entity_type,
        related_entity_id,
        title,
        summary,
        structured_details,
        evidence_references,
        idempotency_key
    ) VALUES (
        v_caller.company_id,
        NULL,
        'concept_proposed',
        1,
        'authenticated_user',
        v_caller.user_id::text,
        COALESCE(v_caller.name, v_caller.email),
        now(),
        now(),
        'crab',
        'venture',
        v_venture.id::text,
        'Venture created: ' || v_venture.name,
        CASE WHEN length(trim(v_venture.description)) > 0
             THEN substring(v_venture.description from 1 for 150)
             ELSE 'New venture established'
        END,
        jsonb_build_object(
            'status', v_venture.status,
            'origin', v_venture.origin,
            'leadId', v_venture.lead_id,
            'slug', v_venture.slug
        ),
        jsonb_build_array(jsonb_build_object(
            'title', v_venture.name,
            'type', 'crab_venture',
            'id', v_venture.id::text
        )),
        p_idempotency_key
    )
    RETURNING id INTO v_event_id;

    RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', false,
        'venture', to_jsonb(v_venture),
        'event_id', v_event_id
    );
END;
$$;

-- ─── 14. Transactional Dispute Recording ───────────────────────────────

CREATE OR REPLACE FUNCTION record_dispute_tx(
    p_project_id UUID,
    p_target_event_id UUID,
    p_dispute_reason TEXT,
    p_suggested_correction TEXT DEFAULT NULL,
    p_idempotency_key TEXT DEFAULT NULL,
    p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller RECORD;
    v_target_event RECORD;
    v_existing_event RECORD;
    v_dispute_event_id UUID;
    v_edge_id UUID;
BEGIN
    -- 1. Caller identity
    SELECT * INTO v_caller FROM resolve_tx_caller(p_caller_id);

    -- 2. Verify target event existence and company/project boundary
    SELECT * INTO v_target_event FROM public.project_events
    WHERE id = p_target_event_id
      AND company_id = v_caller.company_id
      AND (project_id = p_project_id OR (project_id IS NULL AND p_project_id IS NULL));

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Forbidden: Target event not found or inaccessible in project.';
    END IF;

    -- 3. Validate dispute reason
    IF length(trim(COALESCE(p_dispute_reason, ''))) = 0 THEN
        RAISE EXCEPTION 'Validation error: Dispute reason cannot be empty.';
    END IF;

    -- 4. Idempotency Check
    IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
        SELECT id, event_type, related_entity_type, related_entity_id, project_id INTO v_existing_event
        FROM public.project_events
        WHERE company_id = v_caller.company_id
          AND idempotency_key = p_idempotency_key;

        IF FOUND THEN
            IF v_existing_event.event_type = 'dispute_recorded' 
               AND v_existing_event.project_id = p_project_id THEN
                SELECT id INTO v_edge_id FROM public.project_event_edges
                WHERE source_event_id = v_existing_event.id
                  AND target_event_id = p_target_event_id
                  AND relationship_type = 'disputes';

                RETURN jsonb_build_object(
                    'success', true,
                    'idempotent_replay', true,
                    'event_id', v_existing_event.id,
                    'edge_id', v_edge_id,
                    'disputed_event_id', p_target_event_id
                );
            ELSE
                RAISE EXCEPTION 'Conflict: Idempotency key "%" has already been used for a different operation or dispute.', p_idempotency_key;
            END IF;
        END IF;
    END IF;

    -- 5. Insert dispute event
    INSERT INTO public.project_events (
        company_id,
        project_id,
        event_type,
        schema_version,
        actor_type,
        actor_id,
        actor_name,
        occurred_at,
        recorded_at,
        source_system,
        related_entity_type,
        related_entity_id,
        title,
        summary,
        structured_details,
        evidence_references,
        idempotency_key
    ) VALUES (
        v_caller.company_id,
        p_project_id,
        'dispute_recorded',
        1,
        'authenticated_user',
        v_caller.user_id::text,
        COALESCE(v_caller.name, v_caller.email),
        now(),
        now(),
        'crab',
        v_target_event.related_entity_type,
        v_target_event.related_entity_id,
        'Dispute Filed on Event: ' || v_target_event.title,
        p_dispute_reason,
        jsonb_build_object(
            'disputedEventId', v_target_event.id,
            'disputeReason', p_dispute_reason,
            'suggestedCorrection', p_suggested_correction,
            'disputedEventTitle', v_target_event.title
        ),
        jsonb_build_array(jsonb_build_object(
            'title', 'Target Event: ' || v_target_event.title,
            'type', 'crab_event',
            'id', v_target_event.id::text
        )),
        p_idempotency_key
    )
    RETURNING id INTO v_dispute_event_id;

    -- 6. Insert causal edge linking dispute -> target_event ('disputes')
    INSERT INTO public.project_event_edges (
        company_id,
        project_id,
        source_event_id,
        target_event_id,
        relationship_type,
        confidence,
        rationale
    ) VALUES (
        v_caller.company_id,
        p_project_id,
        v_dispute_event_id,
        p_target_event_id,
        'disputes',
        'confirmed_native',
        p_dispute_reason
    )
    RETURNING id INTO v_edge_id;

    -- 7. Insert Audit Log
    INSERT INTO public.audit_logs (
        company_id,
        actor_id,
        action,
        entity_type,
        entity_id,
        after_state
    ) VALUES (
        v_caller.company_id,
        v_caller.user_id,
        'create',
        'dispute',
        v_dispute_event_id,
        jsonb_build_object(
            'disputedEventId', p_target_event_id,
            'disputeReason', p_dispute_reason,
            'suggestedCorrection', p_suggested_correction
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', false,
        'event_id', v_dispute_event_id,
        'edge_id', v_edge_id,
        'disputed_event_id', p_target_event_id
    );
END;
$$;

-- ─── 15. Additional Function Grants & Revokes ───────────────────────────

REVOKE ALL ON FUNCTION create_submission_tx(TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION update_submission_status_tx(UUID, TEXT, TEXT, UUID, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION convert_submission_tx(UUID, TEXT, TEXT, TEXT, UUID, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION create_venture_tx(TEXT, TEXT, TEXT, TEXT, TEXT, UUID, UUID, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION record_dispute_tx(UUID, UUID, TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION create_submission_tx(TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION update_submission_status_tx(UUID, TEXT, TEXT, UUID, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION convert_submission_tx(UUID, TEXT, TEXT, TEXT, UUID, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION create_venture_tx(TEXT, TEXT, TEXT, TEXT, TEXT, UUID, UUID, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION record_dispute_tx(UUID, UUID, TEXT, TEXT, TEXT, UUID) TO authenticated, service_role;

