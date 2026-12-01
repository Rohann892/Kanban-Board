import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { X, Trash2 } from "lucide-react";

import { STATUSES, PRIORITIES } from "../types/task";

import type { Task, Status, Priority, CreateTaskInput } from "../types/task";

interface Props {
  task: Task | null;
  defaultStatus: Status;
  onClose: () => void;
  onSave: (data: CreateTaskInput) => void;
  onDelete: (id: string) => void;
  isPending: boolean;
}

export default function TaskModal({
  task,
  defaultStatus,
  onClose,
  onSave,
  onDelete,
  isPending,
}: Props) {
  const [form, setForm] = useState<CreateTaskInput>({
    title: task?.title ?? "",
    description: task?.description ?? "",
    priority: task?.priority ?? "medium",
    assignee: task?.assignee ?? "",
    status: task?.status ?? defaultStatus,
  });
  const [titleError, setTitleError] = useState("");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPending, onClose]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      setTitleError("Task title is required.");
      return;
    }

    if (isPending) return;

    onSave({
      ...form,
      title: trimmedTitle,
      description: form.description.trim(),
      assignee: form.assignee.trim(),
    });
  };

  return (
    <div
      onClick={() => {
        if (!isPending) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center
            justify-center bg-[#0B1120]/80 p-4 backdrop-blur-xs"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg
                overflow-y-auto rounded-xl border
                border-[#334155] bg-[#111827] p-6 shadow-xl"
      >
        <div className="mb-5 flex items-start justify-between border-b border-[#334155]/70 pb-4">
          <div>
            <h2
              id="task-modal-title"
              className="text-lg font-semibold tracking-tight text-[#F8FAFC]"
            >
              {task ? "Task details" : "Create new task"}
            </h2>
            {task?.updatedAt && (
              <p className="mt-1 text-xs text-[#94A3B8]">
                Updated {new Date(task.updatedAt).toLocaleString()}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-[#1E293B] hover:text-[#F8FAFC]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#94A3B8]">
              Task title <span className="text-[#F87171]">*</span>
            </span>

            <input
              autoFocus
              required
              value={form.title}
              onChange={(e) => {
                const value = e.target.value;
                setForm({
                  ...form,
                  title: value,
                });
                if (titleError && value.trim()) {
                  setTitleError("");
                }
              }}
              placeholder="Enter task title"
              className="input-field"
            />
            {titleError && (
              <p className="mt-1.5 text-xs text-[#F87171]">{titleError}</p>
            )}
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#94A3B8]">
              Description
            </span>

            <textarea
              rows={4}
              value={form.description}
              onChange={(e) =>
                setForm({
                  ...form,
                  description: e.target.value,
                })
              }
              placeholder="Describe your task..."
              className="input-field resize-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label>
              <span className="mb-1.5 block text-xs font-medium text-[#94A3B8]">
                Priority
              </span>

              <select
                className="input-field capitalize"
                value={form.priority}
                onChange={(e) =>
                  setForm({
                    ...form,
                    priority: e.target.value as Priority,
                  })
                }
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-medium text-[#94A3B8]">
                Status
              </span>

              <select
                className="input-field"
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as Status,
                  })
                }
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#94A3B8]">
              Assignee
            </span>

            <input
              value={form.assignee}
              onChange={(e) =>
                setForm({
                  ...form,
                  assignee: e.target.value,
                })
              }
              placeholder="Enter assignee name"
              className="input-field"
            />
          </label>

          <div
            className="flex items-center gap-2
                        border-t border-[#334155]/70 pt-4"
          >
            {task && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  if (window.confirm("Delete this task?")) {
                    onDelete(task.id);
                  }
                }}
                className="flex items-center gap-1.5
                                rounded-lg px-2.5 py-2 text-xs font-medium text-[#F87171]
                                transition-colors hover:bg-[#F87171]/10"
              >
                <Trash2 size={15} />
                Delete
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="btn-secondary ml-auto"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isPending || !form.title.trim()}
              className="btn-primary"
            >
              {isPending ? "Saving..." : task ? "Save changes" : "Create task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
