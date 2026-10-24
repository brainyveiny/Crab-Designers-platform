import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  createSubmission,
  getSubmissions,
  getSubmissionById,
  getSubmissionReviews,
  updateSubmissionReviewStatus,
  addInternalReviewNote,
  respondToInformationRequest,
  assignSubmissionReviewer,
  withdrawSubmission,
  convertSubmission,
} from "@/lib/server/submissions";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

describe("Crab Designer Platform — Stage 2A Creator and Opportunity Domain Tests", () => {
  const companyCrab = "11111111-1111-4111-8111-111111111111";
  const companyOther = "99999999-9999-4999-8999-999999999999";

  const mockAdminUser = {
    id: "44444444-4444-4444-8444-444444444444",
    email: "admin@crab.inc",
  };

  const mockAdminProfile = {
    id: "44444444-4444-4444-8444-444444444444",
    company_id: companyCrab,
    role: "admin",
    status: "active",
    name: "Admin User",
    email: "admin@crab.inc",
    timezone: "UTC",
  };

  const mockCreatorAUser = {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    email: "creator.a@indie.dev",
  };

  const mockCreatorAProfile = {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    company_id: companyCrab,
    role: "creator",
    status: "active",
    name: "Creator Alice",
    email: "creator.a@indie.dev",
    timezone: "UTC",
  };

  const mockCreatorBUser = {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    email: "creator.b@indie.dev",
  };

  const mockCreatorBProfile = {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    company_id: companyCrab,
    role: "creator",
    status: "active",
    name: "Creator Bob",
    email: "creator.b@indie.dev",
    timezone: "UTC",
  };

  const mockMemberUser = {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    email: "staff@crab.inc",
  };

  const mockMemberProfile = {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    company_id: companyCrab,
    role: "member",
    status: "active",
    name: "Staff Member",
    email: "staff@crab.inc",
    timezone: "UTC",
  };

  const mockManagerUser = {
    id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    email: "manager@crab.inc",
  };

  const mockManagerProfile = {
    id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    company_id: companyCrab,
    role: "manager",
    status: "active",
    name: "Engineering Manager",
    email: "manager@crab.inc",
    timezone: "UTC",
  };

  let mockSupabase: {
    auth: { getUser: ReturnType<typeof vi.fn> };
    from: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: mockAdminUser },
          error: null,
        }),
      },
      from: vi.fn(),
    };

    (createClient as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockSupabase);
  });

  describe("Submission Intake & Identity Validation", () => {
    it("internal Crab staff creates an internal opportunity", async () => {
      // Session profile: Staff member
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: mockMemberUser },
        error: null,
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockMemberProfile,
              error: null,
            }),
          }),
        }),
      });

      const submissionRow = {
        id: "sub-1111",
        company_id: companyCrab,
        submitter_id: mockMemberUser.id,
        origin: "internal",
        title: "Internal Developer Tooling Initiative",
        description: "Accelerate studio venture builds",
        problem: "Repetitive auth setups",
        solution: "Shared template engine",
        requested_support: ["technical"],
        status: "submitted",
        reviewer_id: null,
        decision_rationale: null,
        decision_date: null,
        converted_entity_type: null,
        converted_entity_id: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Insert submission
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockReturnValueOnce({
          select: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: submissionRow,
              error: null,
            }),
          }),
        }),
      });

      // Insert review log
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      // Insert audit log
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      const sub = await createSubmission({
        title: "Internal Developer Tooling Initiative",
        description: "Accelerate studio venture builds",
        problem: "Repetitive auth setups",
        solution: "Shared template engine",
        requestedSupport: ["technical"],
        origin: "internal",
      });

      expect(sub.id).toBe("sub-1111");
      expect(sub.origin).toBe("internal");
      expect(sub.submitterId).toBe(mockMemberUser.id);
      expect(sub.status).toBe("submitted");
    });

    it("external creator submits opportunity with origin forced to external", async () => {
      // Session profile: Creator Alice
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: mockCreatorAUser },
        error: null,
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockCreatorAProfile,
              error: null,
            }),
          }),
        }),
      });

      const submissionRow = {
        id: "sub-creator-a",
        company_id: companyCrab,
        submitter_id: mockCreatorAUser.id,
        origin: "external",
        title: "AI Audio Mixer Project",
        description: "Next-gen audio stems",
        problem: "Slow mastering workflows",
        solution: "Real-time DSP",
        requested_support: ["funding", "distribution"],
        status: "submitted",
        reviewer_id: null,
        decision_rationale: null,
        decision_date: null,
        converted_entity_type: null,
        converted_entity_id: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Insert submission
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockReturnValueOnce({
          select: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: submissionRow,
              error: null,
            }),
          }),
        }),
      });

      // Review event
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      // Audit log
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      const sub = await createSubmission({
        title: "AI Audio Mixer Project",
        description: "Next-gen audio stems",
        problem: "Slow mastering workflows",
        solution: "Real-time DSP",
        requestedSupport: ["funding", "distribution"],
        origin: "external",
      });

      expect(sub.id).toBe("sub-creator-a");
      expect(sub.origin).toBe("external");
      expect(sub.submitterId).toBe(mockCreatorAUser.id);
    });

    it("external creator cannot submit with internal origin", async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: mockCreatorAUser },
        error: null,
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockCreatorAProfile,
              error: null,
            }),
          }),
        }),
      });

      // Creator role is forced to 'external' origin inside createSubmission
      // If someone calls requirePermission("create_submission", { submissionOrigin: "internal" }), it is rejected
      const { hasPermission } = await import("@/lib/permissions");
      const allowed = hasPermission(
        {
          authUserId: mockCreatorAUser.id,
          email: mockCreatorAUser.email,
          profile: {
            id: mockCreatorAUser.id,
            companyId: companyCrab,
            role: "creator",
            status: "active",
            fullName: "Creator Alice",
            email: mockCreatorAUser.email,
            timezone: "UTC",
          },
        },
        "create_submission",
        { submissionOrigin: "internal" }
      );

      expect(allowed).toBe(false);
    });

    it("getSubmissions automatically restricts external creators to only their own submissions", async () => {
      // Session: Creator B
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: mockCreatorBUser },
        error: null,
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockCreatorBProfile,
              error: null,
            }),
          }),
        }),
      });

      const eqSubmitterMock = vi.fn().mockReturnValueOnce({
        order: vi.fn().mockResolvedValueOnce({
          data: [
            {
              id: "sub-creator-b",
              company_id: companyCrab,
              submitter_id: mockCreatorBUser.id,
              origin: "external",
              status: "submitted",
              title: "Bob's Project",
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          ],
          error: null,
        }),
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: eqSubmitterMock,
          }),
        }),
      });

      const list = await getSubmissions();
      expect(list).toHaveLength(1);
      expect(list[0].id).toBe("sub-creator-b");
      expect(eqSubmitterMock).toHaveBeenCalledWith("submitter_id", mockCreatorBUser.id);
    });
  });

  describe("Creator Confidentiality & Access Isolation", () => {
    it("Creator A cannot access Creator B's submission", async () => {
      // Session: Creator A
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: mockCreatorAUser },
        error: null,
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockCreatorAProfile,
              error: null,
            }),
          }),
        }),
      });

      // Querying submission owned by Creator B
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-creator-b",
                company_id: companyCrab,
                submitter_id: mockCreatorBUser.id, // Bob
                reviewer_id: null,
                origin: "external",
                status: "submitted",
                title: "Bob's Secret Venture",
                converted_entity_id: null,
                converted_entity_type: null,
              },
              error: null,
            }),
          }),
        }),
      });

      await expect(getSubmissionById("sub-creator-b")).rejects.toThrow("Permission denied");
    });

    it("cross-company submission access is rejected", async () => {
      // Session: Admin in Crab
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // Target submission belongs to another company
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-other-company",
                company_id: companyOther,
                submitter_id: "other-user",
                reviewer_id: null,
                origin: "external",
                status: "submitted",
                title: "Competitor Idea",
                converted_entity_id: null,
                converted_entity_type: null,
              },
              error: null,
            }),
          }),
        }),
      });

      await expect(getSubmissionById("sub-other-company")).rejects.toThrow("Cross-company");
    });
  });

  describe("Lifecycle State Transitions & Review History", () => {
    it("progresses submission through valid review states: submitted -> under_review -> accepted", async () => {
      // 1. Session verification as Admin
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Fetch current submission
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-100",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: null,
                origin: "external",
                status: "submitted",
                title: "AI Stems Project",
                converted_entity_id: null,
                converted_entity_type: null,
              },
              error: null,
            }),
          }),
        }),
      });

      // 3. Update to under_review
      const updatedRow = {
        id: "sub-100",
        company_id: companyCrab,
        submitter_id: mockCreatorAUser.id,
        reviewer_id: mockAdminUser.id,
        origin: "external",
        status: "under_review",
        title: "AI Stems Project",
        description: "",
        problem: "",
        solution: "",
        requested_support: [],
        decision_rationale: "Starting initial review.",
        decision_date: null,
        converted_entity_type: null,
        converted_entity_id: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              eq: vi.fn().mockReturnValueOnce({
                select: vi.fn().mockReturnValueOnce({
                  single: vi.fn().mockResolvedValueOnce({
                    data: updatedRow,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      });

      // 4. Insert review event
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      // 5. Insert audit log
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      const updated = await updateSubmissionReviewStatus("sub-100", {
        status: "under_review",
        rationale: "Starting initial review.",
      });

      expect(updated.status).toBe("under_review");
      expect(updated.reviewerId).toBe(mockAdminUser.id);
    });

    it("rejects invalid lifecycle transition (submitted directly to accepted)", async () => {
      // 1. Session verification
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Fetch submission in 'submitted' state
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-skip",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: null,
                origin: "external",
                status: "submitted",
                title: "Bypass Review Idea",
                converted_entity_id: null,
                converted_entity_type: null,
              },
              error: null,
            }),
          }),
        }),
      });

      await expect(
        updateSubmissionReviewStatus("sub-skip", {
          status: "accepted",
          rationale: "Trying to skip review",
        })
      ).rejects.toThrow("Invalid lifecycle transition: cannot move submission from 'submitted' to 'accepted'.");
    });

    it("submitter can withdraw submission while pending review", async () => {
      // Session: Creator Alice
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: mockCreatorAUser },
        error: null,
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockCreatorAProfile,
              error: null,
            }),
          }),
        }),
      });

      // Current submission
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-to-withdraw",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: null,
                origin: "external",
                status: "submitted",
                title: "Draft Project",
                converted_entity_id: null,
                converted_entity_type: null,
              },
              error: null,
            }),
          }),
        }),
      });

      // Update submission to withdrawn
      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              select: vi.fn().mockReturnValueOnce({
                single: vi.fn().mockResolvedValueOnce({
                  data: {
                    id: "sub-to-withdraw",
                    company_id: companyCrab,
                    submitter_id: mockCreatorAUser.id,
                    origin: "external",
                    status: "withdrawn",
                    title: "Draft Project",
                    description: "",
                    problem: "",
                    solution: "",
                    requested_support: [],
                    decision_rationale: "Decided to pursue independently.",
                    decision_date: new Date().toISOString(),
                    converted_entity_type: null,
                    converted_entity_id: null,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  },
                  error: null,
                }),
              }),
            }),
          }),
        }),
      });

      // Review event
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      const withdrawn = await withdrawSubmission("sub-to-withdraw", "Decided to pursue independently.");
      expect(withdrawn.status).toBe("withdrawn");
      expect(withdrawn.decisionRationale).toBe("Decided to pursue independently.");
    });
  });

  describe("Conversion into Project or Venture", () => {
    it("converts accepted submission into project and prevents duplicate conversion", async () => {
      // 1. Session verification as Admin
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Fetch submission in 'accepted' status
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-accepted",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: mockAdminUser.id,
                origin: "external",
                status: "accepted",
                title: "Approved Creator Initiative",
                converted_entity_id: null,
                converted_entity_type: null,
              },
              error: null,
            }),
          }),
        }),
      });

      // 3. createProject call:
      // Inside createProject:
      // a) verifySession
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // b) Insert into projects
      const createdProjectRow = {
        id: "proj-converted-01",
        company_id: companyCrab,
        name: "Approved Creator Initiative",
        purpose: "Approved Creator Initiative",
        division_id: null,
        venture_id: null,
        owner_id: mockAdminUser.id,
        status: "planning",
        visibility: "company",
        enabled_sections: ["overview", "work"],
        color: "slate",
        icon: "Folder",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockReturnValueOnce({
          select: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: createdProjectRow,
              error: null,
            }),
          }),
        }),
      });

      // c) Audit log for project creation
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      // 4. Update submission with conversion pointers
      const updatedSubRow = {
        id: "sub-accepted",
        company_id: companyCrab,
        submitter_id: mockCreatorAUser.id,
        reviewer_id: mockAdminUser.id,
        origin: "external",
        status: "accepted",
        title: "Approved Creator Initiative",
        description: "",
        problem: "",
        solution: "",
        requested_support: [],
        decision_rationale: "Approved for studio project",
        decision_date: new Date().toISOString(),
        converted_entity_type: "project",
        converted_entity_id: "proj-converted-01",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              is: vi.fn().mockReturnValueOnce({
                select: vi.fn().mockReturnValueOnce({
                  single: vi.fn().mockResolvedValueOnce({
                    data: updatedSubRow,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      });

      // 5. Insert review log event
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      // 6. Insert audit log for conversion
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      const conversionResult = await convertSubmission("sub-accepted", {
        targetType: "project",
      });

      expect(conversionResult.entityId).toBe("proj-converted-01");
      expect(conversionResult.entityType).toBe("project");
      expect(conversionResult.submission.convertedEntityId).toBe("proj-converted-01");
    });

    it("prevents converting a submission that has not been accepted", async () => {
      // 1. Session verification
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Submission is 'under_review', not 'accepted'
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-under-review",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: mockAdminUser.id,
                origin: "external",
                status: "under_review",
                title: "Still Reviewing",
                converted_entity_id: null,
                converted_entity_type: null,
              },
              error: null,
            }),
          }),
        }),
      });

      await expect(
        convertSubmission("sub-under-review", {
          targetType: "project",
        })
      ).rejects.toThrow("Cannot convert submission with status 'under_review'. Only 'accepted' submissions can be converted.");
    });

    it("rejects proposal conversion to a venture by a manager", async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockManagerUser },
        error: null,
      });

      // 1. canAccessSubmission profile fetch
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockManagerProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Submission fetch
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-accepted-mgr",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: mockManagerUser.id,
                origin: "external",
                status: "accepted",
                title: "Manager Accepted Pitch",
                converted_entity_id: null,
                converted_entity_type: null,
              },
              error: null,
            }),
          }),
        }),
      });

      await expect(
        convertSubmission("sub-accepted-mgr", {
          targetType: "venture",
        })
      ).rejects.toThrow(
        "Converting an opportunity into a new Venture requires Founder or Admin authorization. Managers may only convert opportunities into Projects."
      );
    });

    it("rejects proposal conversion to project by a standard member even if assigned as reviewer", async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockMemberUser },
        error: null,
      });

      // 1. canAccessSubmission profile fetch
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockMemberProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Submission fetch
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-accepted-mbr",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: mockMemberUser.id,
                origin: "external",
                status: "accepted",
                title: "Member Assigned Pitch",
                converted_entity_id: null,
                converted_entity_type: null,
              },
              error: null,
            }),
          }),
        }),
      });

      await expect(
        convertSubmission("sub-accepted-mbr", {
          targetType: "project",
        })
      ).rejects.toThrow(
        "Permission denied: action 'convert_submission' is not permitted for this submission."
      );
    });
  });

  describe("Stage 2B: Review Notes, Creator Response, and Reviewer Assignment", () => {
    it("allows reviewer to record internal review note with is_internal: true", () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockAdminUser },
        error: null,
      });

      // 1. canAccessSubmission
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Submission fetch
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-100",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: mockAdminUser.id,
                origin: "external",
                status: "under_review",
                title: "Creator Pitch",
              },
              error: null,
            }),
          }),
        }),
      });

      // 3. Insert internal note
      const mockInsertNote = vi.fn().mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          single: vi.fn().mockResolvedValueOnce({
            data: {
              id: "rev-note-1",
              submission_id: "sub-100",
              company_id: companyCrab,
              actor_id: mockAdminUser.id,
              action: "internal_note",
              from_status: "under_review",
              to_status: "under_review",
              rationale: "Internal evaluation: valuation is reasonable, check runway.",
              is_internal: true,
              created_at: new Date().toISOString(),
            },
            error: null,
          }),
        }),
      });
      mockSupabase.from.mockReturnValueOnce({ insert: mockInsertNote });

      // 4. Audit log
      mockSupabase.from.mockReturnValueOnce({ insert: vi.fn().mockResolvedValueOnce({ error: null }) });

      return expect(
        addInternalReviewNote("sub-100", "Internal evaluation: valuation is reasonable, check runway.")
      ).resolves.toMatchObject({
        action: "internal_note",
        isInternal: true,
        rationale: "Internal evaluation: valuation is reasonable, check runway.",
      });
    });

    it("ensures getSubmissionReviews strictly hides internal review notes from external creators", async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockCreatorAUser },
        error: null,
      });

      // 1. verifySession in canAccessSubmission
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockCreatorAProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Submission fetch in canAccessSubmission
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-creator-reviews",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: mockAdminUser.id,
                origin: "external",
                status: "under_review",
                title: "Creator Opportunity",
              },
              error: null,
            }),
          }),
        }),
      });

      // 3. Reviews query with eq('is_internal', false) filter applied
      const mockEq = vi.fn().mockReturnValueOnce({
        data: [
          {
            id: "rev-pub-1",
            submission_id: "sub-creator-reviews",
            company_id: companyCrab,
            actor_id: mockCreatorAUser.id,
            action: "submit",
            from_status: "none",
            to_status: "submitted",
            rationale: "Submitted opportunity",
            is_internal: false,
            created_at: "2026-10-21T10:00:00Z",
          },
          {
            id: "rev-pub-2",
            submission_id: "sub-creator-reviews",
            company_id: companyCrab,
            actor_id: mockAdminUser.id,
            action: "request_information",
            from_status: "under_review",
            to_status: "needs_information",
            rationale: "Please provide target customer numbers.",
            is_internal: false,
            created_at: "2026-10-21T11:00:00Z",
          },
        ],
        error: null,
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              order: vi.fn().mockReturnValueOnce({
                eq: mockEq,
              }),
            }),
          }),
        }),
      });

      // 4. Hydrate actor users query
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          in: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockResolvedValueOnce({
              data: [
                { id: mockCreatorAUser.id, name: "Alice", email: "alice@test.com", role: "creator" },
                { id: mockAdminUser.id, name: "Reviewer Admin", email: "admin@crab.inc", role: "admin" },
              ],
              error: null,
            }),
          }),
        }),
      });

      const reviews = await getSubmissionReviews("sub-creator-reviews");
      expect(reviews).toHaveLength(2);
      expect(reviews.every((r) => r.isInternal === false)).toBe(true);
      expect(reviews[1].rationale).toBe("Please provide target customer numbers.");
    });

    it("allows submitter to respond to an information request and transitions to under_review", async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockCreatorAUser },
        error: null,
      });

      // 1. verifySession in canAccessSubmission
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockCreatorAProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Submission fetch in canAccessSubmission
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-needs-info",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: mockAdminUser.id,
                origin: "external",
                status: "needs_information",
                title: "Creator Opportunity",
              },
              error: null,
            }),
          }),
        }),
      });

      // 3. Update status to under_review
      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              select: vi.fn().mockReturnValueOnce({
                single: vi.fn().mockResolvedValueOnce({
                  data: {
                    id: "sub-needs-info",
                    company_id: companyCrab,
                    submitter_id: mockCreatorAUser.id,
                    reviewer_id: mockAdminUser.id,
                    origin: "external",
                    status: "under_review",
                    title: "Creator Opportunity",
                    problem: "Updated problem description",
                  },
                  error: null,
                }),
              }),
            }),
          }),
        }),
      });

      // 4. Insert review history
      const mockInsertReview = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: mockInsertReview });

      // 5. Audit log
      mockSupabase.from.mockReturnValueOnce({ insert: vi.fn().mockResolvedValueOnce({ error: null }) });

      const updated = await respondToInformationRequest("sub-needs-info", {
        response: "Here are the requested target market numbers: 50,000 active developers.",
        problem: "Updated problem description",
      });

      expect(updated.status).toBe("under_review");
      expect(mockInsertReview).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "respond_information",
          from_status: "needs_information",
          to_status: "under_review",
          is_internal: false,
        })
      );
    });

    it("rejects response to information request from a non-submitter", async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockCreatorBUser },
        error: null,
      });

      // 1. verifySession
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockCreatorBProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Submission owned by Creator A
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-needs-info-a",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: mockAdminUser.id,
                origin: "external",
                status: "needs_information",
                title: "Creator A Project",
              },
              error: null,
            }),
          }),
        }),
      });

      await expect(
        respondToInformationRequest("sub-needs-info-a", {
          response: "Unauthorized response attempt",
        })
      ).rejects.toThrow();
    });

    it("allows authorized admin or reviewer to assign a reviewer to an unassigned submission", async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockAdminUser },
        error: null,
      });

      // 1. verifySession in canAccessSubmission
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Submission fetch in canAccessSubmission
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "sub-to-assign",
                company_id: companyCrab,
                submitter_id: mockCreatorAUser.id,
                reviewer_id: null,
                origin: "external",
                status: "submitted",
                title: "Unassigned Opportunity",
              },
              error: null,
            }),
          }),
        }),
      });

      // 3. validateAssigneeTenant
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockMemberProfile,
              error: null,
            }),
          }),
        }),
      });

      // 4. Update reviewer_id
      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              select: vi.fn().mockReturnValueOnce({
                single: vi.fn().mockResolvedValueOnce({
                  data: {
                    id: "sub-to-assign",
                    company_id: companyCrab,
                    submitter_id: mockCreatorAUser.id,
                    reviewer_id: mockMemberUser.id,
                    origin: "external",
                    status: "submitted",
                    title: "Unassigned Opportunity",
                  },
                  error: null,
                }),
              }),
            }),
          }),
        }),
      });

      const assigned = await assignSubmissionReviewer("sub-to-assign", mockMemberUser.id);
      expect(assigned.reviewerId).toBe(mockMemberUser.id);
    });
  });
});
