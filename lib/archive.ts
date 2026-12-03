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
const LEAD_IN =
  /^[^:]{0,250}?\b(?:here it is|here is|extracted|as written|as follows|following text|transcri\w*|ocr)\b[^:]{0,80}:\s*/i;
const SIGN_OFF =
  /\s*(?:(?:please )?let me know if (?:i can|you need)|the rest of the text is (?:too|not)\b|(?:please )?note that (?:the |this )?(?:extracted |transcribed |above )?text\b|[^.]*\b(?:due to the|because of the|given the) (?:image|scan) quality)[\s\S]*$/i;
// "(rest of the text is too blurry to read)" mid-passage: drop just the note.
const GAP_NOTE = /\s*(?:[([]|^)(?:the )?rest of the text\b[^)\]]{0,120}[)\]]/gi;

// Passages that open by describing the image ("The image is too blurry...
// However, I can attempt..."): drop those opening sentences.
const STARTS_WITH_NARRATION = /^\s*(?:the image|this image|the newspaper page|the page|the text|i (?:can|will|cannot))\b/i;
const NARRATION =
  /\b(?:the image|this image|blurry|legible|extract\w*|i can|i will|i cannot|i can't|please (?:note|provide)|quality|attempt\w*|vintage newspaper|divided into|showcasing|challenging|appears in the image|visible text|following text)\b/i;
const FIRST_SENTENCE = /^[^.!?:]*[.!?:](?:\s+|$)/;

function stripNarration(text: string): string {
  if (!STARTS_WITH_NARRATION.test(text)) return text;
  let rest = text;
  for (let i = 0; i < 8; i++) {
    const sentence = rest.match(FIRST_SENTENCE)?.[0];
    if (!sentence || !NARRATION.test(sentence)) break;
    rest = rest.slice(sentence.length);
  }
  return rest;
}

export function cleanOcr(text: string | null): string {
  if (!text) return "";
  return stripNarration(text.trim())
    .replace(LEAD_IN, "")
    .replace(SIGN_OFF, "")
    .replace(GAP_NOTE, "")
    .replace(/\*\*|__/g, "")
    .replace(/(^|\s)#{1,6}\s+/g, "$1")
    .replace(/\b(?:Top|Bottom|Middle|Left|Right) Section\s*:?\s*|\bArticles and Headlines\s*/g, "")
    .replace(/\b(\w+)(?:\s+\1\b){3,}/gi, "$1") // "WANTED WANTED WANTED WANTED" -> "WANTED"
    .replace(/[ \t]+/g, " ")
    .trim();
}

// Masthead, dateline and edition lines are not article headlines.
const NOT_A_HEADLINE =
  /AMRITA|PATRIKA|PUBLISHED|BI-WEEKLY|EDITION|VOL\.|SUBSCRIPTION|ANNAS|CHRONICLE|\b(?:MON|TUES|WEDNES|THURS|FRI|SATUR|SUN)DAY\b|\b19\d\d\b/i;
const MASTHEAD = /AMRITA\s*BAZAA?R\s*PATRIKA|BI-WEEKLY|PUBLISHED SIMULTANEOUSLY FROM \w+ AND \w+|TOWN EDITION/gi;
// Two or more fully capitalised words (no lowercase letter right after): how
// headlines appear in the OCR text.
const CAPS_RUN = /[A-Z][A-Z0-9'’"&!?(),-]*(?![a-z])(?:\s+[A-Z0-9][A-Z0-9'’"&!?(),-]*(?![a-z])){1,}/g;

function shorten(text: string, max = 100) {
  return text.length <= max ? text : text.slice(0, max).replace(/\s+\S*$/, "") + "…";
}

// The headline; failing that, the first headline-like line of the passage;
// failing that, its opening words.
export function displayTitle(result: SearchResult): string {
  const headline = cleanOcr(result.headline);
  if (headline && !NOT_A_HEADLINE.test(headline)) return shorten(headline);

  const text = cleanOcr(result.snippet).replace(MASTHEAD, " ").replace(/\s+/g, " ").trim();
  for (const segment of text.split(/(?<=[.!?:;])\s+/)) {
    for (const [run] of segment.matchAll(CAPS_RUN)) {
      // Drop a trailing stray capital: OCR splits words like "W hile".
      const candidate = run.replace(/\s+[B-HJ-Z]$/, "").replace(/[\s.,:;-]+$/, "");
      if (candidate.length >= 12 && !NOT_A_HEADLINE.test(candidate)) return shorten(candidate);
    }
  }

  if (headline) return shorten(headline);
  const opening = text.replace(/^[\s.,:;-]+/, "");
  if (!opening) return "Untitled clipping";
  const sentence = opening.split(/(?<=[.!?])\s/)[0];
  return shorten(sentence.length >= 20 ? sentence : opening, 90);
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

// Matches any search word, plus its endings ("famine" -> "famines").
export function termPattern(terms: string[]): RegExp | null {
  if (terms.length === 0) return null;
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`(\\b(?:${escaped.join("|")})\\w*)`, "giu");
}

// The passage from shortly before the first search word, so a card's preview
// shows why it matched rather than the page's masthead.
export function excerpt(text: string, query: string): string {
  const pattern = termPattern(searchTerms(query));
  const first = pattern ? text.search(pattern) : -1;
  if (first < 120) return text;
  const start = text.lastIndexOf(" ", first - 60);
  return "…" + text.slice(start + 1);
}

// The passage split into sentences (separators kept, so joining restores it).
export function sentences(text: string): string[] {
  return text.match(/[^.!?]+(?:[.!?]+["'’”)]*|$)\s*/g) ?? [text];
}
