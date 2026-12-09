// Sync API for Deposit PM 101. Everything else is served as static assets.
// Progress is stored in Workers KV under a SHA-256 hash of the sync code, so the
// stored keys do not reveal codes. No accounts, no personal data beyond what the
// learner types into their own notes.
import { mergeProgress } from "./merge.mjs";

const CODE_RE = /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I
const MAX_BYTES = 256 * 1024;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
  });
}
async function keyFor(code) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("dpm101:" + code));
  return "p:" + [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const chars = [...bytes].map(b => ALPHABET[b % ALPHABET.length]).join("");
  return chars.slice(0, 4) + "-" + chars.slice(4, 8) + "-" + chars.slice(8, 12);
}
function cleanState(s) {
  if (!s || typeof s !== "object" || s.v !== 1) return null;
  const out = {};
  for (const k of ["v", "started", "lastVisit", "resetAt", "lessons", "quiz", "sims", "leader", "notes", "coachLink", "iosHintDismissed", "stamps"]) {
    if (s[k] !== undefined) out[k] = s[k];
  }
  return out; // private modules are never part of synced state
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (!env.SYNC) return json({ error: "Sync storage is not configured." }, 503);

    if (url.pathname === "/api/sync/new" && request.method === "POST") {
      for (let i = 0; i < 5; i++) {
        const code = newCode(), key = await keyFor(code);
        if (!(await env.SYNC.get(key))) {
          await env.SYNC.put(key, JSON.stringify({ state: null, updatedAt: Date.now() }));
          return json({ code });
        }
      }
      return json({ error: "Try again." }, 500);
    }

    const m = /^\/api\/sync\/([A-Z0-9-]+)$/.exec(url.pathname);
    if (!m) return json({ error: "Not found." }, 404);
    const code = m[1].toUpperCase();
    if (!CODE_RE.test(code)) return json({ error: "That code is not valid." }, 400);
    const key = await keyFor(code);
    const stored = await env.SYNC.get(key, "json");
    if (!stored) return json({ error: "No progress is saved under that code." }, 404);

    if (request.method === "GET") return json({ state: stored.state, updatedAt: stored.updatedAt });

    if (request.method === "PUT") {
      const len = Number(request.headers.get("content-length") || 0);
      if (len > MAX_BYTES) return json({ error: "Too large." }, 413);
      const text = await request.text();
      if (text.length > MAX_BYTES) return json({ error: "Too large." }, 413);
      let body; try { body = JSON.parse(text); } catch { return json({ error: "Bad request." }, 400); }
      const incoming = cleanState(body && body.state);
      if (!incoming) return json({ error: "Bad request." }, 400);
      const merged = stored.state ? mergeProgress(stored.state, incoming) : mergeProgress(incoming, {});
      const updatedAt = Date.now();
      await env.SYNC.put(key, JSON.stringify({ state: merged, updatedAt }));
      return json({ state: merged, updatedAt });
    }
    return json({ error: "Method not allowed." }, 405);
  }
};
