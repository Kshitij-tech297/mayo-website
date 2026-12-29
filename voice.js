// Mayo's real voice. Every written answer was recorded once and lives in the voice folder.
// voice/lines.js says which file belongs to which words: "words": [file, seconds, [[letter, second], ...]]
import { LINES } from "./voice/lines.js";
const PACE = 24, GAP = .16;                                                    // letters per second where there is no recording; pause between two recordings

/** Cuts a text into parts she has recorded and parts she has not (a name, the time of day). */
export function cut(text) {
  const parts = [], ends = [...text.matchAll(/[.!?]+(?= |$)/g)].map(m => m.index + m[0].length).concat(text.length);
  for (let from = 0; from < text.length;) {
    const to = ends.filter(e => e > from), known = to.toReversed().find(e => LINES[text.slice(from, e)]), end = known ?? to[0], last = parts.at(-1);
    if (!known && last && !last.line) last.to = end; else parts.push({ from, to: end, line: known ? LINES[text.slice(from, end)] : null });
    from = end; while (text[from] === " ") from++;
  }
  return parts;
}

const kept = new Map();                                                        // the last few recordings stay in memory
function load(ctx, file) {
  if (!kept.has(file)) {
    kept.set(file, fetch(new URL(`voice/${file}.mp3`, import.meta.url)).then(r => { if (!r.ok) throw new Error(`voice ${file}: ${r.status}`); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)));
    kept.get(file).catch(() => kept.delete(file)); if (kept.size > 24) kept.delete(kept.keys().next().value);
  }
  return kept.get(file);
}

/** Gets one line ready. Returns null if nothing in it was recorded. */
export async function prepare(ctx, out, text) {
  const parts = cut(text); if (!parts.some(p => p.line)) return null;
  await Promise.all(parts.map(async p => { if (p.line) p.sound = await load(ctx, p.line[0]); }));
  let t = 0; for (const p of parts) { p.start = t; t += p.line ? p.line[1] : (p.to - p.from) / PACE; p.end = t; t += GAP; }
  const total = t - GAP, ear = ctx.createAnalyser(), wave = new Float32Array(512); ear.fftSize = 512; let begun = null, playing = [];
  const now = () => begun === null ? 0 : ctx.currentTime - begun, partAt = s => parts.findLast(p => s >= p.start) ?? parts[0];
  return {
    total,
    start() { ear.connect(out); begun = ctx.currentTime + .03; for (const p of parts) if (p.sound) { const s = ctx.createBufferSource(); s.buffer = p.sound; s.connect(ear); s.start(begun + p.start); playing.push(s); } },
    stop() { if (!playing.length) return; const fade = ctx.createGain(); ear.disconnect(); ear.connect(fade).connect(out); fade.gain.setTargetAtTime(0, ctx.currentTime, .025); for (const s of playing) s.stop(ctx.currentTime + .15); playing = []; setTimeout(() => fade.disconnect(), 300); },
    done: () => now() >= total,
    /** How many letters are out by now. */
    letter() {
      const s = now(), p = partAt(s), r = s - p.start; if (!p.line) return Math.min(p.to, p.from + Math.floor(r * PACE));
      const m = p.line[2], k = m.findIndex(([, at]) => at > r); if (k < 0) return p.to; if (!k) return p.from;
      const [a, at] = m[k - 1], [b, bt] = m[k]; return p.from + Math.floor(a + (b - a) * (r - at) / (bt - at));
    },
    /** True while a recording plays, so the small letter sounds stay quiet. */
    spoken: () => !!partAt(now()).line,
    /** How loud she is right now, 0 to 1. Her lips follow this. */
    level() { ear.getFloatTimeDomainData(wave); let sum = 0; for (const x of wave) sum += x * x; return Math.min(1, Math.sqrt(sum / wave.length) / .11); },
  };
}
