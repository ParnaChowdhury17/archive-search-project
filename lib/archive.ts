// Types, constants and display helpers shared by the page and the search API.

export const YEARS = [1939, 1944, 1945, 1946] as const;
export type Year = "all" | (typeof YEARS)[number];

export function parseYear(value: string | null): Year {
  const year = Number(value);
  return (YEARS as readonly number[]).includes(year) ? (year as Year) : "all";
}

// One result per newspaper page: its best-matching passage.
export type SearchResult = {
  id: string;
  page_id: string;
  year: number;
  issue: string;
  page: string;
  date: string | null;
  headline: string | null;
  snippet: string;
  image_url: string | null;
  similarity: number; // 0–1, closeness in meaning
  keyword_match: boolean; // the passage contains all the search words
};

// The OCR step sometimes wrapped the transcript in assistant chatter
// ("...Here it is:", "Let me know if I can help...") and markdown marks.
// A lead-in is cut only up to its first colon, and only if it names the OCR step.
const LEAD_IN = /^[^:]{0,250}?\b(?:here it is|here is|extracted|as written|transcri\w*|ocr)\b[^:]{0,80}:\s*/i;
const SIGN_OFF = /\s*(?:please )?let me know if (?:i can|you need)[\s\S]*$/i;

export function cleanOcr(text: string | null): string {
  if (!text) return "";
  return text
    .replace(LEAD_IN, "")
    .replace(SIGN_OFF, "")
    .replace(/\*\*|__/g, "")
    .replace(/(^|\s)#{1,6}\s+/g, "$1")
    .replace(/[ \t]+/g, " ")
    .trim();
}

// The headline, or failing that the opening words of the passage.
export function displayTitle(result: SearchResult): string {
  const headline = cleanOcr(result.headline);
  if (headline) return headline;
  const text = cleanOcr(result.snippet);
  if (!text) return "Untitled clipping";
  const sentence = text.split(/(?<=[.!?])\s/)[0];
  if (sentence.length <= 90) return sentence;
  return text.slice(0, 90).replace(/\s+\S*$/, "") + "…";
}

// "page-003.jpg" -> "3"
export function pageLabel(page: string): string {
  const digits = page.match(/\d+/);
  return digits ? String(Number(digits[0])) : page;
}

// "11 August 1946" -> timestamp, for sorting by date.
export function dateValue(result: SearchResult): number {
  const parsed = result.date ? Date.parse(result.date) : NaN;
  return Number.isNaN(parsed) ? Date.UTC(result.year, 0, 1) : parsed;
}

// Scans are IIIF URLs (.../full/<width>,/0/default.jpg); ask for a smaller copy.
export function scanPreviewUrl(url: string, width = 1200): string {
  return url.replace(/\/full\/(\d+),\//, (match, full) =>
    Number(full) > width ? `/full/${width},/` : match
  );
}

const STOP_WORDS = new Set(["the", "and", "for", "with", "from", "that", "this", "was", "were", "are", "into", "about", "of", "in", "on", "to", "a", "an"]);

// Words of the query worth highlighting in a passage.
export function searchTerms(query: string): string[] {
  return [...new Set(query.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])].filter((w) => !STOP_WORDS.has(w));
}
