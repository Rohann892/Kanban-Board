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
  Filter,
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
      color: "text-[#6366F1]",
    },
    {
      label: "Todo",
      value: tasks.filter((t) => t.status === "Todo").length,
      icon: ListTodo,
      color: "text-[#94A3B8]",
    },
    {
      label: "In Progress",
      value: tasks.filter((t) => t.status === "In Progress").length,
      icon: Clock,
      color: "text-[#FBBF24]",
    },
    {
      label: "Completed",
      value: tasks.filter((t) => t.status === "Done").length,
      icon: CircleCheck,
      color: "text-[#34D399]",
    },
  ];

  return (
    <div className="min-h-screen bg-[#0B1120] text-[#F8FAFC]">
      {/* Navbar */}
      <header
        className="sticky top-0 z-30 border-b border-[#334155]/80
                bg-[#111827]/95 px-5 py-3.5 backdrop-blur-sm"
      >
        <div
          className="mx-auto flex max-w-[1600px]
                    flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#6366F1]/30 bg-[#6366F1]/15 text-[#6366F1]">
              <LayoutDashboard size={19} />
            </div>

            <div>
              <h1 className="text-base font-semibold tracking-tight text-[#F8FAFC]">
                Kanban Workspace
              </h1>

              <p className="text-xs text-[#94A3B8]">
                Collaborative task management
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSimulateNextFailure(!simulateArmed)}
              title="Arm x-simulate-failure header for the next write request to test optimistic rollback"
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                simulateArmed
                  ? "border-[#FBBF24]/50 bg-[#FBBF24]/10 text-[#FBBF24]"
                  : "border-[#334155] bg-[#1E293B] text-[#94A3B8] hover:border-[#475569] hover:text-[#F8FAFC]"
              }`}
            >
              <AlertTriangle size={13} />
              {simulateArmed ? "Next update will fail" : "Simulate failure"}
            </button>

            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                isConnected
                  ? "border-[#34D399]/25 bg-[#34D399]/10 text-[#34D399]"
                  : "border-[#F87171]/25 bg-[#F87171]/10 text-[#F87171]"
              }`}
            >
              {isConnected ? <Wifi size={13} /> : <WifiOff size={13} />}
              {isConnected ? "Live connection" : "Reconnecting"}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-6 md:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6366F1]">
              Workspace / Projects
            </p>

            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#F8FAFC]">
              Project Board
            </h2>

            <p className="mt-1 text-sm text-[#94A3B8]">
              Manage, organize and track your team&apos;s work.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isPending && (
              <span className="text-xs font-medium text-[#94A3B8]">
                Syncing...
              </span>
            )}

            <button
              type="button"
              onClick={() => openCreateModal("Backlog")}
              disabled={isLoading || isError}
              className="btn-primary flex items-center gap-2"
            >
              <Plus size={16} />
              New Task
            </button>
          </div>
        </div>

        {/* Statistics */}
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#334155]/90
                            bg-[#111827] p-4 transition-colors hover:border-[#475569]"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#94A3B8]">
                  {stat.label}
                </p>

                <stat.icon size={17} className={stat.color} />
              </div>

              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-[#F8FAFC]">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Search and filters */}
        <div
          className={`mb-5 flex flex-wrap items-center gap-3 rounded-xl border
                    bg-[#111827] p-3 transition-colors ${
                      hasFilters
                        ? "border-[#6366F1]/50"
                        : "border-[#334155]/90"
                    }`}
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
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-[#FBBF24]/25 bg-[#FBBF24]/10 px-3 py-2 text-xs text-[#FBBF24]">
            <Filter size={13} className="shrink-0" />
            <span>
              Filters active: showing {filteredTasks.length} of {tasks.length}{" "}
              tasks. Drag and drop is paused until filters are cleared.
            </span>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-xl border border-[#334155]/80 bg-[#111827] py-20 text-center text-sm text-[#94A3B8]">
            Loading your board...
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-[#F87171]/30 bg-[#F87171]/10 p-6">
            <p className="text-sm text-[#F87171]">{error.message}</p>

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

        <footer className="mt-10 border-t border-[#334155]/50 pt-6 text-center text-xs text-[#94A3B8]/70">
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
