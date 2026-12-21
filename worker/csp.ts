// The Content-Security-Policy every Worker response carries. worker/csp.test.ts fails when an inline script or a
// CDN package version changes without this file.

/** SHA-256 of each inline script served: the boot "still loading" hint (index.html) and the sign-in page (gate.ts). */
export const INLINE_SCRIPT_HASHES = [
  "sha256-Z6YiSqL7iYrUqUjZ3LjC+39HUqdyZqRVAXFVbsXZi6Q=",
  "sha256-U7Do0TyzxguXi0+2Um4sBpZrWWPAdj6gctT2ArHwE6E=",
];

/** Packages the app loads at run time from jsDelivr, pinned by path so no other npm package can be used as a script source. */
export const CDN_SCRIPTS = [
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/", // hand and pose tracking
  "https://cdn.jsdelivr.net/npm/tesseract.js@v7.0.0/", // board label reader
  "https://cdn.jsdelivr.net/npm/tesseract.js-core@v7.0.0/",
];

const directives: Record<string, string[]> = {
  "default-src": ["'self'"],
  "script-src": [
    "'self'",
    "'wasm-unsafe-eval'", // Stockfish, MediaPipe and Tesseract are WebAssembly; JavaScript eval stays blocked
    ...INLINE_SCRIPT_HASHES.map((h) => `'${h}'`),
    ...CDN_SCRIPTS,
    "https://assemblypoint.ca/js/analytics.js",
    "https://www.googletagmanager.com",
    "https://accounts.google.com/gsi/client",
    "https://static.cloudflareinsights.com", // Cloudflare Web Analytics, injected into pages at the edge
  ],
  "worker-src": ["'self'", "blob:"], // Tesseract starts its worker from a blob
  "style-src": ["'self'", "'unsafe-inline'", "https://accounts.google.com/gsi/style"],
  "img-src": ["'self'", "data:", "blob:", "https://*.google-analytics.com", "https://*.googletagmanager.com"],
  "media-src": ["'self'", "data:", "blob:"],
  "font-src": ["'self'", "data:"],
  // Open to any TLS host because the VoiceStudio, YACHT and DMX addresses are chosen by the user; plain http and ws only reach this computer.
  "connect-src": ["'self'", "data:", "blob:", "https:", "wss:", "http://localhost:*", "http://127.0.0.1:*", "ws://localhost:*", "ws://127.0.0.1:*"],
  "frame-src": ["'self'", "https://accounts.google.com/gsi/"],
  "frame-ancestors": ["'self'"],
  "base-uri": ["'self'"],
  "object-src": ["'none'"],
  "form-action": ["'self'"],
};

export const CSP = Object.entries(directives).map(([name, values]) => `${name} ${values.join(" ")}`).join("; ");
