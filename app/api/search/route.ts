import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The browser embeds the query (see lib/embed.ts) and posts the vector here.
// This route runs the vector search in Supabase with the server-only key.

const EMBEDDING_DIM = 384;
const MATCH_COUNT = 150; // candidates fetched before the similarity cut-off
const MIN_SIMILARITY = 0.25;

type MatchRow = {
  id: string;
  page_id: string;
  year: number;
  issue: string;
  page: string;
  date: string | null;
  headline: string | null;
  chunk_text: string;
  image_path: string | null;
  image_url: string | null;
  similarity: number;
};

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Server is missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

function isValidEmbedding(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === EMBEDDING_DIM &&
    value.every((x) => typeof x === "number" && Number.isFinite(x))
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || !isValidEmbedding(body.embedding)) {
      return NextResponse.json(
        { error: `Expected { embedding: number[${EMBEDDING_DIM}], year? }` },
        { status: 400 }
      );
    }

    const yearParam = body.year;
    const selectedYear =
      yearParam && yearParam !== "all" ? Number(yearParam) : null;
    if (selectedYear !== null && !Number.isInteger(selectedYear)) {
      return NextResponse.json({ error: "Invalid year parameter" }, { status: 400 });
    }

    const { data, error } = await getSupabase().rpc("match_newspaper_chunks", {
      query_embedding: body.embedding,
      match_count: MATCH_COUNT,
      filter_year: selectedYear,
    });
    if (error) throw new Error(error.message);

    const results = ((data ?? []) as MatchRow[])
      .filter((item) => item.similarity >= MIN_SIMILARITY)
      .map((item) => ({
        id: item.id,
        page_id: item.page_id,
        year: item.year,
        issue: item.issue,
        page: item.page,
        date: item.date,
        headline: item.headline,
        snippet: item.chunk_text,
        image_path: item.image_path,
        image_url: item.image_url,
        similarity: item.similarity,
      }));

    return NextResponse.json({ year: selectedYear, results });
  } catch (err) {
    console.error("Search API error:", err);
    const message = err instanceof Error ? err.message : "Search failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json(
    { error: "Use POST with { embedding, year } — the page embeds the query in the browser." },
    { status: 405 }
  );
}
