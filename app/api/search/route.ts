import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { YEARS, type SearchResult } from "@/lib/archive";

// The browser embeds the query (lib/embed.ts) and posts the vector and the
// query text here. The database function search_archive combines meaning
// (vector) and exact-word (full-text) matches and returns one row per page.
//
// It uses the publishable key, which can only call search_archive: the tables
// themselves are closed by row-level security.

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_2Kf6MJQhx43BsaoGYpuD1g_6aHe8ahU";

const EMBEDDING_DIM = 384;
const MAX_QUERY_LENGTH = 200;
const MAX_RESULTS = 60;
const RATE_LIMIT = { requests: 30, windowMs: 60_000 }; // per visitor IP

let client: SupabaseClient | null = null;

function supabase() {
  if (!SUPABASE_URL) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set");
  client ??= createClient(SUPABASE_URL, PUBLISHABLE_KEY, { auth: { persistSession: false } });
  return client;
}

// Best effort: each server instance keeps its own counts.
const recentRequests = new Map<string, number[]>();

function isRateLimited(ip: string) {
  const now = Date.now();
  const recent = (recentRequests.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  recent.push(now);
  if (recentRequests.size > 10_000) recentRequests.clear();
  recentRequests.set(ip, recent);
  return recent.length > RATE_LIMIT.requests;
}

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "Too many searches. Please wait a minute and try again." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);

  const embedding = body?.embedding;
  if (
    !Array.isArray(embedding) ||
    embedding.length !== EMBEDDING_DIM ||
    !embedding.every((x) => typeof x === "number" && Number.isFinite(x))
  ) {
    return badRequest(`Expected "embedding" to be ${EMBEDDING_DIM} numbers`);
  }

  const query = typeof body.query === "string" ? body.query.trim().slice(0, MAX_QUERY_LENGTH) : "";

  const year = body.year ?? "all";
  if (year !== "all" && !YEARS.includes(year)) return badRequest("Unknown year");

  try {
    const { data, error } = await supabase().rpc("search_archive", {
      query_embedding: embedding,
      query_text: query,
      filter_year: year === "all" ? null : year,
      match_count: MAX_RESULTS,
    });
    if (error) throw error;

    const results: SearchResult[] = (data ?? []).map((row: SearchResult & { chunk_text: string }) => ({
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
      keyword_match: row.keyword_match,
    }));

    return NextResponse.json({ results });
  } catch (err) {
    console.error("Search failed:", err);
    return NextResponse.json({ error: "Search failed. Please try again." }, { status: 500 });
  }
}
