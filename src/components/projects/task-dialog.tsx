"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/primitives";
import { PROTOTYPE_USERS } from "@/lib/prototype-data";
import { X, Calendar, AlertCircle } from "lucide-react";
import { createWorkItemAction } from "@/app/projects/actions";
import type { WorkItem, WorkItemStatus, WorkItemPriority } from "@/types";

interface TaskCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  defaultStatus?: WorkItemStatus;
  onTaskCreated: (task: WorkItem) => void;
}

export function TaskCreateDialog({
  open,
  onOpenChange,
  projectId,
  defaultStatus = "todo",
  onTaskCreated,
}: TaskCreateDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<WorkItemStatus>(defaultStatus);
  const [priority, setPriority] = useState<WorkItemPriority>("medium");
  const [ownerId, setOwnerId] = useState<string>(PROTOTYPE_USERS[0].id);
  const [dueDate, setDueDate] = useState<string>(() => {
    const d = new Date(Date.now() + 7 * 86400000);
    return d.toISOString().split("T")[0];
  });
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStatus(defaultStatus);
    setPriority("medium");
    setOwnerId(PROTOTYPE_USERS[0].id);
    setValidationError(null);
    setIsSubmitting(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
    } else {
      setStatus(defaultStatus);
    }
    onOpenChange(nextOpen);
  };

  const isUuid = (val: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setValidationError("Task title is required.");
      return;
    }

    setValidationError(null);
    setIsSubmitting(true);

    const owner = PROTOTYPE_USERS.find((u) => u.id === ownerId) ?? PROTOTYPE_USERS[0];
    const dueDateIso = dueDate ? new Date(dueDate).toISOString() : null;

    // If projectId is a valid UUID, persist via Server Action
    if (isUuid(projectId)) {
      const res = await createWorkItemAction({
        projectId,
        title: trimmedTitle,
        description: description.trim(),
        type: "task",
        status,
        priority,
        ownerId: isUuid(ownerId) ? ownerId : null,
        dueDate: dueDateIso,
        dependencyIds: [],
      });

      if (!res.success || !res.data) {
        setValidationError(res.error || "Failed to create task in database.");
        setIsSubmitting(false);
        return;
      }

      onTaskCreated(res.data);
      setIsSubmitting(false);
      resetForm();
      onOpenChange(false);
      return;
    }

    // Fallback for prototype / local IDs in demo mode
    const newTask: WorkItem = {
      id: `wi_${Date.now()}`,
      projectId,
      type: "task",
      title: trimmedTitle,
      description: description.trim() || "No description provided.",
      status,
      priority,
      ownerId: owner.id,
      owner,
      dueDate: dueDateIso,
      cycleId: null,
      dependencyIds: [],
      entryIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onTaskCreated(newTask);
    setIsSubmitting(false);
    resetForm();
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-150" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl focus:outline-none animate-in zoom-in-95 fade-in duration-150"
          aria-describedby="task-dialog-description"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
            <div>
              <Dialog.Title className="text-[16px] font-semibold tracking-tight text-[var(--text-primary)]">
                Create New Work Item
              </Dialog.Title>
              <p
                id="task-dialog-description"
                className="mt-0.5 text-[12px] text-[var(--text-tertiary)]"
              >
                Add a task, milestone, or deliverable to this workspace.
              </p>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-[var(--radius-sm)] p-1 text-[var(--text-tertiary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {validationError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-[var(--radius-md)] border border-red-500/30 bg-red-500/10 p-2.5 text-[12px] text-red-400"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Task Title */}
            <div className="space-y-1">
              <label
                htmlFor="task-title"
                className="text-[12px] font-medium text-[var(--text-secondary)]"
              >
                Task Title <span className="text-red-400">*</span>
              </label>
              <input
                id="task-title"
                type="text"
                autoFocus
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (validationError && e.target.value.trim()) {
                    setValidationError(null);
                  }
                }}
                placeholder="e.g. Implement user authentication session refresh"
                className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 py-2 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:border-[var(--brand)] focus:outline-none transition-colors"
              />
            </div>

            {/* Description */}
            <div className="space-y-1">
              <label
                htmlFor="task-description"
                className="text-[12px] font-medium text-[var(--text-secondary)]"
              >
                Description
              </label>
              <textarea
                id="task-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Key technical notes, requirements, or acceptance criteria..."
                className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 py-2 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:border-[var(--brand)] focus:outline-none resize-none leading-relaxed transition-colors"
              />
            </div>

            {/* Grid of properties: Status, Priority, Assignee, Due Date */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              {/* Status */}
              <div className="space-y-1">
                <label
                  htmlFor="task-status"
                  className="text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Status
                </label>
                <select
                  id="task-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as WorkItemStatus)}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 py-1.5 text-[12px] text-[var(--text-primary)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="in_review">In Review</option>
                  <option value="done">Done</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>

              {/* Priority */}
              <div className="space-y-1">
                <label
                  htmlFor="task-priority"
                  className="text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Priority
                </label>
                <select
                  id="task-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as WorkItemPriority)}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 py-1.5 text-[12px] text-[var(--text-primary)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
                >
                  <option value="urgent">Urgent</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              {/* Assignee / Owner */}
              <div className="space-y-1">
                <label
                  htmlFor="task-owner"
                  className="text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Owner (DRI)
                </label>
                <select
                  id="task-owner"
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 py-1.5 text-[12px] text-[var(--text-primary)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
                >
                  {PROTOTYPE_USERS.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Due Date */}
              <div className="space-y-1">
                <label
                  htmlFor="task-duedate"
                  className="text-[11px] font-medium text-[var(--text-secondary)] flex items-center gap-1"
                >
                  <Calendar className="h-3 w-3" /> Due Date
                </label>
                <input
                  id="task-duedate"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 py-1.5 text-[12px] text-[var(--text-primary)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
                />
              </div>
            </div>

            {/* Persistence Notice */}
            <p className="text-[11px] text-[var(--text-tertiary)] pt-1 italic">
              Note: Work item will be created and persisted to your project workspace.
            </p>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={isSubmitting}
                disabled={isSubmitting}
              >
                Create Task
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
