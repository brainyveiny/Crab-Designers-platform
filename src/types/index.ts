/**
 * Crab Designer Platform — Core TypeScript Types
 *
 * These types mirror the database schema and are shared between
 * client components, server actions, and API routes.
 */

// ─── Enums ────────────────────────────────────────────────────────

export type UserRole =
  | "founder"
  | "admin"
  | "manager"
  | "member"
  | "viewer"
  | "collaborator"
  | "creator";
export type AccountStatus = "active" | "invited" | "suspended" | "deactivated";
export type ProjectStatus =
  | "planning"
  | "active"
  | "paused"
  | "completed"
  | "archived";
export type WorkItemType =
  | "task"
  | "milestone"
  | "experiment"
  | "deliverable"
  | "blocker";
export type WorkItemStatus =
  | "todo"
  | "in_progress"
  | "in_review"
  | "done"
  | "blocked"
  | "cancelled";
export type WorkItemPriority = "urgent" | "high" | "medium" | "low";
export type EntryType =
  | "note"
  | "update"
  | "research"
  | "decision"
  | "meeting"
  | "change";
export type Visibility = "private" | "project" | "company";
export type CycleStatus = "planning" | "active" | "review" | "complete";
export type MetricCategory = "reach" | "engagement" | "adoption" | "business";
export type MetricFreshness = "fresh" | "stale" | "unavailable";
export type IntegrationProvider = "github" | "gdrive" | "manual";
export type IntegrationStatus = "connected" | "error" | "revoked" | "pending";
export type ProjectSection =
  | "overview"
  | "intelligence"
  | "graph"
  | "work"
  | "updates"
  | "notes"
  | "research"
  | "decisions"
  | "documents"
  | "roadmap"
  | "metrics"
  | "history";

// ─── Core Entities ────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: UserRole;
  status: AccountStatus;
  timezone: string;
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  theme: "dark" | "light" | "system";
  reduceTransparency: boolean;
  reduceMotion: boolean;
  sidebarCollapsed: boolean;
  defaultVisibility: Visibility;
  notificationsEnabled: boolean;
}

export type VentureStatus =
  | "discovery"
  | "validation"
  | "building"
  | "scaling"
  | "paused"
  | "spun_off"
  | "archived";

export type VentureRole = "lead" | "contributor" | "viewer";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface Invitation {
  id: string;
  companyId: string;
  email: string;
  role: UserRole;
  invitedBy: string;
  token: string;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
}

export interface CompanyObjective {
  id: string;
  companyId: string;
  title: string;
  description: string;
  timeHorizon: string;
  status: "draft" | "active" | "achieved" | "paused" | "cancelled";
  priority?: "critical" | "high" | "medium" | "low";
  targetMetric: string | null;
  currentMetricValue: string | null;
  ownerId: string | null;
  owner?: User;
  createdAt: string;
  updatedAt: string;
}

export type VentureOrigin = "internal" | "creator";

