import { useDroppable } from "@dnd-kit/core";

import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import { Plus } from "lucide-react";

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
  Backlog: "bg-slate-400",
  Todo: "bg-blue-400",
  "In Progress": "bg-amber-400",
  Done: "bg-emerald-400",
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
      className={`min-h-[480px] min-w-0 rounded-xl
                border bg-slate-900/80 p-3 transition-colors
                ${
                  highlighted
                    ? "border-indigo-500 bg-indigo-500/5"
                    : "border-slate-800"
                }`}
    >
      <div className="mb-4 flex items-center gap-2 px-1">
        <span
          className={`h-2.5 w-2.5 rounded-full
                    ${statusColors[status]}`}
        />

        <h2 className="text-sm font-semibold">{status}</h2>

        <span
          className="rounded-md bg-slate-800
                    px-2 py-0.5 text-xs text-slate-400"
        >
          {tasks.length}
        </span>

        <button
          type="button"
          onClick={() => onAddTask(status)}
          aria-label={`Add task to ${status}`}
          className="ml-auto rounded-md p-1
                    text-slate-400 hover:bg-slate-800
                    hover:text-white"
        >
          <Plus size={18} />
        </button>
      </div>

      <SortableContext
        items={tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-3">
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
              className="rounded-lg border
                            border-dashed border-slate-700
                            p-6 text-center text-sm
                            text-slate-500"
            >
              Drop tasks here
            </div>
          )}
        </div>
      </SortableContext>

      <button
        type="button"
        onClick={() => onAddTask(status)}
        className="mt-4 flex w-full items-center
                justify-center gap-2 rounded-lg py-2
                text-sm text-slate-500 transition
                hover:bg-slate-800 hover:text-slate-200"
      >
        <Plus size={15} />
        Add task
      </button>
    </section>
  );
}
