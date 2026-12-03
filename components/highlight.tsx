import { searchTerms, termPattern } from "@/lib/archive";

// Wraps the search words in <mark> so the reader can see why a passage matched.
export function Highlight({ text, query }: { text: string; query: string }) {
  const pattern = termPattern(searchTerms(query));
  if (!pattern) return text;
  return text.split(pattern).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded-sm bg-purple-500/25 px-0.5 font-semibold text-purple-100">
        {part}
      </mark>
    ) : (
      part
    )
  );
}
