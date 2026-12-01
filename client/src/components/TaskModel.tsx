import { useState } from "react";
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim() || isPending) return;

    onSave({
      ...form,
      title: form.title.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center
            justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[90vh] w-full max-w-lg
                overflow-y-auto rounded-2xl border
                border-slate-700 bg-slate-900 p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">
            {task ? "Task details" : "Create new task"}
          </h2>

          <button
            onClick={onClose}
            disabled={isPending}
            aria-label="Close modal"
            className="text-slate-400 hover:text-white"
          >
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">
              Task title
            </span>

            <input
              autoFocus
              required
              value={form.title}
              onChange={(e) =>
                setForm({
                  ...form,
                  title: e.target.value,
                })
              }
              placeholder="Enter task title"
              className="input-field"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">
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
              <span className="mb-2 block text-sm text-slate-300">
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
              <span className="mb-2 block text-sm text-slate-300">Status</span>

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
            <span className="mb-2 block text-sm text-slate-300">Assignee</span>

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
                        border-t border-slate-700 pt-4"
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
                className="flex items-center gap-2
                                rounded-lg p-2 text-sm text-red-400
                                hover:bg-red-500/10"
              >
                <Trash2 size={16} />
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
