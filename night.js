// What only happens to the page itself: in the dark the questions are written over, and "Can I just sit here?" makes everything quiet.
// NIGHT = [question, her answer, face]. Use answers she has recorded (voice/lines.js).
export const NIGHT = [
  ["Is someone at the window?", "A moon, some trees, and one house with the light on. I've never seen who lives there.", "calm"],
  ["What does it look like?", "Taller than the cat. Shorter than the door.", "calm"],
  ["Does it see me?", "You've seen my videos? Then you know this window works both ways.", "calm"],
  ["Is it behind me?", "Cats. I have to say that, she's right behind me.", "shy"],
  ["Does it come every night?", "Good. That's my job after midnight.", "calm"],
  ["I heard a knock.", "Houses talk at night when they cool down. If someone is really there, call for help.", "surprised"],
  ["Are you scared?", "I'm fine. This is what fine looks like on me.", "shy"],
  ["What did you just look at?", "I like paintings where something is slightly wrong.", "calm"],
];
let turn = 0;
export const nightIdeas = n => Array.from({ length: n }, (_, i) => NIGHT[(turn + i) % NIGHT.length]).map((q, i, all) => { if (i === all.length - 1) turn += n; return q; });
/** Writes new words over the old ones, letter by letter. */
export function overwrite(node, words, fast) {
  const old = node.textContent; let n = 0; node.setAttribute("aria-label", words); if (fast) { node.textContent = words; return; }
  const timer = setInterval(() => { n++; const red = document.createElement("i"); red.textContent = words.slice(0, n); node.replaceChildren(red, old.slice(n)); if (n >= Math.max(words.length, old.length) || !node.isConnected) { clearInterval(timer); node.textContent = words; } }, 34);
}

/** "Can I just sit here?": no buttons, no words, only her room. It ends when you move. on = { start, end(seconds, best) } */
export function createQuiet(box, on) {
  let from = 0, timer = 0, at = null; const KEY = "mayo-still", clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`, best = () => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } };
  const [time, words] = box.children;
  function move(ev) {
    if (!from || performance.now() - from < 2500) { at = null; return; }
    if (ev.type === "pointermove") { at ??= [ev.clientX, ev.clientY]; if (Math.hypot(ev.clientX - at[0], ev.clientY - at[1]) < 14) return; }      // a little shake is fine
    stop();
  }
  const WHAT = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"], tick = () => { const s = (performance.now() - from) / 1000; time.textContent = clock(s); if (s > 9) words.textContent = ""; };
  function start() { if (from) return; from = performance.now(); at = null; box.hidden = false; words.textContent = "Sit still. She doesn't mind."; tick(); timer = setInterval(tick, 500); document.body.classList.add("quiet"); document.activeElement?.blur(); for (const w of WHAT) addEventListener(w, move, { passive: true }); on.start(); }
  function stop() {
    if (!from) return; const s = (performance.now() - from) / 1000, old = best(); from = 0; clearInterval(timer); for (const w of WHAT) removeEventListener(w, move); document.body.classList.remove("quiet");
    if (s > old) try { localStorage.setItem(KEY, Math.floor(s)); } catch {}
    time.textContent = clock(s); words.textContent = old && s <= old ? `Your longest is ${clock(old)}.` : "That is your longest so far."; setTimeout(() => { if (!from) box.hidden = true; }, 4000); on.end(s);
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  return { start, stop, get on() { return !!from; } };
}
