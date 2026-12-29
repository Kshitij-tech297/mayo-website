import { createMayo, FLIGHT_END } from "./mayo.js";
import { createDialogue } from "./dialogue.js";
import { createHouse } from "./house.js";
import { createSound } from "./sound.js";
import { darkness } from "./tour.js";
import { askMayo, ideas, GREETING, touched, forgive, noteTouch } from "./brain.js";
const $ = id => document.getElementById(id);
const log = $("log"), text = $("text"), view = $("view"), stage = $("stage"), send = $("send");
const wait = ms => new Promise(r => setTimeout(r, ms));
let mayo = null, busy = false;
const sound = createSound($("sound"));
const dialogue = createDialogue($("chat"), $("line"), $("mark"));

function bubble(who, words) {
  const p = document.createElement("p"); p.className = `msg ${who}`; p.textContent = words;
  log.append(p); log.scrollTop = log.scrollHeight; return p;
}
let speakNo = 0, answering = false;
async function speak(reply, p = bubble("mayo", "")) {
  const mine = ++speakNo, voice = await sound.voice(reply.text); if (mine !== speakNo) return;            // something newer came up while her voice was loading
  p.classList.remove("typing"); p.textContent = "";
  p.textContent = $("say").textContent = reply.text; dialogue.start(reply.text, reply.face);           // the whole line goes to the log and to screen readers at once
  if (!mayo) { dialogue.show(Infinity); return; }                  // the chat works even if 3D can't
  const secs = voice?.total ?? reply.text.length / 24;
  mayo.setFace(reply.face, 3 + secs); mayo.setPose(reply.pose, reply.pose === "wave" ? 2.6 : 2 + secs);
  let last = 0; await mayo.say(reply.text, n => { dialogue.show(n); if (n > last && n - last < 40 && !voice?.spoken()) sound.letter(reply.text[n - 1] ?? "", reply.face); last = n; }, voice);
}
let talkNo = 0;
async function talk(words) {
  words = words.trim(); if (!words || busy) return;
  const turn = ++talkNo; mayo?.finish(); sound.press(); busy = true; send.disabled = true;                 // you may cut in while she is talking if (sulking) { sulking = false; clearTimeout(sulkTimer); mayo?.turnAway(false); } mayo?.lookAway(0); $("ideas").classList.add("off");
  document.body.classList.add("talked"); bubble("you", words); $("yours").textContent = words; dialogue.think(); const p = bubble("mayo typing", "…"); mayo?.setPose("think");
  try { const [reply] = await Promise.all([askMayo(words).then(async r => { await sound.voice(r.text); return r; }), wait(700 + Math.random() * 500)]);
    busy = false; send.disabled = false; answering = true; await speak(reply, p); }
  catch (err) { console.error(err); p.textContent = "I lost that one. Say it again?"; dialogue.start(p.textContent, "sad"); dialogue.show(Infinity); mayo?.setPose("clasp"); }
  finally { if (turn === talkNo) { busy = answering = false; send.disabled = false; showIdeas(); } }
}
$("form").addEventListener("submit", ev => { ev.preventDefault(); if (busy) return; const w = text.value; text.value = ""; talk(w); });
/* questions you can tap; new ones after every answer */
function showIdeas() {
  $("ideas").replaceChildren(...ideas().map(q => { const b = document.createElement("button"); b.type = "button"; b.textContent = q; b.onclick = () => talk(q); return b; }));
  $("ideas").classList.remove("off");
}
/* tap her words to see the whole line at once; "Read back" opens everything you both said */
$("line").addEventListener("click", () => mayo?.finish());
$("past").addEventListener("click", () => { $("book").showModal(); log.scrollTop = log.scrollHeight; });
$("book").addEventListener("click", ev => { if (ev.target === $("book")) $("book").close(); });

/* the dialogue box covers the bottom of the room. Mayo stands above it. */
let spot = { x: 0, y: 0, w: innerWidth, h: innerHeight };
function makeSpace() {
  const c = $("chat"), s = stage.getBoundingClientRect();                       // offsetTop = where the box will stand, also while it is still sliding in
  spot = { x: 0, y: 0, w: s.width, h: Math.max(120, c.offsetTop) };
  document.body.style.setProperty("--free-w", spot.w + "px"); document.body.style.setProperty("--free-h", spot.h + "px");
  mayo?.standIn(spot.x, spot.y, spot.w, spot.h);
}
new ResizeObserver(makeSpace).observe($("chat")); addEventListener("resize", makeSpace);

/* she watches the pointer, and the text box while you type */
const lookTo = (cx, cy) => { mayo?.lookAtPoint((cx - spot.w / 2) / (innerWidth / 2), -(cy - spot.h * .4) / (innerHeight / 2)); };
addEventListener("pointermove", ev => lookTo(ev.clientX, ev.clientY));
text.addEventListener("input", () => { const r = text.getBoundingClientRect(); lookTo(r.left + Math.min(r.width, 20 + text.value.length * 8), r.top); });
text.addEventListener("blur", () => mayo?.lookAtPoint(0, 0));
document.documentElement.addEventListener("pointerleave", () => mayo?.lookAtPoint(0, 0));

