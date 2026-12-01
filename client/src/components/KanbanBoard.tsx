import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
} from "@dnd-kit/core";

import type {
  CollisionDetection,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from "@dnd-kit/core";

import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

import KanbanColumn from "./KanbanColumn";
import TaskCard from "./TaskCard";

import { STATUSES } from "../types/task";

import type { Task, Status, UpdateTaskInput } from "../types/task";

interface Props {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: (status: Status) => void;
  onMoveTask: (id: string, updates: UpdateTaskInput) => void;
  disabled?: boolean;
}

const collisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);

  if (pointerCollisions.length > 0) {
    const taskCollisions = pointerCollisions.filter(
      (collision) => !STATUSES.includes(String(collision.id) as Status),
    );
    return taskCollisions.length > 0 ? taskCollisions : pointerCollisions;
  }

  return closestCorners(args);
};

export default function KanbanBoard({
  tasks,
  onTaskClick,
  onAddTask,
  onMoveTask,
  disabled,
}: Props) {
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [overStatus, setOverStatus] = useState<Status | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const resolveStatus = (overId: string): Status | null => {
    if (STATUSES.includes(overId as Status)) {
      return overId as Status;
    }
    const overTask = tasks.find((task) => task.id === overId);
    return overTask ? overTask.status : null;
  };

  const handleDragStart = (event: DragStartEvent) => {
    if (disabled) return;
    setActiveTaskId(String(event.active.id));
  };

  const handleDragOver = (event: DragOverEvent) => {
    if (!event.over || disabled) {
      setOverStatus(null);
      return;
    }
    setOverStatus(resolveStatus(String(event.over.id)));
  };

  const resetDragState = () => {
    setActiveTaskId(null);
    setOverStatus(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    resetDragState();

    if (!over || disabled || active.id === over.id) {
      return;
    }

    const activeTask = tasks.find((task) => task.id === String(active.id));
    if (!activeTask) return;

    const overId = String(over.id);
    const overTask = tasks.find((task) => task.id === overId);

    let newStatus: Status;
    let newPosition: number;

    if (overTask) {
      newStatus = overTask.status;

      const destinationTasks = tasks
        .filter((task) => task.status === newStatus)
        .sort((a, b) => a.position - b.position);

      const overIndex = destinationTasks.findIndex(
        (task) => task.id === overTask.id,
      );

      if (activeTask.status === newStatus) {
        newPosition = overIndex;
      } else {
        const translated = active.rect.current.translated;
        const isBelow =
          translated !== null &&
          translated.top + translated.height / 2 >
            over.rect.top + over.rect.height / 2;

        newPosition = isBelow ? overIndex + 1 : overIndex;
      }
    } else if (STATUSES.includes(overId as Status)) {
      newStatus = overId as Status;
      newPosition = tasks.filter(
        (task) => task.status === newStatus && task.id !== activeTask.id,
      ).length;
    } else {
      return;
    }

    const activeColumnTasks = tasks
      .filter((task) => task.status === activeTask.status)
      .sort((a, b) => a.position - b.position);

    const activeIndex = activeColumnTasks.findIndex(
      (task) => task.id === activeTask.id,
    );

    if (activeTask.status === newStatus && activeIndex === newPosition) {
      return;
    }

    onMoveTask(activeTask.id, {
      status: newStatus,
      position: newPosition,
    });
  };

  const activeTask = activeTaskId
    ? tasks.find((task) => task.id === activeTaskId) ?? null
    : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragCancel={resetDragState}
      onDragEnd={handleDragEnd}
    >
      <div
        className="grid grid-cols-1 gap-4
                sm:grid-cols-2 xl:grid-cols-4"
      >
        {STATUSES.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={tasks
              .filter((task) => task.status === status)
              .sort((a, b) => a.position - b.position)}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
            disabled={disabled}
            isDropTarget={overStatus === status}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="rounded-xl shadow-lg ring-1 ring-[#6366F1]/50">
            <TaskCard task={activeTask} onClick={() => {}} disabled />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
