// Turns a query into a 384-number vector in the visitor's browser, with the
// same library, model and settings that produced the stored chunk vectors.
// The library and model (~23 MB, quantized) are served from this site's own
// public/ folder, so search does not depend on a CDN or the Hugging Face Hub.
// The browser caches the model after the first visit.

const TRANSFORMERS_DIR = "/transformers/2.17.2/";
const MODEL = "Xenova/all-MiniLM-L6-v2"; // public/models/Xenova/all-MiniLM-L6-v2

type Extractor = (
  text: string,
  options: { pooling: "mean"; normalize: boolean }
) => Promise<{ data: Float32Array }>;

type Transformers = {
  env: {
    allowLocalModels: boolean;
    allowRemoteModels: boolean;
    localModelPath: string;
    backends: { onnx: { wasm: { wasmPaths: string } } };
  };
  pipeline: (task: string, model: string, options?: { quantized: boolean }) => Promise<Extractor>;
};

// Imported at runtime from public/ so the bundler skips the library's
// Node-only dependencies (sharp, onnxruntime-node).
const importFromUrl = new Function("url", "return import(url)") as (
  url: string
) => Promise<Transformers>;

let extractor: Promise<Extractor> | null = null;

export function loadEmbedder(): Promise<Extractor> {
  extractor ??= importFromUrl(TRANSFORMERS_DIR + "transformers.min.js")
    .then(({ pipeline, env }) => {
      env.allowRemoteModels = false;
      env.allowLocalModels = true;
      env.localModelPath = "/models/";
      env.backends.onnx.wasm.wasmPaths = TRANSFORMERS_DIR;
      return pipeline("feature-extraction", MODEL, { quantized: true });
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
