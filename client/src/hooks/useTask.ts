import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import toast from "react-hot-toast";

import { getBoard, createTask, updateTask, deleteTask } from "../api/taskApi";

import type { Task, CreateTaskInput, UpdateTaskInput } from "../types/task";

import { reorderTasks } from "../utils/reOrderTask";

export const BOARD_KEY = ["board"] as const;
export const MUTATION_KEY = ["task-mutation"] as const;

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

    mutationFn: (task: CreateTaskInput) => createTask(task),

    onSuccess: () => {
      toast.success("Task created successfully");
    },

    onError: () => {
      toast.error("Failed to create task");
    },

    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: BOARD_KEY,
      }),
  });
};

// Update a task
export const useUpdateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: MUTATION_KEY,

    mutationFn: ({ id, updates }: { id: string; updates: UpdateTaskInput }) =>
      updateTask(id, updates),

    // Optimistic update
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({
        queryKey: BOARD_KEY,
      });

      const previousTasks = queryClient.getQueryData<Task[]>(BOARD_KEY);

      queryClient.setQueryData<Task[]>(BOARD_KEY, (old) =>
        reorderTasks(old ?? [], id, updates),
      );

      return { previousTasks };
    },

    // Rollback if API fails
    onError: (_error, _variables, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(BOARD_KEY, context.previousTasks);
      }

      toast.error("Update failed. Changes restored.");
    },

    onSuccess: () => {
      toast.success("Task updated");
    },

    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: BOARD_KEY,
      }),
  });
};

// Delete a task
export const useDeleteTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: MUTATION_KEY,

    mutationFn: (id: string) => deleteTask(id),

    onSuccess: () => {
      toast.success("Task deleted successfully");
    },

    onError: () => {
      toast.error("Failed to delete task");
    },

    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: BOARD_KEY,
      }),
  });
};
