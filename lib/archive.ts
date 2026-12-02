// Types, constants and display helpers shared by the page and the search API.

export const YEARS = [1939, 1944, 1945, 1946] as const;
export type Year = "all" | (typeof YEARS)[number];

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
  similarity: number;
};

// The OCR step sometimes wrapped the transcript in assistant chatter
// ("...Here it is:", "Let me know if I can help...") and markdown bold marks.
const LEAD_IN =
  /^[\s\S]{0,300}?(?:here it is|here is the [a-z ]*text|text extracted from the image(?: using ocr)? is)\s*:\s*/i;
const SIGN_OFF = /\s*(?:please )?let me know if (?:i can|you need)[\s\S]*$/i;

export function cleanOcr(text: string | null): string {
  if (!text) return "";
  return text
    .replace(LEAD_IN, "")
    .replace(SIGN_OFF, "")
    .replace(/\*\*|__/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();
}

// "page-003.jpg" -> "3"
export function pageLabel(page: string): string {
  const digits = page.match(/\d+/);
  return digits ? String(Number(digits[0])) : page;
}

// Scans are IIIF URLs (.../full/<width>,/0/default.jpg); ask for a smaller copy.
export function scanPreviewUrl(url: string, width = 1200): string {
  return url.replace(/\/full\/(\d+),\//, (match, full) =>
    Number(full) > width ? `/full/${width},/` : match
  );
}
