import { embedQuery } from "./embed";
import type { SearchResult, Year } from "./archive";

export async function searchArchive(query: string, year: Year): Promise<SearchResult[]> {
  let embedding: number[];
  try {
    embedding = await embedQuery(query);
  } catch (err) {
    console.error("Embedding model failed:", err);
    throw new Error("The search model could not be loaded. Check your connection and try again.");
  }

  const res = await fetch("/api/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, embedding, year }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "Search failed. Please try again.");
  return data.results;
}
