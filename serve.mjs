// Runs the site on this laptop only:  node website/serve.mjs   ->  http://localhost:5178
// Mayo's AI: paste a free Groq key (console.groq.com/keys) into  mayo-ai-key.txt  next to the website folder. The key stays here, the page never gets it.
import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { extname, join, normalize, sep } from "node:path"; import { fileURLToPath } from "node:url";
import { PERSONA } from "./persona.mjs";
const root = fileURLToPath(new URL(".", import.meta.url)), PORT = +(process.env.PORT || 5178);
const KEY_FILE = process.env.AI_KEY_FILE || join(root, "..", "mayo-ai-key.txt");
const URL_ = process.env.AI_URL || "https://api.groq.com/openai/v1/chat/completions", MODEL = process.env.AI_MODEL || "openai/gpt-oss-120b";
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".vrm": "model/gltf-binary", ".glb": "model/gltf-binary", ".webp": "image/webp", ".mp3": "audio/mpeg", ".svg": "image/svg+xml" };       // nothing else is ever sent out
const FACES = ["calm", "happy", "annoyed", "sad", "surprised", "shy"], POSES = ["clasp", "think", "wave", "shy"];
const seen = new Map();                                                 // at most 12 messages a minute from one visitor
const tooMany = ip => { const now = Date.now(), a = (seen.get(ip) || []).filter(t => now - t < 60000); a.push(now); seen.set(ip, a); if (seen.size > 5000) seen.clear(); return a.length > 12; };
const json = (r, code, o) => { r.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" }); r.end(JSON.stringify(o)); };

async function chat(q, r) {
  if (!/^application\/json/.test(q.headers["content-type"] || "")) return json(r, 415, { error: "json" });
  if (tooMany(q.socket.remoteAddress)) return json(r, 429, { error: "slow" });
  let body = ""; for await (const c of q) { body += c; if (body.length > 20000) return json(r, 413, { error: "long" }); }
  let messages; try { messages = JSON.parse(body).messages; } catch { return json(r, 400, { error: "bad" }); }
  if (!Array.isArray(messages) || !messages.length) return json(r, 400, { error: "bad" });
  messages = messages.slice(-16).map(m => ({ role: m?.role === "assistant" ? "assistant" : "user", content: String(m?.content ?? "").slice(0, 600) })).filter(m => m.content);
  const key = (await readFile(KEY_FILE, "utf8").catch(() => "")).replace(/^\uFEFF/, "").trim();
  if (!key) return json(r, 503, { error: "nokey" });
  try {
    const a = await fetch(URL_, {
      method: "POST", signal: AbortSignal.timeout(20000), headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, messages: [{ role: "system", content: PERSONA }, ...messages], temperature: .8, max_completion_tokens: 900, reasoning_effort: "low", response_format: { type: "json_object" } }),
    });
    if (!a.ok) { console.error("AI said", a.status, (await a.text()).slice(0, 300)); return json(r, a.status === 429 ? 429 : 502, { error: a.status === 429 ? "full" : a.status === 401 ? "key" : "ai" }); }
    const o = JSON.parse((await a.json()).choices[0].message.content), text = String(o.text ?? "").replace(/\*/g, "").trim().slice(0, 900);
    if (!text) throw new Error("empty reply");
    json(r, 200, { text, face: FACES.includes(o.face) ? o.face : "calm", pose: POSES.includes(o.pose) ? o.pose : "clasp" });
  } catch (e) { console.error("AI failed:", e.message); json(r, 502, { error: "ai" }); }
}
createServer(async (q, r) => {
  try {
    const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
    if (p === "/api/chat") return q.method === "POST" ? await chat(q, r) : json(r, 405, { error: "post" });
    const f = normalize(join(root, p === "/" ? "index.html" : p)), type = types[extname(f)];
    if (!type || !f.startsWith(root.endsWith(sep) ? root : root + sep)) throw 0;
    const d = await readFile(f); r.writeHead(200, { "Content-Type": type, "Content-Length": d.length, "Cache-Control": "no-cache" }); r.end(d);
  } catch { if (!r.headersSent) r.writeHead(404); r.end("Not found"); }
}).listen(PORT, "127.0.0.1", () => console.log("http://localhost:" + PORT));
