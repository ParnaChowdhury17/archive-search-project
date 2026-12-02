"use client";

import { useEffect, useRef, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { ArticleModal } from "@/components/article-modal";
import { ResultCard } from "@/components/result-card";
import { SearchForm } from "@/components/search-form";
import type { SearchResult, Year } from "@/lib/archive";
import { loadEmbedder } from "@/lib/embed";
import { searchArchive } from "@/lib/search";

const EXAMPLES = ["Quit India movement", "Bengal famine", "INA trials", "End of the Second World War"];

type Status = "idle" | "loading" | "done" | "error";

export default function Home() {
  const [query, setQuery] = useState("");
  const [year, setYear] = useState<Year>("all");
  const [status, setStatus] = useState<Status>("idle");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState<{ query: string; year: Year }>({ query: "", year: "all" });
  const [selected, setSelected] = useState<SearchResult | null>(null);
  const [modelReady, setModelReady] = useState(false);
  // Bumped on every search or clear, so a slower, older response is ignored.
  const requestId = useRef(0);

  // Download the model as soon as the page opens, so the first search is quick.
  useEffect(() => {
    loadEmbedder()
      .then(() => setModelReady(true))
      .catch((err) => console.error("Embedding model failed to load:", err));
  }, []);

  async function runSearch(rawQuery: string, searchYear: Year) {
    const q = rawQuery.trim();
    if (!q) return;

    const id = ++requestId.current;
    setStatus("loading");
    setError("");
    setSearched({ query: q, year: searchYear });

    try {
      const found = await searchArchive(q, searchYear);
      if (id !== requestId.current) return;
      setResults(found);
      setStatus("done");
      setModelReady(true);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(err instanceof Error ? err.message : "Search failed. Please try again.");
      setStatus("error");
    }
  }

  function changeYear(next: Year) {
    setYear(next);
    if (status !== "idle") runSearch(searched.query, next); // re-run the current search
  }

  function clear() {
    requestId.current++;
    setQuery("");
    setResults([]);
    setError("");
    setStatus("idle");
  }

  const yearSuffix = searched.year === "all" ? "" : ` in ${searched.year}`;

  return (
    <div className="bg-grid relative flex min-h-screen flex-col overflow-hidden text-neutral-100 selection:bg-purple-500/30 selection:text-purple-200">
      {/* Background glow */}
      <div className="pointer-events-none absolute top-[-10%] left-[-10%] h-[50%] w-[50%] rounded-full bg-purple-900/10 blur-[120px]" />
      <div className="pointer-events-none absolute right-[-10%] bottom-[-10%] h-[50%] w-[50%] rounded-full bg-teal-900/10 blur-[120px]" />

      <AppHeader />

      <main className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-12 md:py-20">
        <header className="mb-12 text-center">
          <h1 className="mb-4 text-4xl leading-tight font-extrabold tracking-tight md:text-6xl">
            Explore History <br className="sm:hidden" />
            <span className="gradient-text font-black">Semantically</span>
          </h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-neutral-400 md:text-base">
            Search the Amrita Bazar Patrika archives (1939–1946) by meaning, not just keywords.
          </p>
        </header>

        <SearchForm
          query={query}
          onQueryChange={setQuery}
          year={year}
          onYearChange={changeYear}
          onSubmit={() => runSearch(query, year)}
          onClear={clear}
          loading={status === "loading"}
        />

        <section aria-live="polite" className="mt-10">
          {status === "idle" && (
            <div className="text-center">
              <p className="text-xs font-semibold tracking-widest text-neutral-500 uppercase">Try a search</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {EXAMPLES.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => {
                      setQuery(example);
                      runSearch(example, year);
                    }}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5 text-sm text-neutral-300 backdrop-blur transition-colors hover:border-purple-400/40 hover:text-purple-200"
                  >
                    {example}
                  </button>
                ))}
              </div>
              {!modelReady && (
                <p className="mt-8 text-xs text-neutral-500">Preparing the search model (about 23 MB, first visit only)…</p>
              )}
            </div>
          )}

          {status === "loading" && (
            <div>
              <p className="mb-4 px-1 text-sm text-neutral-400">
                {modelReady ? "Scanning historical clippings…" : "Loading the search model (first visit only)…"}
              </p>
              <ul className="space-y-4" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <li key={i} className="glass-card animate-pulse p-6">
                    <div className="h-5 w-3/4 rounded bg-white/10" />
                    <div className="mt-3 h-3 w-40 rounded bg-white/5" />
                    <div className="mt-4 h-3 w-full rounded bg-white/5" />
                    <div className="mt-2 h-3 w-5/6 rounded bg-white/5" />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {status === "error" && (
            <div role="alert" className="glass-card border-red-500/20 bg-red-500/5 p-6 text-center">
              <h2 className="font-semibold text-white">Search interrupted</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-neutral-400">{error}</p>
              <button
                type="button"
                onClick={() => runSearch(searched.query, searched.year)}
                className="mt-4 rounded-lg border border-white/10 bg-neutral-900 px-4 py-2 text-xs font-semibold text-neutral-300 transition-colors hover:bg-neutral-800"
              >
                Try again
              </button>
            </div>
          )}

          {status === "done" && results.length === 0 && (
            <div className="glass-card p-10 text-center">
              <h2 className="font-semibold text-neutral-200">No matches found</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-neutral-400">
                Nothing matched &ldquo;{searched.query}&rdquo;{yearSuffix}. Try describing it differently
                {searched.year !== "all" && " or searching all years"}.
              </p>
            </div>
          )}

          {status === "done" && results.length > 0 && (
            <>
              <div className="mb-4 flex items-baseline justify-between gap-4 px-1 text-sm text-neutral-400">
                <p>
                  <span className="font-semibold text-purple-400 tabular-nums">{results.length}</span>{" "}
                  matches for &ldquo;{searched.query}&rdquo;{yearSuffix}
                </p>
                <p className="hidden text-xs text-neutral-500 sm:block">Best matches first</p>
              </div>
              <ul className="space-y-4">
                {results.map((result) => (
                  <ResultCard key={result.id} result={result} onOpen={() => setSelected(result)} />
                ))}
              </ul>
            </>
          )}
        </section>
      </main>

      <footer className="relative border-t border-white/5 bg-neutral-950/20 px-6 py-8 text-center text-xs text-neutral-500 backdrop-blur-sm">
        <p>Page scans: British Library, Endangered Archives Programme (EAP262).</p>
        <p className="mt-1.5 text-[10px] text-neutral-600">Text is machine-transcribed and may contain errors.</p>
      </footer>

      <ArticleModal result={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
