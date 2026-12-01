import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useIsMutating } from "@tanstack/react-query";

import {
  AlertTriangle,
  LayoutDashboard,
  Plus,
  Wifi,
  WifiOff,
  ListTodo,
  Clock,
  CircleCheck,
  Layers,
} from "lucide-react";

import {
  useTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  MUTATION_KEY,
} from "../hooks/useTask";

import { useSSE } from "../hooks/useSSE";
import {
  getSimulateNextFailure,
  setSimulateNextFailure,
  subscribeSimulateFailure,
} from "../api/axios";

import KanbanBoard from "../components/KanbanBoard";
import TaskModal from "../components/TaskModel";
import SearchBar from "../components/SearchBar";
import Filters from "../components/Filters";

import { PRIORITIES } from "../types/task";

import type {
  Task,
  Status,
  Priority,
  CreateTaskInput,
  UpdateTaskInput,
} from "../types/task";

export default function BoardPage() {
  const { data: tasks = [], isLoading, isError, error, refetch } = useTasks();

  const { isConnected } = useSSE();

  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask();
  const deleteMutation = useDeleteTask();

  const pendingMutations = useIsMutating({
    mutationKey: MUTATION_KEY,
  });

  const isPending = pendingMutations > 0;
  const isModalPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  const [simulateArmed, setSimulateArmed] = useState<boolean>(() =>
    getSimulateNextFailure(),
  );

  useEffect(() => {
    return subscribeSimulateFailure(setSimulateArmed);
  }, []);

  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("search") ?? "";
  const rawPriority = searchParams.get("priority") ?? "all";
  const priority = PRIORITIES.includes(rawPriority as Priority)
    ? rawPriority
    : "all";
  const assignee = searchParams.get("assignee") ?? "all";

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<Status>("Backlog");

  const updateFilter = (key: string, value: string) => {
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);

        if (!value || value === "all") {
          params.delete(key);
        } else {
          params.set(key, value);
        }

        return params;
      },
      { replace: true },
    );
  };

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const assignees = [
    ...new Set(tasks.map((task) => task.assignee).filter(Boolean)),
  ].sort();

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(search.toLowerCase().trim());

    const matchesPriority = priority === "all" || task.priority === priority;

    const matchesAssignee = assignee === "all" || task.assignee === assignee;

    return matchesSearch && matchesPriority && matchesAssignee;
  });

  const hasFilters =
    search.trim() !== "" || priority !== "all" || assignee !== "all";

  const openCreateModal = (status: Status) => {
    setSelectedTask(null);
    setDefaultStatus(status);
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setSelectedTask({ ...task });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedTask(null);
  };

  const handleSave = (data: CreateTaskInput) => {
    if (isModalPending) return;

    if (selectedTask) {
      // Send only fields the user actually changed.
      // This avoids overwriting unrelated remote changes.
      const updates: UpdateTaskInput = {};

      if (data.title !== selectedTask.title) updates.title = data.title;
      if (data.description !== selectedTask.description)
        updates.description = data.description;
      if (data.priority !== selectedTask.priority)
        updates.priority = data.priority;
      if (data.assignee !== selectedTask.assignee)
        updates.assignee = data.assignee;
      if (data.status !== selectedTask.status) updates.status = data.status;

      if (Object.keys(updates).length === 0) {
        closeModal();
        return;
      }

      updateMutation.mutate(
        {
          id: selectedTask.id,
          updates,
        },
        {
          onSuccess: closeModal,
        },
      );
    } else {
      createMutation.mutate(data, {
        onSuccess: closeModal,
      });
    }
  };

  const handleDelete = (id: string) => {
    if (isModalPending) return;

    deleteMutation.mutate(id, {
      onSuccess: closeModal,
    });
  };

  const stats = [
    {
      label: "Total tasks",
      value: tasks.length,
      icon: Layers,
      color: "text-indigo-400",
    },
    {
      label: "Todo",
      value: tasks.filter((t) => t.status === "Todo").length,
      icon: ListTodo,
      color: "text-blue-400",
    },
    {
      label: "In Progress",
      value: tasks.filter((t) => t.status === "In Progress").length,
      icon: Clock,
      color: "text-amber-400",
    },
    {
      label: "Completed",
      value: tasks.filter((t) => t.status === "Done").length,
      icon: CircleCheck,
      color: "text-emerald-400",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Navbar */}
      <header
        className="border-b border-slate-800
                bg-slate-900/70 px-5 py-4"
      >
        <div
          className="mx-auto flex max-w-[1600px]
                    flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-600 p-3">
              <LayoutDashboard size={23} />
            </div>

            <div>
              <h1 className="text-xl font-bold">Kanban Workspace</h1>

              <p className="text-xs text-slate-400">
                Collaborative task management
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSimulateNextFailure(!simulateArmed)}
              title="Arm x-simulate-failure header for the next write request to test optimistic rollback"
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                simulateArmed
                  ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
                  : "border-slate-700 bg-slate-800/80 text-slate-400 hover:border-slate-600 hover:text-slate-200"
              }`}
            >
              <AlertTriangle size={13} />
              {simulateArmed ? "Next update will fail" : "Simulate failure"}
            </button>

            <div
              className={`flex items-center gap-2
                        rounded-full px-3 py-1.5 text-xs
                        ${
                          isConnected
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-red-500/10 text-red-400"
                        }`}
            >
              {isConnected ? <Wifi size={14} /> : <WifiOff size={14} />}

              {isConnected ? "Live connection" : "Reconnecting"}
            </div>
          </div>
        </div>
      </header>

      <main
        className="mx-auto max-w-[1600px]
                px-4 py-6 md:px-8"
      >
        <div
          className="mb-6 flex flex-wrap
                    items-center justify-between gap-3"
        >
          <div>
            <p
              className="text-xs font-semibold uppercase
                            tracking-widest text-indigo-400"
            >
              Workspace / Projects
            </p>

            <h2
              className="mt-2 text-3xl font-bold
                            tracking-tight"
            >
              Project Board
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Manage, organize and track your team&apos;s work.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isPending && (
              <span className="text-xs text-indigo-400">Syncing...</span>
            )}

            <button
              type="button"
              onClick={() => openCreateModal("Backlog")}
              disabled={isLoading || isError}
              className="btn-primary flex items-center gap-2"
            >
              <Plus size={18} />
              New Task
            </button>
          </div>
        </div>

        {/* Statistics */}
        <div
          className="mb-6 grid grid-cols-2
                    gap-3 lg:grid-cols-4"
        >
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-800
                            bg-slate-900 p-4"
            >
              <div
                className="flex items-center
                                justify-between"
              >
                <p className="text-sm text-slate-400">{stat.label}</p>

                <stat.icon size={19} className={stat.color} />
              </div>

              <p className="mt-3 text-3xl font-bold">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Search and filters */}
        <div
          className="mb-6 flex flex-wrap items-center
                    gap-3 rounded-xl border border-slate-800
                    bg-slate-900 p-3"
        >
          <SearchBar
            value={search}
            onChange={(value) => updateFilter("search", value)}
          />

          <Filters
            priority={priority}
            assignee={assignee}
            assignees={assignees}
            hasFilters={hasFilters}
            onPriorityChange={(value) => updateFilter("priority", value)}
            onAssigneeChange={(value) => updateFilter("assignee", value)}
            onClearFilters={clearFilters}
          />
        </div>

        {hasFilters && (
          <p className="mb-4 text-xs text-amber-400">
            Clear filters to enable drag and drop. Showing{" "}
            {filteredTasks.length} of {tasks.length} tasks.
          </p>
        )}

        {isLoading ? (
          <div
            className="py-20 text-center
                        text-slate-400"
          >
            Loading your board...
          </div>
        ) : isError ? (
          <div
            className="rounded-xl border
                        border-red-500/30 bg-red-500/5 p-6"
          >
            <p className="text-red-400">{error.message}</p>

            <button
              type="button"
              onClick={() => refetch()}
              className="btn-secondary mt-4"
            >
              Retry
            </button>
          </div>
        ) : (
          <KanbanBoard
            tasks={filteredTasks}
            onTaskClick={openEditModal}
            onAddTask={openCreateModal}
            onMoveTask={(id, updates) => {
              if (!hasFilters) {
                updateMutation.mutate({
                  id,
                  updates,
                });
              }
            }}
            disabled={hasFilters}
          />
        )}

        <footer
          className="mt-8 text-center
                    text-xs text-slate-600"
        >
          Kanban Workspace · Real-time collaborative board
        </footer>
      </main>

      {modalOpen && (
        <TaskModal
          task={selectedTask}
          defaultStatus={defaultStatus}
          onClose={closeModal}
          onSave={handleSave}
          onDelete={handleDelete}
          isPending={isModalPending}
        />
      )}
    </div>
  );
}
