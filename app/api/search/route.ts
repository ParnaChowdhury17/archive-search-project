import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { YEARS, type SearchResult } from "@/lib/archive";

// The browser embeds the query (lib/embed.ts) and posts the vector here;
// this route runs the vector search with the server-only Supabase key.

const EMBEDDING_DIM = 384;
const MATCH_COUNT = 150; // candidates fetched before the similarity cut-off
const MIN_SIMILARITY = 0.25;

type MatchRow = Omit<SearchResult, "snippet"> & { chunk_text: string };

let client: SupabaseClient | null = null;

function supabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set");
  client ??= createClient(url, key, { auth: { persistSession: false } });
  return client;
}

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);

  const embedding = body?.embedding;
  if (
    !Array.isArray(embedding) ||
    embedding.length !== EMBEDDING_DIM ||
    !embedding.every((x) => typeof x === "number" && Number.isFinite(x))
  ) {
    return badRequest(`Expected "embedding" to be ${EMBEDDING_DIM} numbers`);
  }

  const year = body.year ?? "all";
  if (year !== "all" && !YEARS.includes(year)) return badRequest("Unknown year");

  try {
    const { data, error } = await supabase().rpc("match_newspaper_chunks", {
      query_embedding: embedding,
      match_count: MATCH_COUNT,
      filter_year: year === "all" ? null : year,
    });
    if (error) throw error;

    const results: SearchResult[] = ((data ?? []) as MatchRow[])
      .filter((row) => row.similarity >= MIN_SIMILARITY)
      .map((row) => ({
        id: row.id,
        page_id: row.page_id,
        year: row.year,
        issue: row.issue,
        page: row.page,
        date: row.date,
        headline: row.headline,
        snippet: row.chunk_text,
        image_url: row.image_url,
        similarity: row.similarity,
      }));

    return NextResponse.json({ results });
  } catch (err) {
    console.error("Search failed:", err);
    return NextResponse.json({ error: "Search failed. Please try again." }, { status: 500 });
  }
}
