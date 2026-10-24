"use client";

import { useState, useTransition } from "react";
import {
  Card,
  Button,
  EmptyState,
} from "@/components/ui/primitives";
import {
  Target,
  Plus,
  Edit2,
  Trash2,
  Link2,
  Unlink2,
  CheckCircle2,
  AlertCircle,
  X,
  FolderKanban,
  User as UserIcon,
} from "lucide-react";
import {
  createObjectiveAction,
  updateObjectiveAction,
  deleteObjectiveAction,
  linkVentureObjectiveAction,
} from "./actions";
import type { CompanyObjective, Venture, User } from "@/types";

interface StrategyClientProps {
  initialObjectives: CompanyObjective[];
  ventures: Venture[];
  members: User[];
  canManage: boolean;
}

export function StrategyClient({
  initialObjectives,
  ventures,
  members,
  canManage,
}: StrategyClientProps) {
  const [objectives, setObjectives] = useState<CompanyObjective[]>(initialObjectives);
  const [selectedObjective, setSelectedObjective] = useState<CompanyObjective | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const [activeVentureTarget, setActiveVentureTarget] = useState<CompanyObjective | null>(null);

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Strategy Intelligence Computations
  const activeObjectives = objectives.filter((o) => o.status === "active");
  const unassignedObjectives = objectives.filter((o) => !o.ownerId);
  const unlinkedObjectives = objectives.filter((o) => !ventures.some((v) => v.objectiveId === o.id));

  // Map ventures to objectives
  const venturesByObjective = objectives.reduce((acc, obj) => {
    acc[obj.id] = ventures.filter((v) => v.objectiveId === obj.id);
    return acc;
  }, {} as Record<string, Venture[]>);

  const unlinkedVentures = ventures.filter((v) => !v.objectiveId);

  // Handlers
  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createObjectiveAction(formData);
      if (res.success && res.data) {
        setObjectives((prev) => [res.data as CompanyObjective, ...prev]);
        setIsCreateOpen(false);
        setFeedback({ type: "success", message: "Strategic objective established successfully." });
      } else {
        setFeedback({ type: "error", message: res.error || "Failed to create objective." });
      }
    });
  }

  async function handleUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedObjective) return;
    setFeedback(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateObjectiveAction(selectedObjective.id, formData);
      if (res.success && res.data) {
        const updated = res.data as CompanyObjective;
        setObjectives((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        setIsEditOpen(false);
        setSelectedObjective(null);
        setFeedback({ type: "success", message: "Strategic objective updated." });
      } else {
        setFeedback({ type: "error", message: res.error || "Failed to update objective." });
      }
    });
  }

  async function handleDelete(objectiveId: string) {
    if (!confirm("Are you sure you want to delete this strategic objective? Associated ventures will be unlinked.")) {
      return;
    }
    setFeedback(null);

    startTransition(async () => {
      const res = await deleteObjectiveAction(objectiveId);
      if (res.success) {
        setObjectives((prev) => prev.filter((o) => o.id !== objectiveId));
        setFeedback({ type: "success", message: "Objective removed and associated ventures unlinked." });
      } else {
        setFeedback({ type: "error", message: res.error || "Failed to delete objective." });
      }
    });
  }

  async function handleLinkVenture(ventureId: string, objectiveId: string | null) {
    setFeedback(null);
    startTransition(async () => {
      const res = await linkVentureObjectiveAction(ventureId, objectiveId);
      if (res.success) {
        setFeedback({
          type: "success",
          message: objectiveId ? "Venture aligned with strategic objective." : "Venture strategic link cleared.",
        });
        setIsLinkOpen(false);
      } else {
        setFeedback({ type: "error", message: res.error || "Failed to update venture alignment." });
      }
    });
  }

  return (
    <div className="space-y-8">
      {/* Feedback Alert */}
      {feedback && (
        <div
          role="alert"
          className={`p-3.5 rounded-[var(--radius-md)] text-[12.5px] flex items-center justify-between border ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
              : "bg-red-500/10 border-red-500/20 text-red-400"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Strategic Intelligence Barometer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-tertiary)] uppercase">
            <span>Active Priorities</span>
            <Target className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-[22px] font-bold text-[var(--text-primary)] tracking-tight">
            {activeObjectives.length}
          </div>
          <p className="text-[11.5px] text-[var(--text-secondary)]">
            Out of {objectives.length} defined objectives
          </p>
        </div>

        <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-tertiary)] uppercase">
            <span>Aligned Ventures</span>
            <FolderKanban className="w-3.5 h-3.5 text-[var(--brand)]" />
          </div>
          <div className="text-[22px] font-bold text-[var(--text-primary)] tracking-tight">
            {ventures.length - unlinkedVentures.length} / {ventures.length}
          </div>
          <p className="text-[11.5px] text-[var(--text-secondary)]">
            {unlinkedVentures.length} ventures awaiting alignment
          </p>
        </div>

        <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-tertiary)] uppercase">
            <span>Governance Gaps</span>
            <UserIcon className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-[22px] font-bold text-[var(--text-primary)] tracking-tight">
            {unassignedObjectives.length}
          </div>
          <p className="text-[11.5px] text-[var(--text-secondary)]">
            Objectives lacking an assigned executive owner
          </p>
        </div>

        <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-tertiary)] uppercase">
            <span>Unbacked Priorities</span>
            <AlertCircle className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
          </div>
          <div className="text-[22px] font-bold text-[var(--text-primary)] tracking-tight">
            {unlinkedObjectives.length}
          </div>
          <p className="text-[11.5px] text-[var(--text-secondary)]">
            Priorities without an active supporting venture
          </p>
        </div>
      </div>

      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 className="text-[18px] sm:text-[20px] font-bold text-[var(--text-primary)] tracking-tight">
            Strategic Objectives ({objectives.length})
          </h2>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            Every objective connects leadership intent to venture delivery, backed by non-repudiable source evidence.
          </p>
        </div>

        {canManage && (
          <Button
            variant="brand"
            size="md"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsCreateOpen(true)}
          >
            New Objective
          </Button>
        )}
      </div>

      {/* Objectives Grid */}
      {objectives.length === 0 ? (
        <EmptyState
          icon={<Target className="w-8 h-8 text-[var(--text-tertiary)]" />}
          title="No Strategic Objectives Configured"
          description="Leadership has not yet defined strategic time-horizon objectives. Create an objective to anchor venture execution."
          action={
            canManage ? (
              <Button variant="brand" size="sm" onClick={() => setIsCreateOpen(true)}>
                Establish First Objective
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {objectives.map((obj) => {
            const linked = venturesByObjective[obj.id] || [];
            const owner = members.find((m) => m.id === obj.ownerId);

            return (
              <Card key={obj.id} variant="default" padding="md" className="flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  {/* Status, Horizon & Priority Badges */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--bg-surface-nested)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                        {obj.timeHorizon}
                      </span>
                      {obj.priority && (
                        <span
                          className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${
                            obj.priority === "critical"
                              ? "bg-red-500/10 text-red-400 border-red-500/20"
                              : obj.priority === "high"
                              ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                              : "bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border-[var(--border-subtle)]"
                          }`}
                        >
                          {obj.priority}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[11px] font-semibold capitalize ${
                          obj.status === "active"
                            ? "text-emerald-400"
                            : obj.status === "achieved"
                            ? "text-blue-400"
                            : "text-[var(--text-tertiary)]"
                        }`}
                      >
                        {obj.status}
                      </span>

                      {canManage && (
                        <div className="flex items-center gap-1 ml-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedObjective(obj);
                              setIsEditOpen(true);
                            }}
                            className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded hover:bg-[var(--bg-hover)] transition-colors"
                            title="Edit Objective"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(obj.id)}
                            className="p-1 text-[var(--text-tertiary)] hover:text-red-400 rounded hover:bg-[var(--bg-hover)] transition-colors"
                            title="Delete Objective"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                      {obj.title}
                    </h3>
                    {obj.description && (
                      <p className="text-[12.5px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                        {obj.description}
                      </p>
                    )}
                  </div>

                  {/* Target Metric or Verification */}
                  {obj.targetMetric && (
                    <div className="p-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[11.5px] flex items-center justify-between">
                      <span className="text-[var(--text-tertiary)]">Target Metric:</span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {obj.targetMetric}
                      </span>
                    </div>
                  )}

                  {/* Owner Display */}
                  <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-tertiary)]">
                    <UserIcon className="w-3.5 h-3.5" />
                    <span>Owner: </span>
                    <span className="text-[var(--text-secondary)] font-medium">
                      {owner ? owner.name : "Unassigned"}
                    </span>
                  </div>
                </div>

                {/* Linked Ventures Section */}
                <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
                      Aligned Ventures ({linked.length})
                    </span>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveVentureTarget(obj);
                          setIsLinkOpen(true);
                        }}
                        className="text-[11px] text-[var(--brand)] hover:underline inline-flex items-center gap-1 font-medium"
                      >
                        <Link2 className="w-3 h-3" />
                        <span>Manage Linkage</span>
                      </button>
                    )}
                  </div>

                  {linked.length === 0 ? (
                    <p className="text-[11.5px] text-[var(--text-tertiary)] italic">
                      Zero ventures linked. Strategic execution cannot occur without aligned venture teams.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {linked.map((v) => (
                        <div
                          key={v.id}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[11.5px] text-[var(--text-secondary)] font-medium"
                        >
                          <FolderKanban className="w-3 h-3 text-[var(--brand)]" />
                          <span>{v.name}</span>
                          <span className="text-[10px] text-[var(--text-tertiary)] capitalize">
                            ({v.origin})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ─── Modal 1: Create Objective ──────────────────────────────── */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-[var(--radius-lg)] bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] p-6 shadow-2xl space-y-5 animate-in fade-in-50 zoom-in-95">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[var(--brand)]" />
                <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Establish Strategic Objective
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-[12px]">
              <div>
                <label className="block text-[var(--text-secondary)] font-medium mb-1">
                  Objective Title *
                </label>
                <input
                  name="title"
                  required
                  placeholder="e.g. Expand creator venture intake pipeline by 30%"
                  className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                />
              </div>

              <div>
                <label className="block text-[var(--text-secondary)] font-medium mb-1">
                  Description & Strategic Intent
                </label>
                <textarea
                  name="description"
                  rows={3}
                  placeholder="Explain why this objective matters, what success looks like, and required governance."
                  className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Time Horizon
                  </label>
                  <input
                    name="timeHorizon"
                    defaultValue="Q4 2026"
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Priority
                  </label>
                  <select
                    name="priority"
                    defaultValue="medium"
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Status
                  </label>
                  <select
                    name="status"
                    defaultValue="active"
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="achieved">Achieved</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Target Metric (Optional)
                  </label>
                  <input
                    name="targetMetric"
                    placeholder="e.g. 10 Active External Ventures"
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Executive Owner
                  </label>
                  <select
                    name="ownerId"
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  >
                    <option value="">Unassigned</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="brand" size="sm" loading={isPending} disabled={isPending}>
                  Create Objective
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Modal 2: Edit Objective ────────────────────────────────── */}
      {isEditOpen && selectedObjective && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-[var(--radius-lg)] bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] p-6 shadow-2xl space-y-5 animate-in fade-in-50 zoom-in-95">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-[var(--brand)]" />
                <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Edit Strategic Objective
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsEditOpen(false);
                  setSelectedObjective(null);
                }}
                className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4 text-[12px]">
              <div>
                <label className="block text-[var(--text-secondary)] font-medium mb-1">
                  Objective Title *
                </label>
                <input
                  name="title"
                  required
                  defaultValue={selectedObjective.title}
                  className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                />
              </div>

              <div>
                <label className="block text-[var(--text-secondary)] font-medium mb-1">
                  Description & Strategic Intent
                </label>
                <textarea
                  name="description"
                  rows={3}
                  defaultValue={selectedObjective.description}
                  className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Time Horizon
                  </label>
                  <input
                    name="timeHorizon"
                    defaultValue={selectedObjective.timeHorizon}
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Priority
                  </label>
                  <select
                    name="priority"
                    defaultValue={selectedObjective.priority || "medium"}
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Status
                  </label>
                  <select
                    name="status"
                    defaultValue={selectedObjective.status}
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="achieved">Achieved</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Target Metric
                  </label>
                  <input
                    name="targetMetric"
                    defaultValue={selectedObjective.targetMetric || ""}
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Executive Owner
                  </label>
                  <select
                    name="ownerId"
                    defaultValue={selectedObjective.ownerId || ""}
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  >
                    <option value="">Unassigned</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setIsEditOpen(false);
                    setSelectedObjective(null);
                  }}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="brand" size="sm" loading={isPending} disabled={isPending}>
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Modal 3: Manage Venture Linkage ────────────────────────── */}
      {isLinkOpen && activeVentureTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-[var(--radius-lg)] bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] p-6 shadow-2xl space-y-5 animate-in fade-in-50 zoom-in-95">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[var(--brand)]" />
                <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Align Ventures to Objective
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsLinkOpen(false);
                  setActiveVentureTarget(null);
                }}
                className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--brand)] uppercase tracking-wider">
                Target Objective:
              </span>
              <p className="text-[13px] font-medium text-[var(--text-primary)]">
                {activeVentureTarget.title}
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="text-[12px] font-semibold text-[var(--text-secondary)]">
                Organization Ventures ({ventures.length})
              </h4>

              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {ventures.map((v) => {
                  const isLinkedToThis = v.objectiveId === activeVentureTarget.id;
                  const isLinkedToOther = v.objectiveId && v.objectiveId !== activeVentureTarget.id;
                  const otherObj = isLinkedToOther ? objectives.find((o) => o.id === v.objectiveId) : null;

                  return (
                    <div
                      key={v.id}
                      className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
                          {v.name}
                        </div>
                        <div className="text-[11px] text-[var(--text-tertiary)]">
                          {isLinkedToThis ? (
                            <span className="text-emerald-400 font-medium">Currently aligned</span>
                          ) : isLinkedToOther ? (
                            <span>Aligned to: {otherObj?.title || "Another objective"}</span>
                          ) : (
                            <span>Unlinked</span>
                          )}
                        </div>
                      </div>

                      <div>
                        {isLinkedToThis ? (
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() => handleLinkVenture(v.id, null)}
                            disabled={isPending}
                            className="inline-flex items-center gap-1 text-[11px]"
                          >
                            <Unlink2 className="w-3 h-3" />
                            <span>Unlink</span>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => handleLinkVenture(v.id, activeVentureTarget.id)}
                            disabled={isPending}
                            className="inline-flex items-center gap-1 text-[11px]"
                          >
                            <Link2 className="w-3 h-3" />
                            <span>Align</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-[var(--border-subtle)]">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setIsLinkOpen(false);
                  setActiveVentureTarget(null);
                }}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
