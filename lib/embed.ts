// Turns a query into a 384-number vector in the visitor's browser, with the
// same library, model and settings that produced the stored chunk vectors.
// The model (~23 MB, quantized) is downloaded once and cached by the browser.

const TRANSFORMERS_URL = "https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2";
const MODEL = "Xenova/all-MiniLM-L6-v2";

type Extractor = (
  text: string,
  options: { pooling: "mean"; normalize: boolean }
) => Promise<{ data: Float32Array }>;

type Transformers = {
  env: { allowLocalModels: boolean };
  pipeline: (task: string, model: string) => Promise<Extractor>;
};

// Imported from the CDN at runtime so the bundler skips the library's
// Node-only dependencies (sharp, onnxruntime-node).
const importFromUrl = new Function("url", "return import(url)") as (
  url: string
) => Promise<Transformers>;

let extractor: Promise<Extractor> | null = null;

export function loadEmbedder(): Promise<Extractor> {
  extractor ??= importFromUrl(TRANSFORMERS_URL)
    .then(({ pipeline, env }) => {
      env.allowLocalModels = false;
      return pipeline("feature-extraction", MODEL);
    })
    .catch((err) => {
      extractor = null; // retry on the next call
      throw err;
    });
  return extractor;
}

export async function embedQuery(text: string): Promise<number[]> {
  const run = await loadEmbedder();
  const output = await run(text, { pooling: "mean", normalize: true });
  return Array.from(output.data);
}
