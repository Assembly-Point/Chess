import { ViewCnn, type ViewCnnJson } from "./viewCnn";

let loaded: ViewCnn | null = null;
let typed: Promise<ViewCnn> | null = null;
// `?url` gives each weights file a single emitted asset. The app and the netWorker both fetch that one
// file instead of each bundling a copy of it (2.35 MB gzipped apiece before).
const urls = import.meta.glob<string>(["./viewCnn.weights.json", "./typedViewCnn.weights.json"], { query: "?url", import: "default", eager: true });
const weightsUrl = (name: string) => urls[`./${name}`];

export const hasTypedViewCnn = !!urls["./typedViewCnn.weights.json"];

async function fetchWeights(url: string): Promise<ViewCnnJson> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url} (${response.status}).`);
  return (await response.json()) as ViewCnnJson;
}

/** Prefer the piece-type model when its weights are installed. */
export function loadMaskedBoardCnn(): Promise<ViewCnn> {
  return hasTypedViewCnn ? loadTypedViewCnn() : loadViewCnn();
}

export function loadTypedViewCnn(): Promise<ViewCnn> {
  const url = weightsUrl("typedViewCnn.weights.json");
  if (!url) return Promise.reject(new Error("Perspective piece reader weights are missing."));
  return typed ??= fetchWeights(url).then((json) => {
    const model = new ViewCnn(json);
    if (model.classes !== 13) throw new Error("Perspective piece reader requires 13 classes.");
    return model;
  }).catch((error: unknown) => {
    typed = null;
    throw error;
  });
}
/** Loads the trained masked-view reader (split into its own chunk). */
export async function loadViewCnn(): Promise<ViewCnn> {
  if (loaded) return loaded;
  // import.meta.glob builds even before `ml/train_view.py` has written the weights file.
  const url = weightsUrl("viewCnn.weights.json");
  if (!url) throw new Error("viewCnn.weights.json not found: run ml/train_view.py");
  const json = await fetchWeights(url);
  return (loaded = new ViewCnn(json));
}
