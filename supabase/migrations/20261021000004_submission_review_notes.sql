-- Crab HQ — Submission Review Notes & Creator Data Isolation
-- Version: 20261021000004_submission_review_notes.sql
-- Description: Adds is_internal flag and 'internal_note' action to submission_reviews,
--              and updates RLS to strictly prevent external creators from querying internal deliberations.

-- 1. Add is_internal column to submission_reviews if not exists
ALTER TABLE submission_reviews
    ADD COLUMN IF NOT EXISTS is_internal BOOLEAN NOT NULL DEFAULT false;

-- 2. Expand action check constraint on submission_reviews to include 'internal_note'
ALTER TABLE submission_reviews DROP CONSTRAINT IF EXISTS submission_reviews_action_check;
ALTER TABLE submission_reviews ADD CONSTRAINT submission_reviews_action_check
    CHECK (action IN (
        'submit',
        'start_review',
        'request_information',
        'respond_information',
        'internal_note',
        'accept',
        'reject',
        'defer',
        'withdraw',
        'convert'
    ));

-- 3. Replace submission_reviews_select_policy with strict internal note isolation
DROP POLICY IF EXISTS "submission_reviews_select_policy" ON submission_reviews;
CREATE POLICY "submission_reviews_select_policy" ON submission_reviews
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM submissions s
            WHERE s.id = submission_reviews.submission_id
            AND s.company_id IN (SELECT company_id FROM users WHERE id = auth.uid() AND status = 'active')
            AND (
                -- Founders, admins, and assigned reviewers can see all entries including internal notes
                EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('founder', 'admin') AND status = 'active')
                OR s.reviewer_id = auth.uid()
                -- Internal managers/members can see all notes for internal opportunities
                OR (s.origin = 'internal' AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('manager', 'member') AND status = 'active'))
                -- External submitter (creator) can ONLY see entries that are NOT internal notes
                OR (
                    s.submitter_id = auth.uid()
                    AND submission_reviews.is_internal = false
                )
            )
        )
    );

CREATE INDEX IF NOT EXISTS idx_submission_reviews_is_internal ON submission_reviews(is_internal);
