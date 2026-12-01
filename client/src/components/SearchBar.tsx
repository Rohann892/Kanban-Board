import { Search, X } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export default function SearchBar({ value, onChange }: SearchBarProps) {
  const isActive = value.trim() !== "";

  return (
    <div className="relative min-w-[200px] flex-1">
      <Search
        size={16}
        className={`pointer-events-none absolute left-3 top-2.5 transition-colors ${
          isActive ? "text-[#6366F1]" : "text-[#94A3B8]"
        }`}
      />

      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search tasks by title..."
        aria-label="Search tasks by title"
        className={`input-field pl-9 pr-9 ${
          isActive ? "border-[#6366F1]/70" : ""
        }`}
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2.5 top-2 rounded p-0.5 text-[#94A3B8] transition-colors hover:bg-[#1E293B] hover:text-[#F8FAFC]"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
