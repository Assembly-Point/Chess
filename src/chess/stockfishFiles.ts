// Checks that the Stockfish engine files were copied into /stockfish/ (npm run setup:stockfish).
// Without them the dev or preview server answers with the app's HTML page, which the worker then fails to parse.

export const STOCKFISH_MISSING = "Stockfish is not installed. Run npm run setup:stockfish to add it. No engine evaluation is available.";

/** true or false once the server has answered; null when the request itself failed (offline, server down). */
let answer: Promise<boolean | null> | null = null;

/** Asks once per page load. A definite answer is kept; a failed request is retried on the next call. */
export function stockfishInstalled(base = import.meta.env.BASE_URL): Promise<boolean | null> {
  if (!answer) {
    const asking: Promise<boolean | null> = (async () => {
      try {
        const r = await fetch(`${base}stockfish/stockfish-19-lite-single.wasm`, { method: "HEAD" });
        return r.ok && !String(r.headers.get("content-type")).includes("html");
      } catch {
        return null;
      }
    })().then((result) => {
      // Network trouble: forget this attempt, but only if no newer attempt has taken its place.
      if (result === null && answer === asking) answer = null;
      return result;
    });
    answer = asking;
  }
  return answer;
}

/** Test helper: forget the cached answer. */
export function resetStockfishCheck() {
  answer = null;
}
