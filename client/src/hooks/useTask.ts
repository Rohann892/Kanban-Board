import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import toast from "react-hot-toast";

import { getBoard, createTask, updateTask, deleteTask } from "../api/taskApi";

import type { Task, CreateTaskInput, UpdateTaskInput } from "../types/task";

import { removeTaskOptimistically, reorderTasks } from "../utils/reOrderTask";

export const BOARD_KEY = ["board"] as const;
export const MUTATION_KEY = ["task-mutation"] as const;
const BOARD_SCOPE = { id: "board" } as const;

type PendingOp = {
  opId: number;
  apply: (tasks: Task[]) => Task[];
};

let nextOpId = 0;
let baselineTasks: Task[] | null = null;
let pendingOps: PendingOp[] = [];

const computeOptimisticTasks = (): Task[] => {
  const base = baselineTasks ?? [];
  return pendingOps.reduce((acc, op) => op.apply(acc), base);
};

const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error)) {
    const serverMsg = (error.response?.data as { message?: string } | undefined)
      ?.message;
    if (serverMsg) return serverMsg;
  }
  return fallback;
};

// Fetch all tasks
export const useTasks = () => {
  return useQuery({
    queryKey: BOARD_KEY,
    queryFn: getBoard,
  });
};

// Create a task
export const useCreateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: MUTATION_KEY,
    scope: BOARD_SCOPE,

    mutationFn: (task: CreateTaskInput) => createTask(task),

    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: BOARD_KEY,
      });

      if (baselineTasks === null) {
        baselineTasks = queryClient.getQueryData<Task[]>(BOARD_KEY) ?? [];
      }
    },

    onSuccess: (createdTask) => {
      if (baselineTasks !== null) {
        const exists = baselineTasks.some((t) => t.id === createdTask.id);
        if (!exists) {
          baselineTasks = [...baselineTasks, createdTask];
          queryClient.setQueryData<Task[]>(BOARD_KEY, computeOptimisticTasks());
        }
      }
      toast.success("Task created successfully");
    },

    onError: (error) => {
      toast.error(extractErrorMessage(error, "Failed to create task"));
    },

    onSettled: () => {
      const remaining = queryClient.isMutating({ mutationKey: MUTATION_KEY });
      if (pendingOps.length === 0 && remaining <= 1) {
        baselineTasks = null;
        queryClient.invalidateQueries({
          queryKey: BOARD_KEY,
        });
      }
    },
  });
};

// Update a task (optimistic + overlap-safe rollback)
export const useUpdateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: MUTATION_KEY,
    scope: BOARD_SCOPE,

    mutationFn: ({ id, updates }: { id: string; updates: UpdateTaskInput }) =>
      updateTask(id, updates),

    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({
        queryKey: BOARD_KEY,
      });

      if (baselineTasks === null) {
        baselineTasks = queryClient.getQueryData<Task[]>(BOARD_KEY) ?? [];
      }

      const op: PendingOp = {
        opId: ++nextOpId,
        apply: (tasks) => reorderTasks(tasks, id, updates),
      };

      pendingOps = [...pendingOps, op];
      queryClient.setQueryData<Task[]>(BOARD_KEY, computeOptimisticTasks());

      return { opId: op.opId };
    },

    onSuccess: (_updatedTask, _variables, context) => {
      if (context?.opId !== undefined) {
        const settledOp = pendingOps.find((op) => op.opId === context.opId);
        if (settledOp && baselineTasks !== null) {
          baselineTasks = settledOp.apply(baselineTasks);
        }
        pendingOps = pendingOps.filter((op) => op.opId !== context.opId);
      }

      toast.success("Task updated");
    },

    onError: (error, _variables, context) => {
      if (context?.opId !== undefined) {
        pendingOps = pendingOps.filter((op) => op.opId !== context.opId);
      }

      if (baselineTasks !== null) {
        queryClient.setQueryData<Task[]>(BOARD_KEY, computeOptimisticTasks());
      }

      toast.error(
        extractErrorMessage(error, "Update failed. Changes restored."),
      );
    },

    onSettled: () => {
      const remaining = queryClient.isMutating({ mutationKey: MUTATION_KEY });
      if (pendingOps.length === 0 && remaining <= 1) {
        baselineTasks = null;
        queryClient.invalidateQueries({
          queryKey: BOARD_KEY,
        });
      }
    },
  });
};

// Delete a task (optimistic + overlap-safe rollback)
export const useDeleteTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: MUTATION_KEY,
    scope: BOARD_SCOPE,

    mutationFn: (id: string) => deleteTask(id),

    onMutate: async (id) => {
      await queryClient.cancelQueries({
        queryKey: BOARD_KEY,
      });

      if (baselineTasks === null) {
        baselineTasks = queryClient.getQueryData<Task[]>(BOARD_KEY) ?? [];
      }

      const op: PendingOp = {
        opId: ++nextOpId,
        apply: (tasks) => removeTaskOptimistically(tasks, id),
      };

      pendingOps = [...pendingOps, op];
      queryClient.setQueryData<Task[]>(BOARD_KEY, computeOptimisticTasks());

      return { opId: op.opId };
    },

    onSuccess: (_result, _id, context) => {
      if (context?.opId !== undefined) {
        const settledOp = pendingOps.find((op) => op.opId === context.opId);
        if (settledOp && baselineTasks !== null) {
          baselineTasks = settledOp.apply(baselineTasks);
        }
        pendingOps = pendingOps.filter((op) => op.opId !== context.opId);
      }

      toast.success("Task deleted successfully");
    },

    onError: (error, _id, context) => {
      if (context?.opId !== undefined) {
        pendingOps = pendingOps.filter((op) => op.opId !== context.opId);
      }

      if (baselineTasks !== null) {
        queryClient.setQueryData<Task[]>(BOARD_KEY, computeOptimisticTasks());
      }

      toast.error(
        extractErrorMessage(error, "Failed to delete task. Changes restored."),
      );
    },

    onSettled: () => {
      const remaining = queryClient.isMutating({ mutationKey: MUTATION_KEY });
      if (pendingOps.length === 0 && remaining <= 1) {
        baselineTasks = null;
        queryClient.invalidateQueries({
          queryKey: BOARD_KEY,
        });
      }
    },
  });
};
