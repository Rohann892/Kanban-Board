import { useDroppable } from "@dnd-kit/core";

import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import { Inbox, Plus } from "lucide-react";

import TaskCard from "./TaskCard";

import type { Task, Status } from "../types/task";

interface Props {
  status: Status;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: (status: Status) => void;
  disabled?: boolean;
  isDropTarget?: boolean;
}

const statusColors: Record<Status, string> = {
  Backlog: "bg-[#94A3B8]",
  Todo: "bg-[#6366F1]",
  "In Progress": "bg-[#FBBF24]",
  Done: "bg-[#34D399]",
};

export default function KanbanColumn({
  status,
  tasks,
  onTaskClick,
  onAddTask,
  disabled,
  isDropTarget,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    disabled,
  });

  const highlighted = !disabled && (isOver || isDropTarget);

  return (
    <section
      ref={setNodeRef}
      className={`flex min-h-[500px] min-w-0 flex-col rounded-xl
                border p-3.5 transition-colors
                ${
                  highlighted
                    ? "border-[#6366F1] bg-[#6366F1]/[0.06] ring-1 ring-[#6366F1]/30"
                    : "border-[#334155]/90 bg-[#111827]"
                }`}
    >
      <div className="mb-3.5 flex items-center gap-2.5 border-b border-[#334155]/60 pb-3 px-0.5">
        <span
          className={`h-2 w-2 rounded-full ${statusColors[status]}`}
        />

        <h2 className="text-sm font-semibold tracking-tight text-[#F8FAFC]">
          {status}
        </h2>

        <span
          className="rounded-md border border-[#334155] bg-[#1E293B]
                    px-2 py-0.5 text-xs font-medium text-[#94A3B8]"
        >
          {tasks.length}
        </span>

        <button
          type="button"
          onClick={() => onAddTask(status)}
          aria-label={`Add task to ${status}`}
          className="ml-auto rounded-lg p-1.5 text-[#94A3B8]
                    transition-colors hover:bg-[#1E293B]
                    hover:text-[#F8FAFC]"
        >
          <Plus size={16} />
        </button>
      </div>

      <SortableContext
        items={tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex-1 space-y-2.5">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onClick={onTaskClick}
              disabled={disabled}
            />
          ))}

          {tasks.length === 0 && (
            <div
              className={`flex flex-col items-center justify-center rounded-xl border
                            border-dashed px-4 py-10 text-center transition-colors ${
                              highlighted
                                ? "border-[#6366F1]/70 bg-[#6366F1]/10 text-[#F8FAFC]"
                                : "border-[#334155] bg-[#0B1120]/40 text-[#94A3B8]"
                            }`}
            >
              <Inbox size={18} className="mb-2 opacity-70" />
              <p className="text-xs font-medium">No tasks in {status}</p>
              <p className="mt-1 text-[11px] opacity-75">
                {disabled ? "Clear filters to move tasks" : "Drop a task here"}
              </p>
            </div>
          )}
        </div>
      </SortableContext>

      <button
        type="button"
        onClick={() => onAddTask(status)}
        className="mt-3.5 flex w-full items-center
                justify-center gap-1.5 rounded-lg border border-transparent
                py-2 text-xs font-medium text-[#94A3B8] transition-colors
                hover:border-[#334155] hover:bg-[#1E293B] hover:text-[#F8FAFC]"
      >
        <Plus size={14} />
        Add task
      </button>
    </section>
  );
}
