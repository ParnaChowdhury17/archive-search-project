import { useEffect, useRef, type ReactNode } from "react";
import { cleanOcr, displayTitle, pageLabel, scanPreviewUrl, searchTerms, type SearchResult } from "@/lib/archive";
import { CloseIcon, ExternalIcon } from "./icons";

type ArticleModalProps = {
  result: SearchResult | null;
  query: string;
  onClose: () => void;
};

// Wrap the search words in <mark> so the reader can find the matching passage.
function highlight(text: string, query: string): ReactNode {
  const terms = searchTerms(query);
  if (terms.length === 0) return text;
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`(\\b(?:${escaped.join("|")})\\w*)`, "giu");
  return text.split(pattern).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded-sm bg-purple-500/25 px-0.5 text-purple-100">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

// A native <dialog>: Escape, focus trapping and the backdrop come built in.
export function ArticleModal({ result, query, onClose }: ArticleModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (result && !el.open) el.showModal();
    if (!result && el.open) el.close();
  }, [result]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()} // backdrop click
      aria-labelledby="article-title"
      className="glass-card m-auto max-h-[85vh] w-[min(48rem,calc(100%-2rem))] overflow-hidden bg-neutral-950/90 p-0 text-neutral-100 shadow-2xl"
    >
      {result && (
        <div className="flex max-h-[85vh] flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-white/10 p-6">
            <div className="space-y-1.5">
              <h2 id="article-title" className="text-xl font-bold tracking-tight text-white md:text-2xl">
                {displayTitle(result)}
              </h2>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-neutral-400">
                {result.date && <span className="font-semibold text-neutral-300">{result.date}</span>}
                <span>Page {pageLabel(result.page)}</span>
                <span className="text-purple-300">{Math.round(result.similarity * 100)}% match</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-1 rounded-lg p-1 text-neutral-400 transition-colors hover:bg-white/5 hover:text-white"
            >
              <CloseIcon className="size-6" />
            </button>
          </header>

          <div className="space-y-6 overflow-y-auto p-6">
            <section className="space-y-2">
              <h3 className="text-xs font-semibold tracking-widest text-neutral-500 uppercase">Transcribed text</h3>
              <p className="rounded-xl border border-white/5 bg-white/[0.02] p-4 text-sm leading-relaxed whitespace-pre-line text-neutral-200">
                {highlight(cleanOcr(result.snippet), query)}
              </p>
              <p className="text-xs text-neutral-500">Machine-transcribed from the scan; spelling errors are likely.</p>
            </section>

            {result.image_url && (
              <section className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-xs font-semibold tracking-widest text-neutral-500 uppercase">Original page</h3>
                  <a
                    href={result.image_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-purple-300 hover:text-purple-200"
                  >
                    Full-size scan <ExternalIcon className="size-3.5" />
                  </a>
                </div>
                <a
                  href={result.image_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block overflow-hidden rounded-xl border border-white/10 bg-neutral-900"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- external IIIF image server */}
                  <img
                    src={scanPreviewUrl(result.image_url)}
                    alt={`Page ${pageLabel(result.page)} of the ${result.date ?? result.year} issue`}
                    loading="lazy"
                    className="w-full"
                  />
                </a>
              </section>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
