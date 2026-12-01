import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, UserRound } from "lucide-react";

import type { Task } from "../types/task";

interface Props {
  task: Task;
  onClick: (task: Task) => void;
  disabled?: boolean;
}

const priorityStyles = {
  high: "bg-red-500/10 text-red-400 border border-red-500/20",
  medium: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
  low: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
};

export default function TaskCard({ task, onClick, disabled }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-slate-700/60
            bg-slate-800 p-4 shadow-sm transition-colors
            hover:border-indigo-500/60"
    >
      <div className="mb-3 flex items-center justify-between">
        <span
          className={`rounded-md px-2 py-1
                    text-xs font-medium capitalize
                    ${priorityStyles[task.priority]}`}
        >
          {task.priority}
        </span>

        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={disabled}
          aria-label={`Drag task ${task.title}`}
          title={
            disabled
              ? "Clear filters to enable drag and drop"
              : "Drag to reorder or move"
          }
          className="touch-none cursor-grab rounded p-0.5
                    text-slate-500 hover:text-slate-200
                    active:cursor-grabbing"
        >
          <GripVertical size={18} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onClick(task)}
        className="w-full text-left"
      >
        <h3 className="font-semibold text-slate-100">{task.title}</h3>

        <p
          className="mt-2 line-clamp-2 text-sm
                    leading-relaxed text-slate-400"
        >
          {task.description || "No description"}
        </p>
      </button>

      <div
        className="mt-4 flex items-center gap-2
                border-t border-slate-700 pt-3"
      >
        <div
          className="flex h-7 w-7 items-center
                    justify-center rounded-full bg-indigo-500/20
                    text-xs font-semibold text-indigo-300"
        >
          {task.assignee ? (
            task.assignee.charAt(0).toUpperCase()
          ) : (
            <UserRound size={14} />
          )}
        </div>

        <span className="truncate text-xs text-slate-400">
          {task.assignee || "Unassigned"}
        </span>
      </div>
    </article>
  );
}
