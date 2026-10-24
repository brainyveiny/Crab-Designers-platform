-- Crab HQ — Creator and Opportunity Domain Foundation
-- Version: 20261021000003_submissions_domain.sql
-- Description: Establishes submissions, submission reviews, creator role expansion,
--              cross-company integrity triggers, and RLS policies for opportunity intake.

-- ─── 1. Role Constraints Expansion ───────────────────────────────────

-- Expand users.role check constraint to include 'creator'
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('founder', 'admin', 'manager', 'member', 'viewer', 'collaborator', 'creator'));

-- Expand invitations.role check constraint to match
ALTER TABLE invitations DROP CONSTRAINT IF EXISTS invitations_role_check;
ALTER TABLE invitations ADD CONSTRAINT invitations_role_check
    CHECK (role IN ('admin', 'manager', 'member', 'viewer', 'collaborator', 'creator'));

-- ─── 2. Submissions Table ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    origin TEXT NOT NULL CHECK (origin IN ('internal', 'external')),
    submitter_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0 AND length(title) <= 200),
    description TEXT NOT NULL DEFAULT '',
    problem TEXT NOT NULL DEFAULT '',
    solution TEXT NOT NULL DEFAULT '',
    requested_support JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'submitted' CHECK (
        status IN ('submitted', 'under_review', 'needs_information', 'accepted', 'rejected', 'deferred', 'withdrawn')
    ),
    reviewer_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    decision_rationale TEXT NULL,
    decision_date TIMESTAMPTZ NULL,
    converted_entity_type TEXT NULL CHECK (converted_entity_type IS NULL OR converted_entity_type IN ('project', 'venture')),
    converted_entity_id UUID NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_submissions_id_company UNIQUE (id, company_id)
);

