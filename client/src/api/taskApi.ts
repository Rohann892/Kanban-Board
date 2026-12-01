import api from "./axios";

import type { Task, CreateTaskInput, UpdateTaskInput } from "../types/task";

// Fetch all tasks
export const getBoard = async (): Promise<Task[]> => {
  const response = await api.get<Task[]>("/board");

  return response.data;
};

// Create a task
export const createTask = async (task: CreateTaskInput): Promise<Task> => {
  const response = await api.post<Task>("/tasks", task);

  return response.data;
};

// Update a task
export const updateTask = async (
  id: string,
  updates: UpdateTaskInput,
): Promise<Task> => {
  const response = await api.patch<Task>(`/tasks/${id}`, updates);

  return response.data;
};

// Delete a task
export const deleteTask = async (
  id: string,
): Promise<{ message: string; id: string }> => {
  const response = await api.delete<{
    message: string;
    id: string;
  }>(`/tasks/${id}`);

  return response.data;
};
