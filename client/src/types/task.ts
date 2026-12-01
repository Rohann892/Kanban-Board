export type Priority = "low" | "medium" | "high";

export type Status = "Backlog" | "Todo" | "In Progress" | "Done";

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  assignee: string;
  status: Status;
  position: number;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  description: string;
  priority: Priority;
  assignee: string;
  status: Status;
}

export type UpdateTaskInput = Partial<Omit<Task, "id" | "updatedAt">>;

export const STATUSES: Status[] = ["Backlog", "Todo", "In Progress", "Done"];

export const PRIORITIES: Priority[] = ["low", "medium", "high"];
