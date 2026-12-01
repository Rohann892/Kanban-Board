import { RotateCcw } from "lucide-react";
import { PRIORITIES } from "../types/task";

interface FiltersProps {
  priority: string;
  assignee: string;
  assignees: string[];
  hasFilters: boolean;
  onPriorityChange: (value: string) => void;
  onAssigneeChange: (value: string) => void;
  onClearFilters: () => void;
}

export default function Filters({
  priority,
  assignee,
  assignees,
  hasFilters,
  onPriorityChange,
  onAssigneeChange,
  onClearFilters,
}: FiltersProps) {
  const assigneeOptions =
    assignee !== "all" && !assignees.includes(assignee)
      ? [...assignees, assignee].sort()
      : assignees;

  return (
    <>
      <select
        value={priority}
        onChange={(e) => onPriorityChange(e.target.value)}
        aria-label="Filter by priority"
        className={`input-field capitalize sm:w-40 ${
          priority !== "all" ? "border-[#6366F1]/70 text-[#F8FAFC]" : ""
        }`}
      >
        <option value="all">All priorities</option>
        {PRIORITIES.map((item) => (
          <option key={item} value={item} className="capitalize">
            {item}
          </option>
        ))}
      </select>

      <select
        value={assignee}
        onChange={(e) => onAssigneeChange(e.target.value)}
        aria-label="Filter by assignee"
        className={`input-field sm:w-44 ${
          assignee !== "all" ? "border-[#6366F1]/70 text-[#F8FAFC]" : ""
        }`}
      >
        <option value="all">All assignees</option>
        {assigneeOptions.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>

      {hasFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="btn-secondary flex items-center gap-1.5 border-[#6366F1]/40 text-[#F8FAFC] hover:border-[#6366F1]"
        >
          <RotateCcw size={14} className="text-[#94A3B8]" />
          Clear filters
        </button>
      )}
    </>
  );
}
