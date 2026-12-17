// The /status page: which build is running, what CI says about main, and whether the Worker API answers.
import { applyAppTheme, watchSystemScheme } from "./ui/appTheme";
import { BUILD, latestCi, short } from "./setup/buildInfo";

declare const __APP_VERSION__: string;

interface Row { label: string; value: string; tone?: "ok" | "bad" | "warn"; href?: string; note?: string }

const list = document.getElementById("list")!;
const rows = new Map<string, Row>();
function put(key: string, row: Row) {
  rows.set(key, row);
  list.replaceChildren(...[...rows.values()].map((r) => {
    const item = document.createElement("div");
    item.className = "item";
    const dt = document.createElement("dt"); dt.textContent = r.label;
    const dd = document.createElement("dd");
    const text = document.createElement(r.href ? "a" : "span");
    text.textContent = r.value;
    if (r.href) (text as HTMLAnchorElement).href = r.href;
    if (r.tone) text.className = r.tone;
    dd.append(text);
    if (r.note) { const n = document.createElement("div"); n.className = "src"; n.textContent = r.note; dd.append(n); }
    item.append(dt, dd);
    return item;
  }));
}

applyAppTheme();
watchSystemScheme();
put("version", { label: "Version", value: __APP_VERSION__, note: "From package.json at build time" });
put("build", { label: "Build", value: `${new Date(BUILD.time).toLocaleString()}${BUILD.commit ? ` · ${short(BUILD.commit)}` : ""}`, note: "Built from this commit" });
put("api", { label: "API", value: "Checking…" });
put("ci", { label: "CI on main", value: "Checking…" });

// The Worker answers GET api/status with which provider keys are stored. Under the dev server there is no Worker.
const apiUrl = `${import.meta.env.BASE_URL}api/status`;
const started = performance.now();
fetch(apiUrl, { cache: "no-store" })
  .then(async (r) => {
    if (!r.ok) throw new Error(String(r.status));
    const keys = await r.json() as { openai: boolean; elevenlabs: boolean };
    const ms = Math.round(performance.now() - started);
    put("api", { label: "API", value: `Online, ${ms} ms`, tone: "ok", note: `GET ${apiUrl}` });
    put("keys", { label: "OpenAI key", value: keys.openai ? "Stored on the server" : "Not set", tone: keys.openai ? "ok" : "warn" });
    put("keys2", { label: "ElevenLabs key", value: keys.elevenlabs ? "Stored on the server" : "Not set", tone: keys.elevenlabs ? "ok" : "warn" });
  })
  .catch(() => put("api", { label: "API", value: "Not reachable", tone: "bad", note: `GET ${apiUrl} failed (the Worker is not running here, or the network is down)` }));

latestCi().then((ci) => {
  if (!ci) { put("ci", { label: "CI on main", value: "Unavailable", tone: "warn", note: "GitHub did not answer" }); return; }
  put("ci", { label: "CI on main", value: `${ci.state} · ${short(ci.commit)}`, tone: ci.state === "passed" ? "ok" : ci.state === "failed" ? "bad" : "warn", href: ci.url, note: "Latest ci.yml run, from the GitHub API" });
});
