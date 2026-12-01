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
  high: "bg-[#F87171]/10 text-[#F87171] border border-[#F87171]/25",
  medium: "bg-[#FBBF24]/10 text-[#FBBF24] border border-[#FBBF24]/25",
  low: "bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25",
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
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`group rounded-xl border p-4 transition-colors ${
        isDragging
          ? "border-dashed border-[#6366F1]/70 bg-[#1E293B]/50 opacity-45"
          : "border-[#334155] bg-[#1E293B] hover:border-[#6366F1]/60 hover:bg-[#1E293B]/90"
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span
          className={`rounded-md px-2 py-0.5
                    text-[11px] font-medium capitalize tracking-wide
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
          className="touch-none cursor-grab rounded p-1
                    text-[#94A3B8]/70 transition-colors hover:bg-[#334155]/60
                    hover:text-[#F8FAFC] active:cursor-grabbing"
        >
          <GripVertical size={16} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onClick(task)}
        className="w-full text-left"
      >
        <h3 className="text-sm font-semibold leading-snug text-[#F8FAFC] transition-colors group-hover:text-white">
          {task.title}
        </h3>

        <p
          className="mt-1.5 line-clamp-2 text-xs
                    leading-relaxed text-[#94A3B8]"
        >
          {task.description || "No description"}
        </p>
      </button>

      <div
        className="mt-3.5 flex items-center gap-2
                border-t border-[#334155]/70 pt-3"
      >
        <div
          className="flex h-6 w-6 shrink-0 items-center
                    justify-center rounded-full border border-[#6366F1]/30
                    bg-[#6366F1]/15 text-[11px] font-semibold text-[#818CF8]"
        >
          {task.assignee ? (
            task.assignee.charAt(0).toUpperCase()
          ) : (
            <UserRound size={12} />
          )}
        </div>

        <span className="truncate text-xs text-[#94A3B8]">
          {task.assignee || "Unassigned"}
        </span>
      </div>
    </article>
  );
}
