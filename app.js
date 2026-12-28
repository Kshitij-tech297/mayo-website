import { createMayo } from "./mayo.js";
import { askMayo, GREETING, touched, forgive, noteTouch } from "./brain.js";
const $ = id => document.getElementById(id);
const log = $("log"), text = $("text"), view = $("view"), stage = $("stage"), send = $("send");
const IDEAS = ["Hey", "Where do you live?", "I can't sleep", "Are you jealous?"];
const wait = ms => new Promise(r => setTimeout(r, ms));
let mayo = null, busy = false;

function bubble(who, words) {
  const p = document.createElement("p"); p.className = `msg ${who}`; p.textContent = words;
  log.append(p); log.scrollTop = log.scrollHeight; return p;
}
async function speak(reply, p = bubble("mayo", "")) {
  p.classList.remove("typing"); p.textContent = "";
  if (!mayo) { p.textContent = reply.text; return; }               // the chat works even if 3D can't
  p.ariaHidden = "true";
  mayo.setFace(reply.face, 3 + reply.text.length / 20); mayo.setPose(reply.pose, reply.pose === "wave" ? 2.6 : 2 + reply.text.length / 20);
  await mayo.say(reply.text, n => { p.textContent = reply.text.slice(0, n); log.scrollTop = log.scrollHeight; });
  p.removeAttribute("aria-hidden");
}
async function talk(words) {
  words = words.trim(); if (!words || busy) return;
  busy = true; send.disabled = true; if (sulking) { sulking = false; clearTimeout(sulkTimer); mayo?.turnAway(false); } mayo?.lookAway(0); $("ideas").hidden = true; $("ideas").style.display = "none";
  bubble("you", words); const p = bubble("mayo typing", "…"); mayo?.setPose("think");
  try { const [reply] = await Promise.all([askMayo(words), wait(700 + Math.random() * 500)]); await speak(reply, p); }
  catch (err) { console.error(err); p.textContent = "I lost that one. Say it again?"; mayo?.setPose("clasp"); }
  finally { busy = false; send.disabled = false; }
}
$("form").addEventListener("submit", ev => { ev.preventDefault(); if (busy) return; const w = text.value; text.value = ""; talk(w); });
for (const idea of IDEAS) { const b = document.createElement("button"); b.type = "button"; b.textContent = idea; b.onclick = () => talk(idea); $("ideas").append(b); }

/* she watches the pointer, and the text box while you type */
const lookTo = (cx, cy) => { const r = stage.getBoundingClientRect(); mayo?.lookAtPoint((cx - r.left - r.width / 2) / (innerWidth / 2), -(cy - r.top - r.height * .4) / (innerHeight / 2)); };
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
  if (busy) return;                                                    // she still feels it, she just finishes her sentence first
  const mine = ++tapNo, reply = touched(part, sulking);                // a new tap cuts off what she said about the last one
  noteTouch(part, reply);
  if (touchLine && touchLine === log.lastElementChild) touchLine.remove();       // many taps don't fill the chat
  touchLine = bubble("mayo", ""); mayo.lookAway(reply.level === 2 || reply.level === 3 ? 1 : 0);
  if (reply.level === 4) { sulking = true; mayo.turnAway(true); clearTimeout(sulkTimer); sulkTimer = setTimeout(comeBack, 9000); }
  await speak(reply, touchLine); if (mine === tapNo && reply.level > 2) mayo.setFace(reply.face, 5);
}
let tapNo = 0, sulking = false, sulkTimer = 0;
async function comeBack() {
  if (!sulking) return;
  if (busy) { sulkTimer = setTimeout(comeBack, 1500); return; }
  sulking = false; tapNo++; mayo.turnAway(false); await speak(forgive());
}

busy = true; send.disabled = true;
try {
  mayo = await createMayo(view, f => { $("pct").textContent = Math.round(f * 100) + "%"; });
  view.classList.add("ready"); $("loading").hidden = true; mayo.begin();
} catch (err) { console.error(err); $("loading").textContent = "Mayo can't show herself on this device, but she can still talk."; }
await speak(GREETING); busy = false; send.disabled = false;
