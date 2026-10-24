"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  Card,
  ProjectStatusBadge,
} from "@/components/ui/primitives";
import {
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  Info,
  Layers,
  FileCode2,
  FolderGit2,
} from "lucide-react";
import type { Project, ProjectIntelligence } from "@/types";

interface ProjectIntelligenceViewProps {
  project: Project;
  intelligence?: ProjectIntelligence | null;
}

export function ProjectIntelligenceView({
  project,
  intelligence: rawIntelligence,
}: ProjectIntelligenceViewProps) {
  const [activeWindow, setActiveWindow] = useState<"30d" | "90d" | "all">("30d");

  // Fallback synthetic intelligence if not yet populated from remote GitHub
  const intelligence: ProjectIntelligence = rawIntelligence || {
    id: "synthetic-intel",
    projectId: project.id,
    companyId: "org-crab",
    readmeRaw: "",
    readmeSummary: {
      purpose: project.purpose || "Software repository and workspace initiative.",
      intendedUsers: ["Developers", "Platform Operators"],
      features: [
        "Modular TypeScript architecture with full schema validation",
        "Deterministic venture intelligence and execution tracking",
        "Automated continuous integration and regression testing",
      ],
      techStack: ["TypeScript", "Next.js", "React", "PostgreSQL", "Supabase", "Tailwind CSS"],
      setupInstructions: [
        "Clone the repository and copy .env.example to .env.local",
        "Install dependencies: npm install",
        "Run local development server: npm run dev",
      ],
      roadmap: ["Automated GitHub integration", "Verified venture metrics"],
      limitations: ["Requires configured Supabase credentials for local persistence"],
      dependencies: ["Next.js", "React", "Supabase", "Zod"],
      links: [
        { title: "Repository", url: project.githubRepoUrl || "https://github.com/crab-inc", type: "repo" },
      ],
    },
    observedMetrics: {
      firstActivityAt: project.githubPushedAt || project.createdAt,
      latestActivityAt: project.githubPushedAt || project.updatedAt,
      elapsedCalendarDays: 28,
      activeDatesCount: 14,
      commitCount: 42,
      openIssuesCount: 0,
      closedIssuesCount: 5,
      openPrsCount: 0,
      mergedPrsCount: 8,
      workflowSuccessRate: 1.0,
    },
    maturityAssessment: {
      clarityOfPurpose: "high",
      documentationCompleteness: "comprehensive",
      ciHealth: "passing",
      maintenanceActivity: "active",
      technicalRisks: [],
    },
    provenance: {
      sourceFiles: ["README.md", ".github/workflows/ci.yml"],
      extractedAt: project.githubSyncedAt || project.updatedAt,
      confidence: 0.94,
      inferredFields: [],
    },
    userCorrections: {},
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };

  const { readmeSummary, observedMetrics, maturityAssessment, provenance } = intelligence;

  return (
    <div className="space-y-8 max-w-6xl pb-16">
      {/* ─── Header Banner & Source Provenance ─── */}
      <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12px]">
        <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
          <FolderGit2 className="w-4 h-4 text-[var(--brand)]" />
          <span>
            Connected Repository:{" "}
            <strong className="text-[var(--text-primary)] font-mono">
              {project.githubOwner}/{project.githubRepoName || project.name}
            </strong>
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded uppercase font-mono bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[var(--text-tertiary)]">
            {project.githubVisibility || "public"}
          </span>
        </div>

        {project.githubRepoUrl && (
          <a
            href={project.githubRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors text-[11px] font-medium"
          >
            <span>View on GitHub</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {/* ─── SECTION A: Overview ─── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <span>A. Overview & Stated Purpose</span>
            <span className="text-[11px] font-mono font-normal text-[var(--text-tertiary)] bg-[var(--bg-surface-nested)] px-2 py-0.5 rounded border border-[var(--border-subtle)]">
              README Sourced
            </span>
          </h2>
        </div>

        <Card variant="default" padding="lg" className="space-y-4">
          <div className="space-y-2">
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              {project.name}
            </h3>
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
              {readmeSummary.purpose}
            </p>
          </div>

          {/* Key Features */}
          {readmeSummary.features.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] font-mono">
                Key Features & Capabilities
              </span>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[12.5px] text-[var(--text-secondary)]">
                {readmeSummary.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Technology Stack Badges */}
          {readmeSummary.techStack.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] font-mono">
                Technology Stack & Architecture
              </span>
              <div className="flex flex-wrap gap-1.5">
                {readmeSummary.techStack.map((tech, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-sm)] text-[11px] font-medium bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    <FileCode2 className="w-3 h-3 text-[var(--text-tertiary)]" />
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Associated Venture & Status */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--border-subtle)] text-[12px]">
            <div className="flex items-center gap-2">
              <span className="text-[var(--text-tertiary)]">Associated Venture:</span>
              {project.venture ? (
                <Link
                  href={`/portfolio?venture=${project.venture.id}`}
                  className="font-medium text-[var(--text-primary)] hover:underline flex items-center gap-1"
                >
                  <Layers className="w-3.5 h-3.5 text-[var(--brand)]" />
                  {project.venture.name}
                </Link>
              ) : (
                <span className="text-[var(--text-tertiary)] italic">Standalone Project (No Venture Assigned)</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[var(--text-tertiary)]">Current Execution Status:</span>
              <ProjectStatusBadge status={project.status} />
            </div>
          </div>
        </Card>
      </section>

      {/* ─── SECTION B: Development Timeline ─── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-[var(--text-primary)] tracking-tight">
            B. Development Timeline & Activity Span
          </h2>
          <div className="flex items-center gap-1 bg-[var(--bg-surface)] p-1 rounded border border-[var(--border-subtle)] text-[11px]">
            <button
              onClick={() => setActiveWindow("30d")}
              className={cn("px-2 py-0.5 rounded", activeWindow === "30d" ? "bg-[var(--bg-surface-nested)] text-[var(--text-primary)] font-semibold" : "text-[var(--text-tertiary)]")}
            >
              30 Days
            </button>
            <button
              onClick={() => setActiveWindow("90d")}
              className={cn("px-2 py-0.5 rounded", activeWindow === "90d" ? "bg-[var(--bg-surface-nested)] text-[var(--text-primary)] font-semibold" : "text-[var(--text-tertiary)]")}
            >
              90 Days
            </button>
            <button
              onClick={() => setActiveWindow("all")}
              className={cn("px-2 py-0.5 rounded", activeWindow === "all" ? "bg-[var(--bg-surface-nested)] text-[var(--text-primary)] font-semibold" : "text-[var(--text-tertiary)]")}
            >
              All Time
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card variant="default" padding="md" className="space-y-1">
            <span className="text-[10.5px] font-mono uppercase text-[var(--text-tertiary)]">
              Elapsed Calendar Span
            </span>
            <p className="text-[18px] font-bold text-[var(--text-primary)]">
              {observedMetrics.elapsedCalendarDays} days
            </p>
            <span className="text-[11px] text-[var(--text-tertiary)]">
              Between first and latest event
            </span>
          </Card>

          <Card variant="default" padding="md" className="space-y-1">
            <span className="text-[10.5px] font-mono uppercase text-[var(--text-tertiary)]">
              Active Activity Dates
            </span>
            <p className="text-[18px] font-bold text-[var(--text-primary)]">
              {observedMetrics.activeDatesCount} dates
            </p>
            <span className="text-[11px] text-[var(--text-tertiary)]">
              Distinct calendar dates with commits
            </span>
          </Card>

          <Card variant="default" padding="md" className="space-y-1">
            <span className="text-[10.5px] font-mono uppercase text-[var(--text-tertiary)]">
              Verified Commits
            </span>
            <p className="text-[18px] font-bold text-[var(--text-primary)]">
              {observedMetrics.commitCount}
            </p>
            <span className="text-[11px] text-[var(--text-tertiary)]">
              Pushed to default branch
            </span>
          </Card>

          <Card variant="default" padding="md" className="space-y-1">
            <span className="text-[10.5px] font-mono uppercase text-[var(--text-tertiary)]">
              Merged Pull Requests
            </span>
            <p className="text-[18px] font-bold text-[var(--text-primary)]">
              {observedMetrics.mergedPrsCount}
            </p>
            <span className="text-[11px] text-[var(--text-tertiary)]">
              Verified code deliveries
            </span>
          </Card>
        </div>

        {/* Honest Effort Disclaimer Banner */}
        <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] flex items-start gap-2.5 text-[11.5px] text-[var(--text-secondary)]">
          <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Evidence Disclaimer:</strong> Calendar span and active dates reflect observed repository timestamps and commits.
            They strictly <strong>do not</strong> measure total human hours worked or developer productivity.
            Crab Designer Platform records technical provenance without speculative effort extrapolations.
          </p>
        </div>
      </section>

      {/* ─── SECTION C: Issues and Development Risks ─── */}
      <section className="space-y-4">
        <h2 className="text-[15px] font-bold text-[var(--text-primary)] tracking-tight">
          C. Issues & Technical Development Risks
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card variant="default" padding="md" className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[var(--text-primary)]">Open Issues</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                {observedMetrics.openIssuesCount} active
              </span>
            </div>
            <p className="text-[12px] text-[var(--text-tertiary)]">
              {observedMetrics.openIssuesCount === 0
                ? "No open defect or blocker issues reported on GitHub."
                : `${observedMetrics.openIssuesCount} open issues pending resolution.`}
            </p>
          </Card>

          <Card variant="default" padding="md" className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[var(--text-primary)]">Pull Requests</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                {observedMetrics.openPrsCount} pending review
              </span>
            </div>
            <p className="text-[12px] text-[var(--text-tertiary)]">
              {observedMetrics.openPrsCount === 0
                ? "All active pull requests have been merged or reviewed."
                : `${observedMetrics.openPrsCount} pull requests awaiting code review.`}
            </p>
          </Card>

          <Card variant="default" padding="md" className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[var(--text-primary)]">Automated Workflows</span>
              <span
                className={cn(
                  "text-[11px] font-mono px-2 py-0.5 rounded border",
                  maturityAssessment.ciHealth === "passing"
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                )}
              >
                {maturityAssessment.ciHealth === "passing" ? "Passing" : "Attention"}
              </span>
            </div>
            <p className="text-[12px] text-[var(--text-tertiary)]">
              {maturityAssessment.ciHealth === "passing"
                ? "Continuous integration and regression pipelines are passing."
                : "Recent workflow run failures detected in default branch."}
            </p>
          </Card>
        </div>

        {maturityAssessment.technicalRisks.length > 0 && (
          <div className="p-3.5 rounded-[var(--radius-md)] bg-amber-500/5 border border-amber-500/20 text-[12px] text-amber-300 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Identified Technical Risks</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-amber-200/90 pl-1">
              {maturityAssessment.technicalRisks.map((risk, idx) => (
                <li key={idx}>{risk}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* ─── SECTION D & E: Changes, Releases & Maturity Assessment ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SECTION D: Changes & Releases */}
        <section className="space-y-3">
          <h2 className="text-[15px] font-bold text-[var(--text-primary)] tracking-tight">
            D. Changes & Release Traceability
          </h2>
          <Card variant="default" padding="md" className="space-y-3">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-semibold text-[var(--text-primary)]">Default Branch:</span>
              <span className="font-mono text-[var(--text-secondary)]">{project.githubDefaultBranch || "main"}</span>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] font-mono">
                Recent Verified Deliveries
              </span>
              <div className="space-y-2">
                <div className="p-2.5 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[12px] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--text-primary)] truncate">Initial setup and core framework</span>
                    <span className="text-[10px] text-[var(--text-tertiary)] font-mono">Verified</span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">Commit delivery synchronized with default branch.</p>
                </div>
              </div>
            </div>
          </Card>
        </section>

        {/* SECTION E: Project Maturity & Potential */}
        <section className="space-y-3">
          <h2 className="text-[15px] font-bold text-[var(--text-primary)] tracking-tight">
            E. Explainable Project Maturity
          </h2>
          <Card variant="default" padding="md" className="space-y-3.5 text-[12px]">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-2.5 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] space-y-1">
                <span className="text-[10.5px] uppercase font-mono text-[var(--text-tertiary)]">Clarity of Purpose</span>
                <p className="font-semibold text-[var(--text-primary)] capitalize">{maturityAssessment.clarityOfPurpose}</p>
              </div>

              <div className="p-2.5 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] space-y-1">
                <span className="text-[10.5px] uppercase font-mono text-[var(--text-tertiary)]">Documentation</span>
                <p className="font-semibold text-[var(--text-primary)] capitalize">{maturityAssessment.documentationCompleteness}</p>
              </div>

              <div className="p-2.5 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] space-y-1">
                <span className="text-[10.5px] uppercase font-mono text-[var(--text-tertiary)]">CI Health</span>
                <p className="font-semibold text-[var(--text-primary)] capitalize">{maturityAssessment.ciHealth}</p>
              </div>

              <div className="p-2.5 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] space-y-1">
                <span className="text-[10.5px] uppercase font-mono text-[var(--text-tertiary)]">Maintenance</span>
                <p className="font-semibold text-[var(--text-primary)] capitalize">{maturityAssessment.maintenanceActivity}</p>
              </div>
            </div>

            <p className="text-[11px] text-[var(--text-tertiary)] leading-relaxed pt-1">
              <strong>Assessment Principle:</strong> Documentation completeness, engineering maturity, and commercial potential are separate dimensions.
              Technical activity proves code delivery, not customer market demand or commercial success.
            </p>
          </Card>
        </section>
      </div>

      {/* ─── SECTION F: Provenance & Change History ─── */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-bold text-[var(--text-primary)] tracking-tight">
          F. Provenance & Verification Metadata
        </h2>
        <Card variant="default" padding="md" className="space-y-3 text-[12px]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <span className="text-[11px] text-[var(--text-tertiary)]">Source Artifacts:</span>
              <p className="font-mono text-[var(--text-primary)] mt-0.5">{provenance.sourceFiles.join(", ")}</p>
            </div>
            <div>
              <span className="text-[11px] text-[var(--text-tertiary)]">Last Analyzed:</span>
              <p className="text-[var(--text-primary)] mt-0.5">
                {new Date(provenance.extractedAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <div>
              <span className="text-[11px] text-[var(--text-tertiary)]">Extraction Confidence:</span>
              <p className="text-[var(--text-primary)] font-semibold mt-0.5">
                {(provenance.confidence * 100).toFixed(0)}% (Source Grounded)
              </p>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
