import type { Task, UpdateTaskInput } from "../types/task";

export const reorderTasks = (
  tasks: Task[],
  taskId: string,
  updates: UpdateTaskInput,
): Task[] => {
  const task = tasks.find((t) => t.id === taskId);

  if (!task) return tasks;

  const newStatus = updates.status ?? task.status;

  // Normal task details update without status/position change
  if (newStatus === task.status && updates.position === undefined) {
    return tasks.map((t) => (t.id === taskId ? { ...t, ...updates } : t));
  }

  const remainingTasks = tasks.filter((t) => t.id !== taskId);

  const sourceColumn = remainingTasks
    .filter((t) => t.status === task.status)
    .sort((a, b) => a.position - b.position);

  const destinationColumn = remainingTasks
    .filter((t) => t.status === newStatus)
    .sort((a, b) => a.position - b.position);

  const newPosition = Math.max(
    0,
    Math.min(
      updates.position ?? destinationColumn.length,
      destinationColumn.length,
    ),
  );

  const updatedTask: Task = {
    ...task,
    ...updates,
    status: newStatus,
    position: newPosition,
  };

  destinationColumn.splice(newPosition, 0, updatedTask);

  const reorderedDestination = destinationColumn.map((t, index) => ({
    ...t,
    position: index,
  }));

  const otherTasks = remainingTasks.filter(
    (t) => t.status !== task.status && t.status !== newStatus,
  );

  if (task.status === newStatus) {
    return [...otherTasks, ...reorderedDestination];
  }

  const reorderedSource = sourceColumn.map((t, index) => ({
    ...t,
    position: index,
  }));

  return [...otherTasks, ...reorderedSource, ...reorderedDestination];
};

export const removeTaskOptimistically = (
  tasks: Task[],
  taskId: string,
): Task[] => {
  const target = tasks.find((t) => t.id === taskId);
  if (!target) return tasks;

  return tasks
    .filter((t) => t.id !== taskId)
    .map((t) =>
      t.status === target.status && t.position > target.position
        ? { ...t, position: t.position - 1 }
        : t,
    );
};
