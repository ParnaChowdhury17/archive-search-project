import { YEARS, type Year } from "@/lib/archive";
import { CloseIcon, SearchIcon } from "./icons";

type SearchFormProps = {
  query: string;
  onQueryChange: (query: string) => void;
  year: Year;
  onYearChange: (year: Year) => void;
  onSubmit: () => void;
  onClear: () => void;
  loading: boolean;
};

const YEAR_OPTIONS: Year[] = ["all", ...YEARS];

export function SearchForm({ query, onQueryChange, year, onYearChange, onSubmit, onClear, loading }: SearchFormProps) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="glass-card flex flex-col gap-4 p-4 md:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="glass-input relative flex flex-1 items-center">
          <SearchIcon className="pointer-events-none absolute left-3.5 size-5 text-neutral-500" />
          <input
            type="text"
            enterKeyHint="search"
            aria-label="Search the archive"
            placeholder="e.g. anti-colonial movements, independence negotiations…"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            className="w-full bg-transparent py-3.5 pr-10 pl-11 text-sm text-white outline-none placeholder:text-neutral-500 md:text-base"
          />
          {query && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear search"
              className="absolute right-2 rounded-md p-1.5 text-neutral-400 transition-colors hover:text-neutral-200"
            >
              <CloseIcon className="size-4" />
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="gradient-border group relative flex items-center justify-center gap-2 overflow-hidden rounded-xl px-6 py-3.5 text-sm font-medium text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 md:text-base"
        >
          <span className="absolute inset-0 bg-white/5 opacity-0 transition-opacity group-hover:opacity-100" />
          Search
        </button>
      </div>

      <div role="group" aria-label="Filter by year" className="flex flex-wrap gap-2">
        {YEAR_OPTIONS.map((option) => {
          const selected = option === year;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => onYearChange(option)}
              className={`rounded-full border px-3.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                selected
                  ? "border-purple-400/40 bg-gradient-to-r from-purple-500/25 via-indigo-500/25 to-teal-500/25 text-white"
                  : "border-white/10 bg-white/[0.02] text-neutral-400 hover:border-white/20 hover:text-neutral-200"
              }`}
            >
              {option === "all" ? "All years" : option}
            </button>
          );
        })}
      </div>
    </form>
  );
}