CREATE INDEX IF NOT EXISTS idx_submissions_company ON submissions(company_id);
CREATE INDEX IF NOT EXISTS idx_submissions_submitter ON submissions(submitter_id);
CREATE INDEX IF NOT EXISTS idx_submissions_reviewer ON submissions(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_submissions_origin ON submissions(origin);
CREATE INDEX IF NOT EXISTS idx_submissions_conversion ON submissions(converted_entity_type, converted_entity_id);

CREATE TRIGGER trg_submissions_updated_at
    BEFORE UPDATE ON submissions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ─── 3. Submission Reviews / Decision History ─────────────────────────

CREATE TABLE IF NOT EXISTS submission_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    actor_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    action TEXT NOT NULL CHECK (
        action IN ('submit', 'start_review', 'request_information', 'respond_information', 'accept', 'reject', 'defer', 'withdraw', 'convert')
    ),
    from_status TEXT NOT NULL,
    to_status TEXT NOT NULL,
    rationale TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submission_reviews_submission ON submission_reviews(submission_id);
CREATE INDEX IF NOT EXISTS idx_submission_reviews_company ON submission_reviews(company_id);
CREATE INDEX IF NOT EXISTS idx_submission_reviews_actor ON submission_reviews(actor_id);

-- ─── 4. Cross-Tenant Integrity Triggers ───────────────────────────────

-- 4.1 Ensure submitter belongs to the submission company
CREATE OR REPLACE FUNCTION validate_submission_submitter_same_company()
RETURNS TRIGGER AS $$
DECLARE
    target_comp UUID;
BEGIN
    SELECT company_id INTO target_comp FROM users WHERE id = NEW.submitter_id;
    IF target_comp IS NULL OR target_comp != NEW.company_id THEN
        RAISE EXCEPTION 'Cross-company submitter forbidden: user company % does not match submission company %', target_comp, NEW.company_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_submissions_submitter_company_check ON submissions;
CREATE TRIGGER trg_submissions_submitter_company_check
BEFORE INSERT OR UPDATE OF submitter_id, company_id ON submissions
FOR EACH ROW EXECUTE FUNCTION validate_submission_submitter_same_company();

-- 4.2 Ensure reviewer belongs to the submission company
CREATE OR REPLACE FUNCTION validate_submission_reviewer_same_company()
RETURNS TRIGGER AS $$
DECLARE
    target_comp UUID;
BEGIN
    IF NEW.reviewer_id IS NOT NULL THEN
        SELECT company_id INTO target_comp FROM users WHERE id = NEW.reviewer_id;
        IF target_comp IS NULL OR target_comp != NEW.company_id THEN
            RAISE EXCEPTION 'Cross-company reviewer forbidden: reviewer company % does not match submission company %', target_comp, NEW.company_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_submissions_reviewer_company_check ON submissions;
CREATE TRIGGER trg_submissions_reviewer_company_check
BEFORE INSERT OR UPDATE OF reviewer_id, company_id ON submissions
FOR EACH ROW EXECUTE FUNCTION validate_submission_reviewer_same_company();

-- ─── 5. Row-Level Security Policies ───────────────────────────────────

ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_reviews ENABLE ROW LEVEL SECURITY;

-- 5.1 Submissions Read Policy
-- - Founders & Admins: all company submissions
-- - Reviewer: assigned submissions
-- - Submitter: own submissions
-- - Internal members: internal submissions within their company
CREATE POLICY "submissions_select_policy" ON submissions
    FOR SELECT
    USING (
        company_id IN (SELECT company_id FROM users WHERE id = auth.uid() AND status = 'active')
        AND (
            -- Founders & workspace admins can see all company submissions
            EXISTS (
                SELECT 1 FROM users
                WHERE id = auth.uid() AND role IN ('founder', 'admin') AND status = 'active'
            )
            -- Submitter can always view their own submission
            OR submitter_id = auth.uid()
            -- Assigned reviewer can view the submission
            OR reviewer_id = auth.uid()
            -- Internal Crab members can view internal opportunities (not external creator submissions)
            OR (
                origin = 'internal' AND EXISTS (
                    SELECT 1 FROM users
                    WHERE id = auth.uid() AND role IN ('manager', 'member') AND status = 'active'
                )
            )
        )
    );

-- 5.2 Submissions Insert Policy
-- Authenticated active user can submit to their company with themselves as submitter
CREATE POLICY "submissions_insert_policy" ON submissions
    FOR INSERT
    WITH CHECK (
        company_id IN (SELECT company_id FROM users WHERE id = auth.uid() AND status = 'active')
        AND submitter_id = auth.uid()
        AND (
            -- External creators can only submit 'external' submissions
            (origin = 'external')
            OR
            -- Internal team members can submit 'internal' or 'external'
            EXISTS (
                SELECT 1 FROM users
                WHERE id = auth.uid() AND role IN ('founder', 'admin', 'manager', 'member') AND status = 'active'
            )
        )
    );

-- 5.3 Submissions Update Policy
-- - Founders, Admins, or assigned Reviewer: review transitions, decisions
-- - Submitter: can update metadata or withdraw while under review
CREATE POLICY "submissions_update_policy" ON submissions
    FOR UPDATE
    USING (
        company_id IN (SELECT company_id FROM users WHERE id = auth.uid() AND status = 'active')
        AND (
            -- Founders & admins
            EXISTS (
                SELECT 1 FROM users
                WHERE id = auth.uid() AND role IN ('founder', 'admin') AND status = 'active'
            )
            -- Assigned reviewer
            OR reviewer_id = auth.uid()
            -- Submitter can update their submission while pending review
            OR (
                submitter_id = auth.uid()
                AND status IN ('submitted', 'under_review', 'needs_information')
            )
        )
    );

-- 5.4 Submission Reviews Read Policy
-- Accessible if the user can read the parent submission
CREATE POLICY "submission_reviews_select_policy" ON submission_reviews
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM submissions s
            WHERE s.id = submission_reviews.submission_id
            AND s.company_id IN (SELECT company_id FROM users WHERE id = auth.uid() AND status = 'active')
            AND (
                EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('founder', 'admin') AND status = 'active')
                OR s.submitter_id = auth.uid()
                OR s.reviewer_id = auth.uid()
                OR (s.origin = 'internal' AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('manager', 'member') AND status = 'active'))
            )
        )
    );

-- 5.5 Submission Reviews Insert Policy
-- Only authenticated actor who is authorized on the submission
CREATE POLICY "submission_reviews_insert_policy" ON submission_reviews
    FOR INSERT
    WITH CHECK (
        actor_id = auth.uid()
        AND company_id IN (SELECT company_id FROM users WHERE id = auth.uid() AND status = 'active')
        AND EXISTS (
            SELECT 1 FROM submissions s
            WHERE s.id = submission_reviews.submission_id
            AND s.company_id = submission_reviews.company_id
        )
    );
