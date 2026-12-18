// Checks that the Stockfish engine files were copied into /stockfish/ (npm run setup:stockfish).
// Without them the dev or preview server answers with the app's HTML page, which the worker then fails to parse.

export const STOCKFISH_MISSING = "Stockfish is not installed. Run npm run setup:stockfish to add it. No engine evaluation is available.";

export async function stockfishInstalled(base = import.meta.env.BASE_URL): Promise<boolean> {
  try {
    const r = await fetch(`${base}stockfish/stockfish-19-lite-single.wasm`, { method: "HEAD" });
    return r.ok && !String(r.headers.get("content-type")).includes("html");
  } catch {
    return false;
  }
}
