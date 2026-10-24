"use client";

import { useState, useMemo } from "react";
import { cn, relativeTime, shortDate } from "@/lib/utils";
import {
  GitCommit,
  GitPullRequest,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  Target,
  Clock,
  Search,
  Shield,
  ExternalLink,
  ChevronRight,
  GitBranch,
  Layers,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Button, EmptyState } from "@/components/ui/primitives";
import { disputeProjectEventAction, getEventCausalChainAction } from "@/app/projects/actions";
import type {
  ProjectEvent,
  ProjectWorkflowGraph,
  ProjectEventType,
  EventSourceSystem,
} from "@/types";

interface ProjectEventGraphProps {
  projectId: string;
  initialGraph: ProjectWorkflowGraph;
  currentUserId?: string;
}

export function ProjectEventGraph({
  projectId,
  initialGraph,
}: ProjectEventGraphProps) {
  const [graph] = useState<ProjectWorkflowGraph>(initialGraph);
  const [viewMode, setViewMode] = useState<"timeline" | "graph">("timeline");
  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | "crab" | "github">("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  // Causal trace state
  const [causalLoading, setCausalLoading] = useState(false);
  const [causalChain, setCausalChain] = useState<{
    precursors: ProjectEvent[];
    successors: ProjectEvent[];
  } | null>(null);

  // Dispute modal state
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [suggestedCorrection, setSuggestedCorrection] = useState("");
  const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);
  const [disputeFeedback, setDisputeFeedback] = useState<string | null>(null);

  // Filtered nodes
  const filteredEvents = useMemo(() => {
    return graph.nodes.filter((node) => {
      // Source filter
      if (sourceFilter !== "all" && node.sourceSystem !== sourceFilter) {
        return false;
      }
      // Type filter
      if (typeFilter !== "all") {
        if (typeFilter === "github" && node.sourceSystem !== "github") return false;
        if (typeFilter === "tasks" && !node.eventType.includes("task")) return false;
        if (typeFilter === "decisions" && !node.eventType.includes("decision")) return false;
        if (typeFilter === "disputes" && node.eventType !== "dispute_recorded") return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = node.title.toLowerCase().includes(q);
        const summaryMatch = node.summary.toLowerCase().includes(q);
        const actorMatch = node.actorName.toLowerCase().includes(q);
        return titleMatch || summaryMatch || actorMatch;
      }
      return true;
    });
  }, [graph.nodes, sourceFilter, typeFilter, searchQuery]);

  const selectedEvent = useMemo(() => {
    if (!selectedEventId) return null;
    return graph.nodes.find((n) => n.id === selectedEventId) || null;
  }, [graph.nodes, selectedEventId]);

  // Handle selecting an event and fetching its causal chain
  const handleSelectEvent = async (event: ProjectEvent) => {
    setSelectedEventId(event.id);
    setCausalLoading(true);
    setCausalChain(null);
    try {
      const res = await getEventCausalChainAction(projectId, event.id);
      if (res.success && res.data) {
        setCausalChain(res.data);
      }
    } catch (e) {
      console.error("Failed to load causal chain:", e);
    } finally {
      setCausalLoading(false);
    }
  };

  // Submit dispute handler
  const handleFileDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent || !disputeReason.trim()) return;

    setIsSubmittingDispute(true);
    setDisputeFeedback(null);
    try {
      const res = await disputeProjectEventAction({
        projectId,
        targetEventId: selectedEvent.id,
        disputeReason: disputeReason.trim(),
        suggestedCorrection: suggestedCorrection.trim() || undefined,
      });

      if (res.success) {
        setDisputeFeedback("Dispute appended to immutable ledger successfully.");
        setDisputeReason("");
        setSuggestedCorrection("");
        setTimeout(() => {
          setShowDisputeModal(false);
          setDisputeFeedback(null);
        }, 1200);
      } else {
        setDisputeFeedback(`Error: ${res.error || "Failed to file dispute"}`);
      }
    } catch (err: unknown) {
      setDisputeFeedback(err instanceof Error ? err.message : "Error filing dispute");
    } finally {
      setIsSubmittingDispute(false);
    }
  };

  // Helper for event icons and styling
  const getEventVisuals = (eventType: ProjectEventType, source: EventSourceSystem) => {
    if (eventType === "dispute_recorded") {
      return {
        icon: AlertTriangle,
        color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
        label: "Dispute Filed",
      };
    }
    if (source === "github") {
      if (eventType === "commit_recorded") {
        return {
          icon: GitCommit,
          color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
          label: "Commit Recorded",
        };
      }
      if (eventType === "pr_merged" || eventType === "pr_opened" || eventType === "pr_reviewed") {
        return {
          icon: GitPullRequest,
          color: "text-purple-400 bg-purple-500/10 border-purple-500/20",
          label: eventType === "pr_merged" ? "PR Merged" : "PR Activity",
        };
      }
      if (eventType === "workflow_completed") {
        return {
          icon: CheckCircle2,
          color: "text-teal-400 bg-teal-500/10 border-teal-500/20",
          label: "Workflow Passed",
        };
      }
      if (eventType === "workflow_failed") {
        return {
          icon: XCircle,
          color: "text-rose-400 bg-rose-500/10 border-rose-500/20",
          label: "Workflow Failed",
        };
      }
      return {
        icon: GitBranch,
        color: "text-blue-400 bg-blue-500/10 border-blue-500/20",
        label: "GitHub Sync",
      };
    }

    if (eventType.includes("decision")) {
      return {
        icon: Target,
        color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
        label: "Decision",
      };
    }
    if (eventType.includes("task")) {
      return {
        icon: CheckCircle2,
        color: "text-sky-400 bg-sky-500/10 border-sky-500/20",
        label: "Task Event",
      };
    }

    return {
      icon: FileText,
      color: "text-slate-400 bg-slate-500/10 border-slate-500/20",
      label: "Project Event",
    };
  };

  return (
    <div className="space-y-6">
      {/* ─── Top Stats & Immutability Guarantee Banner ─── */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[var(--text-tertiary)] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-400" /> Total Ledger Events
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {graph.totalEventCount}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">
            Append-only audit trail
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[var(--text-tertiary)] flex items-center gap-1.5">
            <GitCommit className="w-3.5 h-3.5 text-emerald-400" /> GitHub Evidence
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-400">
            {graph.sources.github}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">
            Read-only verified webhooks
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[var(--text-tertiary)] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" /> Crab Native Events
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-400">
            {graph.sources.crab}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">
            Decisions, tasks & concepts
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[var(--text-tertiary)] flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-amber-400" /> Immutability Guarantee
          </div>
          <div className="mt-2 text-sm font-semibold text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" /> Strictly Non-Mutating
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)] leading-tight">
            No overwrites or deletions. Disputed items create new audit records.
          </div>
        </div>
      </div>

      {/* ─── Filter & View Switcher Bar ─── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
            <input
              type="text"
              placeholder="Search event title, author, or details..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-lg text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:border-[var(--brand)]"
            />
          </div>

          {/* Source Filter */}
          <div className="flex items-center rounded-lg border border-[var(--border-subtle)] p-0.5 bg-[var(--bg-base)] text-xs">
            <button
              onClick={() => setSourceFilter("all")}
              className={cn(
                "px-2.5 py-1 rounded font-medium transition-colors",
                sourceFilter === "all"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
              )}
            >
              All
            </button>
            <button
              onClick={() => setSourceFilter("github")}
              className={cn(
                "px-2.5 py-1 rounded font-medium transition-colors",
                sourceFilter === "github"
                  ? "bg-[var(--bg-surface)] text-emerald-400 shadow-sm"
                  : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
              )}
            >
              GitHub
            </button>
            <button
              onClick={() => setSourceFilter("crab")}
              className={cn(
                "px-2.5 py-1 rounded font-medium transition-colors",
                sourceFilter === "crab"
                  ? "bg-[var(--bg-surface)] text-purple-400 shadow-sm"
                  : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
              )}
            >
              Crab
            </button>
          </div>

          {/* Type filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-[var(--text-secondary)] focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="tasks">Tasks & Work</option>
            <option value="decisions">Decisions</option>
            <option value="github">GitHub Events</option>
            <option value="disputes">Disputes</option>
          </select>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 self-end sm:self-center">
          <div className="flex items-center rounded-lg border border-[var(--border-subtle)] p-0.5 bg-[var(--bg-base)] text-xs">
            <button
              onClick={() => setViewMode("timeline")}
              className={cn(
                "px-3 py-1 rounded flex items-center gap-1.5 font-medium transition-colors",
                viewMode === "timeline"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
              )}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Timeline</span>
            </button>
            <button
              onClick={() => setViewMode("graph")}
              className={cn(
                "px-3 py-1 rounded flex items-center gap-1.5 font-medium transition-colors",
                viewMode === "graph"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
              )}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Workflow Graph</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── Main Content Area: Timeline vs Workflow Graph ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Cols: Timeline / Graph */}
        <div className="lg:col-span-2 space-y-4">
          {filteredEvents.length === 0 ? (
            <div className="p-12 text-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <EmptyState
                icon={<Clock className="w-8 h-8 text-[var(--text-tertiary)]" />}
                title="No Events Found"
                description="No matching project events match your search or filter criteria."
              />
            </div>
          ) : viewMode === "timeline" ? (
            /* ─── Chronological Timeline Stream ─── */
            <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-[var(--border-subtle)]">
              {filteredEvents.map((event) => {
                const visual = getEventVisuals(event.eventType, event.sourceSystem);
                const IconComponent = visual.icon;
                const isSelected = selectedEventId === event.id;

                return (
                  <div
                    key={event.id}
                    onClick={() => handleSelectEvent(event)}
                    className={cn(
                      "relative group p-4 rounded-xl border transition-all cursor-pointer",
                      isSelected
                        ? "border-[var(--brand)] bg-[var(--brand)]/5 shadow-md shadow-[var(--brand)]/10"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]/80"
                    )}
                  >
                    {/* Node Dot on Timeline */}
                    <div
                      className={cn(
                        "absolute -left-[27px] top-4 w-4 h-4 rounded-full border-2 border-[var(--bg-base)] flex items-center justify-center transition-transform group-hover:scale-110",
                        visual.color
                      )}
                    />

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={cn(
                            "w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5",
                            visual.color
                          )}
                        >
                          <IconComponent className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                              {event.title}
                            </span>
                            <span
                              className={cn(
                                "text-[10px] px-1.5 py-0.5 rounded font-mono border",
                                event.sourceSystem === "github"
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                  : "bg-purple-500/10 text-purple-400 border-purple-500/20"
                              )}
                            >
                              {event.sourceSystem.toUpperCase()}
                            </span>
                            {event.eventType === "dispute_recorded" && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                DISPUTE
                              </span>
                            )}
                          </div>
                          {event.summary && (
                            <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2">
                              {event.summary}
                            </p>
                          )}
                          <div className="mt-2 flex items-center gap-3 text-[11px] text-[var(--text-tertiary)]">
                            <span>by {event.actorName}</span>
                            <span>•</span>
                            <span>{relativeTime(event.occurredAt)}</span>
                            {event.evidenceReferences.length > 0 && (
                              <>
                                <span>•</span>
                                <span className="flex items-center gap-1 text-[var(--brand)]">
                                  <ExternalLink className="w-3 h-3" />
                                  {event.evidenceReferences.length} Evidence Links
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <ChevronRight className="w-4 h-4 text-[var(--text-tertiary)] shrink-0 self-center opacity-60 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* ─── Node & Edge Workflow Graph View ─── */
            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] min-h-[500px]">
              <div className="mb-4 flex items-center justify-between text-xs text-[var(--text-secondary)] border-b border-[var(--border-subtle)] pb-3">
                <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <GitBranch className="w-4 h-4 text-indigo-400" />
                  Causal Workflow Graph Topology
                </span>
                <span className="text-[11px] text-[var(--text-tertiary)]">
                  {graph.edges.length} directed causal edges
                </span>
              </div>

              {/* Edge legend with Relationship Types & Confidence Tiers */}
              <div className="mb-4 p-3 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  <span className="text-[var(--text-tertiary)] font-semibold uppercase tracking-wider text-[9px] mr-1">Types:</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                    implements
                  </span>
                  <span className="px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 font-mono">
                    verifies
                  </span>
                  <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-mono">
                    supersedes
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
                    disputes
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[10px] pt-1.5 border-t border-[var(--border-subtle)]/60">
                  <span className="text-[var(--text-tertiary)] font-semibold uppercase tracking-wider text-[9px] mr-1">Verification:</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-2.5 h-2.5" /> Confirmed Native / External
                  </span>
                  <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30">
                    Manual Link
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/40 border-dashed flex items-center gap-1 font-semibold">
                    <AlertTriangle className="w-2.5 h-2.5" /> Inferred (Hypothesis — Never Audit Fact)
                  </span>
                </div>

                <p className="text-[10px] text-[var(--text-tertiary)] leading-tight pt-0.5">
                  <strong>Auditing Rule:</strong> Only cryptographically confirmed webhook events or native platform actions are treated as fact. Inferred relationships represent heuristic suggestions and never auto-close tasks.
                </p>
              </div>

              {/* Node cards layout */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredEvents.map((event) => {
                  const visual = getEventVisuals(event.eventType, event.sourceSystem);
                  const Icon = visual.icon;
                  const isSelected = selectedEventId === event.id;

                  // Find outgoing and incoming edge count
                  const incomingCount = graph.edges.filter((e) => e.targetEventId === event.id).length;
                  const outgoingCount = graph.edges.filter((e) => e.sourceEventId === event.id).length;

                  return (
                    <div
                      key={event.id}
                      onClick={() => handleSelectEvent(event)}
                      className={cn(
                        "p-3.5 rounded-lg border text-left transition-all cursor-pointer relative",
                        isSelected
                          ? "border-[var(--brand)] bg-[var(--brand)]/10 ring-1 ring-[var(--brand)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-base)] hover:border-[var(--border-strong)]"
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <div
                          className={cn(
                            "w-6 h-6 rounded flex items-center justify-center shrink-0 text-xs border",
                            visual.color
                          )}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {event.title}
                          </div>
                          <div className="mt-0.5 text-[10px] text-[var(--text-tertiary)] flex items-center gap-1.5">
                            <span>{event.actorName}</span>
                            <span>•</span>
                            <span>{shortDate(event.occurredAt)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[10px] text-[var(--text-tertiary)]">
                        <span className="font-mono">{event.eventType}</span>
                        <div className="flex items-center gap-2">
                          {incomingCount > 0 && (
                            <span className="text-teal-400" title="Incoming causal edges">
                              ← {incomingCount}
                            </span>
                          )}
                          {outgoingCount > 0 && (
                            <span className="text-purple-400" title="Outgoing causal edges">
                              → {outgoingCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Event Detail Inspector & Causal Trace */}
        <div className="space-y-4">
          {selectedEvent ? (
            <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-5 sticky top-4">
              {/* Header */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "text-[10px] px-2 py-0.5 rounded font-mono uppercase font-semibold border",
                      selectedEvent.sourceSystem === "github"
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        : "bg-purple-500/10 text-purple-400 border-purple-500/20"
                    )}
                  >
                    {selectedEvent.sourceSystem} evidence
                  </span>
                  <span className="text-[11px] text-[var(--text-tertiary)] font-mono">
                    v{selectedEvent.schemaVersion}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                  {selectedEvent.title}
                </h3>
                {selectedEvent.summary && (
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {selectedEvent.summary}
                  </p>
                )}
              </div>

              {/* Provenance Metadata Table */}
              <div className="text-xs space-y-2 border-t border-b border-[var(--border-subtle)] py-3">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-tertiary)]">Actor</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {selectedEvent.actorName} ({selectedEvent.actorType})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-tertiary)]">Occurred</span>
                  <span className="text-[var(--text-secondary)]">
                    {shortDate(selectedEvent.occurredAt)} ({relativeTime(selectedEvent.occurredAt)})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-tertiary)]">Recorded (Server)</span>
                  <span className="text-[var(--text-secondary)]">
                    {shortDate(selectedEvent.recordedAt)}
                  </span>
                </div>
                {selectedEvent.externalEventId && (
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-tertiary)]">External ID</span>
                    <span className="font-mono text-[10px] text-[var(--text-secondary)] truncate max-w-[160px]">
                      {selectedEvent.externalEventId}
                    </span>
                  </div>
                )}
                {selectedEvent.idempotencyKey && (
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-tertiary)]">Idempotency Key</span>
                    <span className="font-mono text-[10px] text-[var(--text-secondary)] truncate max-w-[160px]">
                      {selectedEvent.idempotencyKey}
                    </span>
                  </div>
                )}
              </div>

              {/* Evidence References */}
              {selectedEvent.evidenceReferences.length > 0 && (
                <div>
                  <div className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-2">
                    Verified Evidence
                  </div>
                  <div className="space-y-1.5">
                    {selectedEvent.evidenceReferences.map((ref, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-base)] text-xs flex items-center justify-between gap-2"
                      >
                        <div className="truncate min-w-0">
                          <div className="font-medium text-[var(--text-primary)] truncate">
                            {ref.title}
                          </div>
                          <div className="text-[10px] text-[var(--text-tertiary)] font-mono">
                            {ref.type}
                          </div>
                        </div>
                        {ref.url && (
                          <a
                            href={ref.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-[var(--brand)] hover:opacity-80 transition-opacity"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Causal Chain (Precursors & Successors) */}
              <div>
                <div className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-2 flex items-center justify-between">
                  <span>Causal Relationships</span>
                  {causalLoading && <RefreshCw className="w-3 h-3 animate-spin text-[var(--brand)]" />}
                </div>

                {causalChain ? (
                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="text-[10px] font-semibold text-teal-400 mb-1">
                        ← Precursors (Caused or motivated this event)
                      </div>
                      {causalChain.precursors.length === 0 ? (
                        <div className="text-[11px] text-[var(--text-tertiary)] italic">
                          No confirmed precursors
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {causalChain.precursors.map((p) => {
                            const edge = graph.edges.find(
                              (e) => (e.sourceEventId === p.id && e.targetEventId === selectedEvent.id) ||
                                     (e.targetEventId === p.id && e.sourceEventId === selectedEvent.id)
                            );
                            const isInferred = edge?.confidence === "inferred";
                            return (
                              <button
                                key={p.id}
                                onClick={() => handleSelectEvent(p)}
                                className={cn(
                                  "w-full text-left p-1.5 rounded text-[11px] truncate border flex items-center justify-between gap-1.5 transition-colors",
                                  isInferred
                                    ? "bg-amber-500/5 hover:bg-amber-500/10 border-amber-500/30 text-amber-300"
                                    : "bg-[var(--bg-base)] hover:bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]"
                                )}
                              >
                                <span className="truncate">{p.title}</span>
                                {edge && (
                                  <span
                                    className={cn(
                                      "shrink-0 text-[9px] px-1.5 py-0.2 rounded font-mono border",
                                      isInferred
                                        ? "bg-amber-500/10 text-amber-400 border-amber-500/30 border-dashed font-semibold"
                                        : "bg-teal-500/10 text-teal-400 border-teal-500/20"
                                    )}
                                  >
                                    {isInferred ? "⚠️ Inferred" : edge.confidence.replace("_", " ")}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="text-[10px] font-semibold text-purple-400 mb-1">
                        → Successors (Resulted from this event)
                      </div>
                      {causalChain.successors.length === 0 ? (
                        <div className="text-[11px] text-[var(--text-tertiary)] italic">
                          No recorded successors
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {causalChain.successors.map((s) => {
                            const edge = graph.edges.find(
                              (e) => (e.sourceEventId === selectedEvent.id && e.targetEventId === s.id) ||
                                     (e.targetEventId === selectedEvent.id && e.sourceEventId === s.id)
                            );
                            const isInferred = edge?.confidence === "inferred";
                            return (
                              <button
                                key={s.id}
                                onClick={() => handleSelectEvent(s)}
                                className={cn(
                                  "w-full text-left p-1.5 rounded text-[11px] truncate border flex items-center justify-between gap-1.5 transition-colors",
                                  isInferred
                                    ? "bg-amber-500/5 hover:bg-amber-500/10 border-amber-500/30 text-amber-300"
                                    : "bg-[var(--bg-base)] hover:bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]"
                                )}
                              >
                                <span className="truncate">{s.title}</span>
                                {edge && (
                                  <span
                                    className={cn(
                                      "shrink-0 text-[9px] px-1.5 py-0.2 rounded font-mono border",
                                      isInferred
                                        ? "bg-amber-500/10 text-amber-400 border-amber-500/30 border-dashed font-semibold"
                                        : "bg-purple-500/10 text-purple-400 border-purple-500/20"
                                    )}
                                  >
                                    {isInferred ? "⚠️ Inferred" : edge.confidence.replace("_", " ")}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-[var(--text-tertiary)] italic">
                    Loading causal relationships...
                  </div>
                )}
              </div>

              {/* Structured Details JSON */}
              {Object.keys(selectedEvent.structuredDetails).length > 0 && (
                <div>
                  <div className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-1.5">
                    Structured Payload
                  </div>
                  <pre className="p-2.5 rounded bg-[var(--bg-base)] text-[10px] font-mono text-[var(--text-secondary)] overflow-x-auto max-h-36 border border-[var(--border-subtle)]">
                    {JSON.stringify(selectedEvent.structuredDetails, null, 2)}
                  </pre>
                </div>
              )}

              {/* Action: Report Mistake / Dispute Event */}
              <div className="pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowDisputeModal(true)}
                  className="w-full flex items-center justify-center gap-1.5 text-xs text-amber-400 border-amber-500/20 hover:bg-amber-500/10 cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Report Mistake or Dispute Event
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-tertiary)]">
              Select an event from the timeline or graph to inspect verified provenance and causal relationships.
            </div>
          )}
        </div>
      </div>

      {/* ─── Immutability Dispute Modal ─── */}
      {showDisputeModal && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Dispute Event or Record Mistake
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Disputing: <span className="font-semibold">{selectedEvent.title}</span>
                </p>
              </div>
              <button
                onClick={() => setShowDisputeModal(false)}
                className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-lg border border-amber-500/20 bg-amber-500/5 text-xs text-amber-300">
              <span className="font-bold">Immutability Notice:</span> The audit ledger is strictly
              append-only. This operation will NOT delete or overwrite the original event. Instead,
              a verified <code className="font-mono">dispute_recorded</code> event will be appended
              to the project ledger and linked to this event.
            </div>

            <form onSubmit={handleFileDispute} className="space-y-4 text-xs">
              <div>
                <label className="block text-[var(--text-secondary)] font-medium mb-1">
                  Reason for Dispute / Description of Mistake *
                </label>
                <textarea
                  required
                  rows={3}
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder="Explain why this event is inaccurate, disputed, or requires correction..."
                  className="w-full p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)] text-xs"
                />
              </div>

              <div>
                <label className="block text-[var(--text-secondary)] font-medium mb-1">
                  Suggested Correction (Optional)
                </label>
                <input
                  type="text"
                  value={suggestedCorrection}
                  onChange={(e) => setSuggestedCorrection(e.target.value)}
                  placeholder="e.g. Work item should be WI-108 instead of WI-104"
                  className="w-full p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)] text-xs"
                />
              </div>

              {disputeFeedback && (
                <div
                  className={cn(
                    "p-2.5 rounded text-xs",
                    disputeFeedback.startsWith("Error")
                      ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                      : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  )}
                >
                  {disputeFeedback}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowDisputeModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmittingDispute || !disputeReason.trim()}
                >
                  {isSubmittingDispute ? "Appending Dispute..." : "Submit Dispute"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
