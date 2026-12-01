import { Search, X } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export default function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <div className="relative min-w-[200px] flex-1">
      <Search
        size={17}
        className="pointer-events-none absolute left-3 top-3 text-slate-500"
      />

      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search tasks by title..."
        aria-label="Search tasks by title"
        className="input-field pl-10 pr-9"
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2.5 top-2.5 rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
