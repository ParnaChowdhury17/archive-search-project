import { cleanOcr, displayTitle, excerpt, pageLabel, type SearchResult } from "@/lib/archive";
import { Highlight } from "./highlight";

type ResultCardProps = {
  result: SearchResult;
  query: string;
  onOpen: () => void;
};

export function ResultCard({ result, query, onOpen }: ResultCardProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="glass-card glass-card-hover group flex w-full flex-col gap-3 p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-500/70 md:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <h3 className="line-clamp-2 text-lg font-bold tracking-tight text-neutral-100 transition-colors group-hover:text-purple-400 md:text-xl">
            {displayTitle(result)}
          </h3>
          <span
            title="How closely this passage matches the meaning of your search"
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-purple-500/20 bg-purple-500/10 px-2.5 py-1 text-xs font-semibold text-purple-300 tabular-nums"
          >
            <span className="size-1.5 rounded-full bg-purple-400" />
            {Math.round(result.similarity * 100)}% match
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-neutral-400">
          {result.date && <time>{result.date}</time>}
          <span>Page {pageLabel(result.page)}</span>
          <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-purple-300">
            {result.year}
          </span>
          {result.keyword_match && (
            <span
              title="This passage contains all of your search words"
              className="rounded border border-teal-400/20 bg-teal-400/10 px-2 py-0.5 text-[10px] text-teal-300"
            >
              Exact words
            </span>
          )}
        </div>

        <p className="line-clamp-3 text-sm leading-relaxed text-neutral-300">
          <Highlight text={excerpt(cleanOcr(result.snippet), query)} query={query} />
        </p>
      </button>
    </li>
  );
}
