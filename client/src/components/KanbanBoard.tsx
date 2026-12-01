import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";

import type { DragEndEvent } from "@dnd-kit/core";

import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

import KanbanColumn from "./KanbanColumn";

import { STATUSES } from "../types/task";

import type { Task, Status, UpdateTaskInput } from "../types/task";

interface Props {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: (status: Status) => void;
  onMoveTask: (id: string, updates: UpdateTaskInput) => void;
  disabled?: boolean;
}

export default function KanbanBoard({
  tasks,
  onTaskClick,
  onAddTask,
  onMoveTask,
  disabled,
}: Props) {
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

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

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
      newPosition = overTask.position;
    } else if (STATUSES.includes(overId as Status)) {
      newStatus = overId as Status;

      newPosition = tasks.filter(
        (task) => task.status === newStatus && task.id !== activeTask.id,
      ).length;
    } else {
      return;
    }

    if (
      activeTask.status === newStatus &&
      activeTask.position === newPosition
    ) {
      return;
    }

    onMoveTask(activeTask.id, {
      status: newStatus,
      position: newPosition,
    });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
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
          />
        ))}
      </div>
    </DndContext>
  );
}
