// Finds out which question in answers.js is closest to what someone typed. No AI, no internet, no cost.
// Typing mistakes and slang are handled in spelling.js.
import { ANSWERS } from "./answers.js";
import { SLANG, createSpelling, tokens } from "./spelling.js";

const plain = s => tokens(s).flatMap(w => (w in SLANG ? SLANG[w] : w).split(" ")).filter(Boolean);
const stem = w => w.length > 4 ? w.replace(/(ing|ed|es|s|e)$/, "") : w.length === 4 ? w.replace(/(s|e)$/, "") : w;

/* 1. rare words say more than common ones: "cat" counts a lot, "you" hardly at all */
const PHRASES = ANSWERS.flatMap(a => a.ask.map(q => ({ a, full: plain(q), words: plain(q).map(stem) }))), seen = {}, often = {};
for (const a of ANSWERS) for (const w of new Set(PHRASES.filter(p => p.a === a).flatMap(p => p.words))) seen[w] = (seen[w] ?? 0) + 1;
for (const p of PHRASES) for (const w of p.full) often[w] = (often[w] ?? 0) + 1;
const FILLER = new Set("a an the i am is are was do did does to of in on at it me my you your so just really please and but that this for with have be can will would could ever any some very much about there right now today yesterday week last month tomorrow tonight again too mayo hey then".split(" ").map(stem));
const weight = w => FILLER.has(w) ? .25 : seen[w] ? 1 + Math.log(ANSWERS.length / seen[w]) / 2 : 3;

for (const w of "suicide kill myself die hurt life end stupid idiot shut mayo time date day number coin dice".split(" ")) often[w] ??= 1;      // also worth recognising when misspelled
for (const p of PHRASES) { p.text = p.words.join(" "); p.not = p.words.includes("not"); p.all = p.words.reduce((s, w) => s + weight(w), 0); }
const { read } = createSpelling(often);

/* 2. compare with every question she knows */
function compare(mine) {
  const total = mine.reduce((s, w) => s + weight(w), 0), not = mine.includes("not"), text = mine.join(" "); let best = { score: 0 }; const top = new Map();
  for (const p of PHRASES) {
    const left = [...mine]; let hit = 0;
    for (const w of p.words) { const i = left.indexOf(w); if (i >= 0) { hit += weight(w); left.splice(i, 1); } }
    let score = .45 * hit / p.all + .55 * hit / total;
    if (not !== p.not) score -= .35;                                                                   // "I like you" and "I do not like you" are different
    if (p.text === text) score += .05;                                                                 // the same words in the same order wins
    if (score > best.score) best = { a: p.a, score };
    if (score > (top.get(p.a) ?? .34)) top.set(p.a, score);
  }
  return { ...best, top };
}
/** The best answer for these typed words. Every word can have a few readings; the reading that makes the most sense together wins. */
export function match(typed) {
  let ways = [{ words: [], cost: 0 }];
  for (const t of typed) {
    const options = read(t); ways = ways.flatMap(w => options.map(o => ({ words: [...w.words, ...o.words], cost: w.cost + o.cost })));
    if (ways.length > 36) ways = ways.sort((a, b) => a.cost - b.cost).slice(0, 36);
  }
  let best = { score: 0, words: ways[0].words };
  for (const w of ways) {
    if (!w.words.length) continue; const m = compare(w.words.map(stem)), score = m.score - .09 * w.cost;
    if (score > best.score) best = { ...m, score, words: w.words };
  }
  return best;
}
/** The message with its mistakes repaired, as plain small words. */
export const tidy = message => tokens(message).flatMap(t => read(t)[0].words).join(" ");
const GOOD = .68;
const HELLO = new Set(["hi", "hey", "hello", "yo", "hiya", "namaste", "heya"]);

/** Everything she understood in one message: a greeting, and up to two questions. */
export function understand(message) {
  const all = tokens(message); let hello = false;
  const whole = match(all); if (whole.score > .93) return { hello: whole.a.id === "hi", found: [whole.a] };
  const says = t => read(t)[0].words, is = (t, ...list) => list.includes(says(t).join(" "));
  const strip = w => {
    while (w.length) {
      const first = says(w[0]);
      if (first.length && HELLO.has(first[0]) && first.length < 3 && (first.length === 1 || first[1] === "mayo")) hello = true;
      else if (!(hello && is(w[0], "mayo", "there")) && first.length) break;
      w = w.slice(1);
    }
    if (w.length > 2 && is(w.at(-1), "mayo") && !is(w.at(-2), "like", "eat", "called", "name", "named", "mean", "is", "not", "with", "on")) w = w.slice(0, -1);
    return w;
  };
  const rest = strip(all); if (!rest.length) return { hello: true, found: [] };
  const one = match(rest);
  const parts = message.split(/[.!?;\n]+|,|\b(?:and|but|also|then)\b/i).map(p => strip(tokens(p))).filter(p => p.length);
  if (parts.length > 1) {
    const found = []; for (const p of parts) { const m = match(p); if (m.score >= GOOD + .04 && !found.includes(m.a)) found.push(m.a); }
    const real = found.filter(a => !["yes", "no", "why", "hi", "imgood"].includes(a.id)), use = real.length ? real : found;
    if (use.length && (use.length > 1 || one.score < .8)) return { hello, found: use.slice(0, 2) };
  }
  const close = [...one.top ?? []].sort((a, b) => b[1] - a[1]).map(t => t[0]);                       // not sure? these are the nearest questions
  return { hello, found: one.score >= GOOD ? [one.a] : [], close };
}
