// Turns a search query into a 384-dimension vector in the visitor's browser.
// Uses the same library, model and settings as scripts/06_generate_embeddings.js,
// so query vectors match the chunk vectors stored in Supabase. No API key or
// paid inference service is involved: the model files (~23 MB, quantized) are
// downloaded once from the Hugging Face Hub and cached by the browser.

const TRANSFORMERS_URL =
  "https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2";
const MODEL_NAME = "Xenova/all-MiniLM-L6-v2";

type Extractor = (
  text: string,
  options: { pooling: "mean"; normalize: boolean }
) => Promise<{ data: Float32Array }>;

let extractorPromise: Promise<Extractor> | null = null;

// Load the library from the CDN at runtime so the bundler does not try to
// include its Node-only dependencies (sharp, onnxruntime-node).
type TransformersModule = {
  env: { allowLocalModels: boolean };
  pipeline: (task: string, model: string) => Promise<Extractor>;
};

const importFromUrl = new Function("url", "return import(url)") as (
  url: string
) => Promise<TransformersModule>;

export function loadEmbedder(): Promise<Extractor> {
  if (!extractorPromise) {
    extractorPromise = importFromUrl(TRANSFORMERS_URL)
      .then(({ pipeline, env }) => {
        env.allowLocalModels = false;
        return pipeline("feature-extraction", MODEL_NAME);
      })
      .catch((err) => {
        extractorPromise = null; // allow a retry on the next search
        throw err;
      });
  }
  return extractorPromise;
}

export async function embedQuery(text: string): Promise<number[]> {
  const extractor = await loadEmbedder();
  const output = await extractor(text, { pooling: "mean", normalize: true });
  return Array.from(output.data);
}
