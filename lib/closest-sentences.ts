import { sentences } from "./archive";
import { embedQuery } from "./embed";

const MIN_LENGTH = 25; // shorter pieces are usually OCR debris
const MIN_SIMILARITY = 0.3;

// Indexes of the one or two sentences closest in meaning to the query, found
// in the browser with the same model as the search. Vectors are normalised,
// so the dot product is the cosine similarity.
export async function closestSentences(text: string, query: string): Promise<Set<number>> {
  const parts = sentences(text);
  const q = await embedQuery(query);
  const scores: { i: number; sim: number }[] = [];
  for (const [i, part] of parts.entries()) {
    if (part.trim().length < MIN_LENGTH) continue;
    const v = await embedQuery(part);
    scores.push({ i, sim: v.reduce((sum, x, k) => sum + x * q[k], 0) });
  }
  scores.sort((a, b) => b.sim - a.sim);
  const best = scores[0];
  if (!best || best.sim < MIN_SIMILARITY) return new Set();
  return new Set(scores.filter((s) => s.sim >= best.sim - 0.04).slice(0, 2).map((s) => s.i));
}