export interface Venture {
  id: string;
  companyId: string;
  name: string;
  slug: string;
  description: string;
  status: VentureStatus;
  origin: VentureOrigin;
  sourceSubmissionId?: string | null;
  objectiveId?: string | null;
  leadId: string;
  lead?: User;
  members?: VentureMember[];
  projectCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface VentureMember {
  ventureId: string;
  userId: string;
  role: VentureRole;
  joinedAt: string;
  user?: User;
}

export interface Division {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  owner?: User;
  projectCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  purpose: string;
  divisionId: string | null;
  division?: Division;
  ventureId?: string | null;
  venture?: Venture;
  ownerId: string;
  owner?: User;
  members?: ProjectMember[];
  status: ProjectStatus;
  currentCycleId: string | null;
  currentCycle?: Cycle;
  enabledSections: ProjectSection[];
  visibility: Visibility;
  color: string;
  icon: string;
  // GitHub Portfolio Intelligence
  githubRepoId?: number | null;
  githubOwner?: string | null;
  githubRepoName?: string | null;
  githubRepoUrl?: string | null;
  githubDefaultBranch?: string;
  githubVisibility?: "public" | "private" | "internal";
  githubPushedAt?: string | null;
  githubSyncedAt?: string | null;
  githubSyncStatus?: "pending" | "connected" | "syncing" | "error" | "revoked";
  githubSyncError?: string | null;
  latestCommitSha?: string | null;
  latestCommitMessage?: string | null;
  latestCommitAuthor?: string | null;
  latestCommitDate?: string | null;
  intelligence?: ProjectIntelligence | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReadmeSummary {
  purpose: string;
  intendedUsers: string[];
  features: string[];
  techStack: string[];
  setupInstructions: string[];
  roadmap: string[];
  limitations: string[];
  dependencies: string[];
  links: Array<{ title: string; url: string; type: "demo" | "doc" | "deployment" | "repo" }>;
}

export interface ObservedMetrics {
  firstActivityAt: string | null;
  latestActivityAt: string | null;
  elapsedCalendarDays: number;
  activeDatesCount: number;
  commitCount: number;
  openIssuesCount: number;
  closedIssuesCount: number;
  openPrsCount: number;
  mergedPrsCount: number;
  workflowSuccessRate: number | null;
}

export interface MaturityAssessment {
  clarityOfPurpose: "high" | "moderate" | "low" | "unknown";
  documentationCompleteness: "comprehensive" | "adequate" | "minimal" | "missing";
  ciHealth: "passing" | "failing" | "unconfigured";
  maintenanceActivity: "active" | "slow" | "dormant";
  technicalRisks: string[];
}

export interface IntelligenceProvenance {
  sourceFiles: string[];
  extractedAt: string;
  confidence: number;
  inferredFields: string[];
}

export interface ProjectIntelligence {
  id: string;
  projectId: string;
  companyId: string;
  readmeRaw: string | null;
  readmeSummary: ReadmeSummary;
  observedMetrics: ObservedMetrics;
  maturityAssessment: MaturityAssessment;
  provenance: IntelligenceProvenance;
  userCorrections: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface GithubAccountConnection {
  id: string;
  companyId: string;
  userId: string;
  githubUserId: number;
  githubUsername: string;
  avatarUrl: string | null;
  scopes: string[];
  status: "active" | "revoked" | "expired";
  createdAt: string;
  updatedAt: string;
}

export interface DiscoveredRepository {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  ownerAvatarUrl: string;
  description: string | null;
  url: string;
  defaultBranch: string;
  isPrivate: boolean;
  isArchived?: boolean;
  pushedAt: string | null;
  updatedAt: string | null;
  importedProjectId?: string | null;
  syncStatus?:
    | "not_connected"
    | "awaiting_authorization"
    | "connected"
    | "syncing"
    | "healthy"
    | "stale"
    | "permission_lost"
    | "error"
    | "pending"
    | "not_imported";
  latestCommitSha?: string | null;
  latestCommitMessage?: string | null;
  latestCommitAuthor?: string | null;
  latestCommitDate?: string | null;
  openPrCount?: number;
  latestCiStatus?: "passing" | "failing" | "pending" | "not_configured" | null;
  lastSyncedAt?: string | null;
}

export interface GithubCommit {
  id: string;
  companyId: string;
  repositoryMappingId: string;
  projectId: string | null;
  githubRepoId: number | null;
  sha: string;
  message: string;
  authorName: string | null;
  authorEmail: string | null;
  authorLogin: string | null;
  authorAvatarUrl: string | null;
  committerName: string | null;
  committerEmail: string | null;
  committerLogin: string | null;
  authoredAt: string;
  committedAt: string;
  htmlUrl: string | null;
  additions: number;
  deletions: number;
  changedFiles: string[];
  rawMetadata?: Record<string, unknown>;
  createdAt: string;
}

export interface GithubRepositoryMapping {
  id: string;
  companyId: string;
  ventureId: string;
  projectId: string | null;
  repositoryOwner: string;
  repositoryName: string;
  githubRepoId: number | null;
  status: "active" | "paused" | "revoked";
  autoMilestoneRules: {
    autoCloseMilestones: boolean;
  };
  lastKnownCommitAt?: string | null;
  lastKnownCommitSha?: string | null;
  lastKnownCommitMessage?: string | null;
  lastKnownCommitAuthor?: string | null;
  lastSuccessfulSyncAt?: string | null;
  lastAttemptedSyncAt?: string | null;
  syncStatus?: "idle" | "syncing" | "healthy" | "error" | "revoked";
  syncError?: string | null;
  backfillStatus?: "pending" | "in_progress" | "completed" | "failed";
  backfillProgress?: { page: number; totalCommits: number };
  totalCommitsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMember {
  userId: string;
  user?: User;
  projectId: string;
  role: "owner" | "manager" | "contributor" | "viewer";
  joinedAt: string;
}

export interface WorkItem {
  id: string;
  projectId: string;
  project?: Project;
  type: WorkItemType;
  title: string;
  description: string;
  ownerId: string | null;
  owner?: User;
  status: WorkItemStatus;
  priority: WorkItemPriority;
  dueDate: string | null;
  cycleId: string | null;
  dependencyIds: string[];
  entryIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Entry {
  id: string;
  projectId: string | null;
  project?: Project;
  authorId: string;
  author?: User;
  type: EntryType;
  title: string;
  content: string; // Stored as rich text (Tiptap JSON serialized to string)
  visibility: Visibility;
  publishedAt: string | null;
  relatedWorkItemIds: string[];
  versionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityEvent {
  id: string;
  eventType: string;
  actorId: string | null;
  actor?: User;
  source: "app" | "integration";
  integrationId: string | null;
  projectId: string | null;
  project?: Project;
  entityType: string;
  entityId: string;
  timestamp: string;
  metadata: Record<string, unknown>;
  visibility: Visibility;
  sourceLink: string | null;
}

export interface Cycle {
  id: string;
  projectId: string;
  name: string;
  startDate: string;
  endDate: string;
  objectives: string[];
  status: CycleStatus;
  lessons: string;
  decisions: string[];
  nextPriorities: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Metric {
  id: string;
  projectId: string;
  name: string;
  definition: string;
  category: MetricCategory;
  unit: string;
  value: number | null;
  formattedValue: string | null;
  target: number | null;
  period: string;
  source: string;
  sourceLink: string | null;
  lastUpdatedAt: string | null;
  freshness: MetricFreshness;
  visibility: Visibility;
  createdAt: string;
  updatedAt: string;
}

export interface Integration {
  id: string;
  ownerId: string;
  projectId: string | null;
  provider: IntegrationProvider;
  status: IntegrationStatus;
  scopes: string[];
  connectedAt: string | null;
  lastSyncAt: string | null;
  revokedAt: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actor?: User;
  action: string;
  entityType: string;
  entityId: string;
  beforeState: Record<string, unknown> | null;
  afterState: Record<string, unknown> | null;
  timestamp: string;
  ipAddress: string | null;
}

// ─── UI / View Types ──────────────────────────────────────────────

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: string;
  badge?: number;
}

export interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon?: string;
  href?: string;
  action?: () => void;
  category: string;
  keywords?: string[];
}

export interface ProjectHealth {
  projectId: string;
  overallStatus: "on-track" | "at-risk" | "blocked" | "unknown";
  blockedItems: number;
  overdueItems: number;
  activeItems: number;
  completedThisCycle: number;
  lastActivityAt: string | null;
  evidence: string[];
}

export interface DashboardSummary {
  projectsNeedingAttention: Project[];
  blockedItems: WorkItem[];
  upcomingMilestones: WorkItem[];
  recentDecisions: Entry[];
  pendingReviews: WorkItem[];
  activeProjects: number;
  totalMembers: number;
}

export interface PulseAttentionItems {
  overdueMilestones: WorkItem[];
  blockers: WorkItem[];
  pendingDecisions: Entry[];
  integrationFailures: Array<{ service: string; reason: string; timestamp: string }>;
}

export interface CompanyPulseData {
  organizationName: string;
  timeContext: {
    formattedDate: string;
    timezone: string;
    evaluatedAt: string;
  };
  strategicPriorities: CompanyObjective[];
  ventures: Venture[];
  activeProjects: Project[];
  projectHealthMap: Record<string, ProjectHealth>;
  attentionRequired: PulseAttentionItems;
  recentActivity: ActivityEvent[];
  dataFreshness: {
    internalDbStatus: "live" | "degraded";
    lastDbSync: string;
    engineeringSync: {
      provider: "github";
      status: "pending_setup" | "connected" | "error";
      lastSyncAt: string | null;
      message: string;
      documentationUrl: string;
    };
  };
  portfolioIntelligence?: {
    connectedRepositoriesCount: number;
    importedProjectsCount: number;
    activeSyncCount: number;
    staleSyncCount: number;
    errorSyncCount: number;
    totalObservedCommits: number;
    failingWorkflowsCount: number;
  };
  metrics: Metric[];
}

// ─── Submissions & Opportunity Intake Domain ──────────────────────

export type SubmissionOrigin = "internal" | "external";

export type SubmissionStatus =
  | "submitted"
  | "under_review"
  | "needs_information"
  | "accepted"
  | "rejected"
  | "deferred"
  | "withdrawn";

export const SUPPORT_CATEGORIES = [
  "funding",
  "technical",
  "design",
  "distribution",
  "advisory",
  "legal",
  "operations",
] as const;

export type SubmissionSupportCategory = (typeof SUPPORT_CATEGORIES)[number];

export type SubmissionReviewAction =
  | "submit"
  | "start_review"
  | "request_information"
  | "respond_information"
  | "internal_note"
  | "accept"
  | "reject"
  | "defer"
  | "withdraw"
  | "convert";

export interface Submission {
  id: string;
  companyId: string;
  origin: SubmissionOrigin;
  submitterId: string;
  submitter?: User;
  title: string;
  description: string;
  problem: string;
  solution: string;
  requestedSupport: SubmissionSupportCategory[];
  status: SubmissionStatus;
  reviewerId: string | null;
  reviewer?: User;
  decisionRationale: string | null;
  decisionDate: string | null;
  convertedEntityType: "project" | "venture" | null;
  convertedEntityId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubmissionReview {
  id: string;
  submissionId: string;
  companyId: string;
  actorId: string;
  actor?: User;
  action: SubmissionReviewAction;
  fromStatus: string;
  toStatus: string;
  rationale: string | null;
  isInternal: boolean;
  createdAt: string;
}

// ─── Unified Project Event Graph Domain ────────────────────────────

export type ProjectEventType =
  | "engineering_commit"
  | "engineering_pr_opened"
  | "engineering_pr_reviewed"
  | "engineering_pr_merged"
  | "engineering_pr_closed"
  | "engineering_issue_opened"
  | "engineering_issue_closed"
  | "engineering_release"
  | "engineering_workflow_started"
  | "engineering_workflow_completed"
  | "engineering_workflow_failed"
  | "engineering_synced"
  | "commit_recorded"
  | "pr_opened"
  | "pr_reviewed"
  | "pr_merged"
  | "pr_closed"
  | "workflow_completed"
  | "workflow_failed"
  | "release_published"
  | "concept_proposed"
  | "task_created"
  | "task_assigned"
  | "task_status_changed"
  | "task_blocked"
  | "task_unblocked"
  | "decision_proposed"
  | "decision_approved"
  | "decision_reversed"
  | "decision_rejected"
  | "decision_revised"
  | "requirement_created"
  | "requirement_changed"
  | "review_requested"
  | "work_accepted"
  | "work_rejected"
  | "risk_identified"
  | "risk_escalated"
  | "risk_resolved"
  | "member_added"
  | "member_removed"
  | "dispute_recorded"
  | "comment_recorded";

export type EventActorType =
  | "authenticated_user"
  | "github_identity"
  | "integration"
  | "system";

export type EventSourceSystem = "crab" | "github" | "system";

export type EventRelationshipType =
  | "caused_by"
  | "responds_to"
  | "implements"
  | "verifies"
  | "supersedes"
  | "blocks"
  | "unblocks"
  | "references"
  | "approves"
  | "rejects"
  | "resolves"
  | "disputes";

export type EventRelationshipConfidence =
  | "confirmed_external"
  | "confirmed_native"
  | "manual"
  | "inferred";

export interface ProjectEventEvidence {
  title: string;
  url?: string;
  type: "github_commit" | "github_pr" | "github_issue" | "github_action" | "crab_task" | "crab_decision" | "crab_submission";
  id?: string;
}

export interface ProjectEvent {
  id: string;
  companyId: string;
  projectId: string;
  eventType: ProjectEventType;
  schemaVersion: number;
  actorType: EventActorType;
  actorId: string | null;
  actorName: string;
  occurredAt: string;
  recordedAt: string;
  sourceSystem: EventSourceSystem;
  externalEventId: string | null;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  correlationId: string | null;
  title: string;
  summary: string;
  structuredDetails: Record<string, unknown>;
  evidenceReferences: ProjectEventEvidence[];
  idempotencyKey: string | null;
  createdAt: string;
}

export interface ProjectEventEdge {
  id: string;
  companyId: string;
  projectId: string;
  sourceEventId: string;
  targetEventId: string;
  relationshipType: EventRelationshipType;
  confidence: EventRelationshipConfidence;
  rationale?: string | null;
  createdAt: string;
}

export interface ProjectWorkflowGraph {
  nodes: ProjectEvent[];
  edges: ProjectEventEdge[];
  totalEventCount: number;
  sources: {
    crab: number;
    github: number;
  };
}

export interface ProjectEventFilter {
  actor?: string;
  sourceSystem?: EventSourceSystem | "all";
  eventType?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}
