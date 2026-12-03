import { useEffect, useRef, useState } from "react";
import { cleanOcr, displayTitle, pageLabel, scanPreviewUrl, sentences, type SearchResult } from "@/lib/archive";
import { closestSentences } from "@/lib/closest-sentences";
import { Highlight } from "./highlight";
import { CloseIcon, ExternalIcon } from "./icons";

type ArticleModalProps = {
  result: SearchResult | null;
  query: string;
  onClose: () => void;
};

// A native <dialog>: Escape, focus trapping and the backdrop come built in.
export function ArticleModal({ result, query, onClose }: ArticleModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const text = result ? cleanOcr(result.snippet) : "";
  // Sentences closest in meaning to the search, keyed by the passage they belong to.
  const [closest, setClosest] = useState<{ text: string; indexes: Set<number> } | null>(null);

  useEffect(() => {
    if (!text || !query) return;
    let cancelled = false;
    closestSentences(text, query)
      .then((indexes) => !cancelled && setClosest({ text, indexes }))
      .catch((err) => console.error("Could not rank sentences:", err));
    return () => {
      cancelled = true;
    };
  }, [text, query]);

  const meaningMatches = closest?.text === text ? closest.indexes : null;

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
                {sentences(text).map((sentence, i) =>
                  meaningMatches?.has(i) ? (
                    <span
                      key={i}
                      className="rounded bg-teal-400/10 text-teal-50 underline decoration-teal-400/60 decoration-2 underline-offset-4"
                    >
                      <Highlight text={sentence} query={query} />
                    </span>
                  ) : (
                    <Highlight key={i} text={sentence} query={query} />
                  )
                )}
              </p>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-sm bg-purple-500/50" /> Your search words
                </span>
                {meaningMatches?.size !== 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-3 rounded bg-teal-400/70" />
                    {meaningMatches ? "Closest in meaning" : "Finding the closest sentences…"}
                  </span>
                )}
                <span>Machine-transcribed; spelling errors are likely.</span>
              </p>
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