/* swipe = turn her, two fingers or wheel = closer, tap = she feels it, double tap on empty space = back to the front */
const fingers = new Map(); let moved = 0, gap = 0, speed = 0, lastT = 0, lastMiss = 0, touchLine = null;
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
view.addEventListener("pointerdown", ev => {
  if (ev.button) return;
  view.setPointerCapture(ev.pointerId); fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (fingers.size === 1) { moved = 0; speed = 0; lastT = ev.timeStamp; mayo?.hold(true); } else if (fingers.size === 2) { gap = spread(); moved = 99; }
});
view.addEventListener("pointermove", ev => {
  const f = fingers.get(ev.pointerId); if (!f) return;
  const dx = ev.clientX - f.x, dy = ev.clientY - f.y; f.x = ev.clientX; f.y = ev.clientY;
  if (fingers.size === 2) { const g = spread(); $("hint").hidden = true; mayo?.zoomBy((g - gap) / 220); gap = g; return; }
  moved += Math.hypot(dx, dy); if (moved < 7) return;
  view.classList.add("turning"); $("hint").hidden = true;
  const dt = Math.max(1, ev.timeStamp - lastT) / 1000; lastT = ev.timeStamp; speed = speed * .6 + dx * .011 / dt * .4;
  mayo?.turnBy(dx * .011, dy * .006);
});
const release = ev => {
  if (!fingers.delete(ev.pointerId) || fingers.size) return;
  view.classList.remove("turning"); mayo?.hold(false);
  if (moved >= 7) { if (moved !== 99 && ev.type === "pointerup" && ev.timeStamp - lastT < 80) mayo?.turnBy(0, 0, speed); }
  else if (ev.type === "pointerup") tap(ev);
};
view.addEventListener("pointerup", release); view.addEventListener("pointercancel", release);
view.addEventListener("wheel", ev => { ev.preventDefault(); $("hint").hidden = true; mayo?.zoomBy(-Math.sign(ev.deltaY) * Math.min(.14, Math.abs(ev.deltaY) / 700)); }, { passive: false });
view.addEventListener("keydown", ev => {
  const k = { ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[ev.key];
  if (k) mayo?.turnBy(...k); else if (ev.key === "+" || ev.key === "=") mayo?.zoomBy(.2); else if (ev.key === "-") mayo?.zoomBy(-.2); else if (ev.key === "Home") mayo?.home(); else return;
  ev.preventDefault();
});
async function tap(ev) {
  const r = view.getBoundingClientRect(), part = mayo?.touch((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2);
  if (!part) { if (ev.timeStamp - lastMiss < 400) mayo?.home(); lastMiss = ev.timeStamp; return; }
  sound.poke();
  if (busy || answering) return;                                       // she still feels it, she just finishes her sentence first
  const mine = ++tapNo, reply = touched(part, sulking);                // a new tap cuts off what she said about the last one
  noteTouch(part, reply);
  if (touchLine && touchLine === log.lastElementChild) touchLine.remove();       // many taps don't fill the chat
  touchLine = bubble("mayo", ""); mayo.lookAway(reply.level === 2 || reply.level === 3 ? 1 : 0);
  if (reply.level === 4) { sulking = true; mayo.turnAway(true); clearTimeout(sulkTimer); sulkTimer = setTimeout(comeBack, 9000); }
  $("yours").textContent = ""; await speak(reply, touchLine); if (mine === tapNo && reply.level > 2) mayo.setFace(reply.face, 5);
}
let tapNo = 0, sulking = false, sulkTimer = 0;
async function comeBack() {
  if (!sulking) return;
  if (busy || answering) { sulkTimer = setTimeout(comeBack, 1500); return; }
  sulking = false; tapNo++; mayo.turnAway(false); await speak(forgive());
}

/* no opening for people who asked for less motion, or when the address ends in #chat */
const opening = !matchMedia("(prefers-reduced-motion: reduce)").matches && location.hash !== "#chat";
if (opening) { document.body.classList.add("falling"); $("chat").inert = true; }
const house = opening ? createHouse(stage) : null;                     // the first picture of her house is there long before the 3D is
house?.first.then(() => document.body.classList.add("outside"));
busy = true; send.disabled = true;
try {
  mayo = await createMayo(view, f => { $("pct").textContent = Math.round(f * 100) + "%"; });
  makeSpace(); view.classList.add("ready"); $("loading").hidden = true;
} catch (err) { console.error(err); house?.dispose(); $("loading").textContent = "Mayo can't show herself on this device, but she can still talk."; }
if (mayo && opening) await fallIn();
document.body.classList.remove("falling"); $("chat").inert = false; sound.home();
if (!opening) mayo?.begin();
busy = false; send.disabled = false; await speak(GREETING); if (!talkNo) showIdeas();

/* the opening: scrolling walks the camera into her house. Ends at the bottom, or with Skip. */
function fallIn() {
  const fall = $("fall"), words = [...fall.querySelectorAll("[data-from]")];
  return new Promise(done => {
    const onScroll = () => {
      const p = Math.min(1, fall.scrollTop / Math.max(1, fall.scrollHeight - fall.clientHeight)); mayo.scrollFall(p);
      const room = FLIGHT_END(); sound.walk(p, p > room ? darkness((p - room) / (1 - room)) : 0);
      $("scroll").classList.toggle("off", p > .01);
      for (const w of words) { const a = +w.dataset.from, b = +w.dataset.to, k = Math.max(0, Math.min(1, (p - a) / .018, (b - p) / .018)); w.style.opacity = k; w.style.transform = `translateY(${(p < (a + b) / 2 ? 1 : -1) * (1 - k) * 30}px)`; }
    };
    mayo.startFall(house, () => { for (const id of ["fall", "scroll", "skip"]) $(id).hidden = true; mayo.begin(); done(); });
    for (const id of ["fall", "scroll", "skip"]) $(id).hidden = false;
    fall.scrollTop = 0; onScroll(); fall.addEventListener("scroll", onScroll, { passive: true }); $("skip").onclick = () => mayo.skipFall(); fall.focus({ preventScroll: true });
  });
}
