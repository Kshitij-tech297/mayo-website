import { createMayo, FLIGHT_END } from "./mayo.js";
import { createDialogue } from "./dialogue.js";
import { createHouse } from "./house.js";
import { createSound } from "./sound.js";
import { darkness } from "./tour.js";
import { askMayo, ideas, GREETING, touched, forgive, noteTouch, roomThing, yourName, welcomeBack, given } from "./brain.js";
import { THINGS } from "./things.js";
import { createFinds, NAMES } from "./finds.js";
import { GIFTS, picture, dreams } from "./gifts.js";
import { card, PICTURE, keyCard } from "./photo.js";
import { createAbout } from "./about.js";
import { createCards } from "./cards.js";
import { nightIdeas, overwrite, createQuiet } from "./night.js";
const $ = id => document.getElementById(id);
const log = $("log"), text = $("text"), view = $("view"), stage = $("stage"), send = $("send");
const wait = ms => new Promise(r => setTimeout(r, ms));
let mayo = null, busy = false;
const sound = createSound($("sound"), $("hear"), $("hearmail"));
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
  const turn = ++talkNo; mayo?.finish(); sound.press(); busy = true; send.disabled = true;                 // you may cut in while she is talking
  mayo?.wake(); mayo?.faceYou();
  if (sulking) { sulking = false; clearTimeout(sulkTimer); mayo?.turnAway(false); } mayo?.lookAway(0);
  $("ideas").classList.add("off");
  document.body.classList.add("talked"); bubble("you", words); $("yours").textContent = words; dialogue.think(); const p = bubble("mayo typing", "…"); mayo?.setPose("think");
  try { const [reply] = await Promise.all([askMayo(words).then(async r => { await sound.voice(r.text); return r; }), wait(700 + Math.random() * 500)]);
    busy = false; send.disabled = false; answering = true; showIdeas(); await speak(reply, p); }
  catch (err) { console.error(err); p.textContent = "I lost that one. Say it again?"; dialogue.start(p.textContent, "sad"); dialogue.show(Infinity); mayo?.setPose("clasp"); showIdeas(); }
  finally { if (turn === talkNo) { busy = answering = false; send.disabled = false; } }
}
$("form").addEventListener("submit", ev => { ev.preventDefault(); if (busy) return; const w = text.value; text.value = ""; talk(w); });
/* questions you can tap; new ones after every answer */
/* have you seen her own page yet? Until then the button shines. */
let dark = false;
const met = () => { try { return !!localStorage.getItem("mayo-met"); } catch { return false; } };
$("who").classList.toggle("shine", !met());
const chip = (words, go) => { const b = document.createElement("button"); b.type = "button"; b.textContent = words; b.onclick = go; return b; };
/* a question that always gets the same answer */
async function ask(words, reply) { if (busy || answering || sulking || !mayo) return; talkNo++; tapNo++; sound.press(); $("ideas").classList.add("off"); document.body.classList.add("talked"); bubble("you", words); $("yours").textContent = words; await speak(reply); showIdeas(); }
function showIdeas() {
  if (dark) { $("ideas").replaceChildren(...nightIdeas(4).map(([q, text, face]) => chip(q, () => ask(q, { text, face, pose: "clasp" })))); $("ideas").classList.remove("off"); return; }
  $("ideas").replaceChildren(...ideas().map(q => { const b = document.createElement("button"); b.type = "button"; b.textContent = q; b.onclick = () => talk(q); return b; }));
  if (!met()) { const b = $("ideas").firstElementChild; b.className = "gold"; b.textContent = "Who are you, really?"; b.onclick = () => $("who").click(); }      // until you have been there once
  if (mayo && met()) $("ideas").lastElementChild.replaceWith(chip("Can I just sit here?", () => { if (!busy && !answering && !sulking) quietly.start(); }));
  $("ideas").classList.remove("off");
}
/* sit with her: everything goes away except her room and the rain (night.js) */
let itRained = false;
const quietly = createQuiet($("still"), {
  start() { itRained = mayo.raining; if (!itRained) { mayo.rain(true); sound.rain(true); } mayo.home(); mayo.standIn(0, 0, innerWidth, innerHeight); talkNo++; tapNo++; bubble("you", "Can I just sit here?"); speak({ text: "It's quiet in here. I like quiet. You can stay, though.", face: "calm", pose: "clasp" }); },
  end(secs) {
    if (!itRained) { mayo.rain(false); sound.rain(false); } makeSpace(); greeted = true; mayo.wake(); tapNo++; $("yours").textContent = "";
    speak(secs > 60 ? { text: "Look at you. I'm proud. Quietly. From in here.", face: "happy", pose: "clasp" } : secs > 20 ? { text: "And you still came to see me. I'll remember that.", face: "happy", pose: "clasp" } : { text: "Okay. I'm still here, though. It's my room.", face: "calm", pose: "clasp" }).then(showIdeas);
  },
});
/* tap her words to see the whole line at once; "Read back" opens everything you both said */
$("line").addEventListener("click", () => mayo?.finish());
$("past").addEventListener("click", () => { $("book").showModal(); log.scrollTop = log.scrollHeight; });
$("book").addEventListener("click", ev => { if (ev.target === $("book")) $("book").close(); });

/* the dialogue box covers the bottom of the room. Mayo stands above it. */
let spot = { x: 0, y: 0, w: innerWidth, h: innerHeight };
function makeSpace() {
  const c = $("chat"), s = stage.getBoundingClientRect();                       // offsetTop = where the box will stand, also while it is still sliding in
  const beside = matchMedia("(max-height: 480px) and (min-width: 561px)").matches;            // a phone held sideways: the box stands next to her
  spot = beside ? { x: 0, y: 0, w: c.offsetLeft, h: s.height } : { x: 0, y: 0, w: s.width, h: Math.max(120, c.offsetTop) };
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

/* swipe = turn her, two fingers or wheel = closer, tap = she feels it, double tap on the room = go there */
const fingers = new Map(); let onHer = true, moved = 0, gap = 0, middle = null, speed = 0, lastT = 0, lastMiss = 0, touchLine = null;
const between = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
view.addEventListener("pointerdown", ev => {
  if (ev.button) return;
  view.setPointerCapture(ev.pointerId); fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (fingers.size === 1) { onHer = !mayo || mayo.isOn(...spotOf(ev)); moved = 0; speed = 0; lastT = ev.timeStamp; mayo?.hold(true); } else if (fingers.size === 2) { gap = spread(); middle = between(); moved = 99; }
});
view.addEventListener("pointermove", ev => {
  const f = fingers.get(ev.pointerId); if (!f) return;
  const dx = ev.clientX - f.x, dy = ev.clientY - f.y; f.x = ev.clientX; f.y = ev.clientY;
  if (fingers.size === 2) { const g = spread(); $("hint").hidden = true; mayo?.zoomBy((g - gap) / 220); gap = g; const m = between(); mayo?.slideBy(m.x - middle.x); mayo?.dragBy(m.y - middle.y); middle = m; return; }
  moved += Math.hypot(dx, dy); if (moved < 7) return;
  view.classList.add("turning"); $("hint").hidden = true;
  const dt = Math.max(1, ev.timeStamp - lastT) / 1000; lastT = ev.timeStamp; speed = speed * .6 + dx * .011 / dt * .4;
  if (onHer) mayo?.turnBy(dx * .011, dy * .006); else { mayo?.walkBy(dx * .006); mayo?.dragBy(dy); }      // on her = turn her, on the room = walk around her
});
const release = ev => {
  if (!fingers.delete(ev.pointerId) || fingers.size) return;
  view.classList.remove("turning"); mayo?.hold(false);
  if (moved >= 7) { if (onHer && moved !== 99 && ev.type === "pointerup" && ev.timeStamp - lastT < 80) mayo?.turnBy(0, 0, speed); }
  else if (ev.type === "pointerup") tap(ev);
};
view.addEventListener("pointerup", release); view.addEventListener("pointercancel", release);
/* the mouse wheel: up = closer, down = further away. With Shift = look up and down (dragging the room does that too) */
let lastWheel = 0, rolling = false;
$("view").parentElement.parentElement.addEventListener("wheel", ev => {
  const pause = ev.timeStamp - lastWheel; lastWheel = ev.timeStamp;
  if (!mayo || $("chat").inert || document.querySelector("dialog[open]")) { rolling = true; return; }
  if (rolling && pause < 500) { ev.preventDefault(); return; } rolling = false;                       // you are still scrolling from the opening: that is not meant for her room
  const line = $("line"); if (line.contains(ev.target) && line.scrollHeight > line.clientHeight + 4) return;            // a long answer scrolls by itself
  ev.preventDefault(); $("hint").hidden = true; const turned = ev.deltaY || ev.deltaX, d = ev.deltaMode ? turned * 33 : turned;
  if (ev.shiftKey) mayo.riseBy(-Math.max(-160, Math.min(160, d)) / 550); else mayo.zoomBy(-Math.sign(d) * Math.min(.14, Math.abs(d) / (ev.ctrlKey ? 200 : 700)));
}, { passive: false });
view.addEventListener("keydown", ev => {
  const k = { ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[ev.key];
  if (k) mayo?.turnBy(...k); else if (ev.key === "+" || ev.key === "=") mayo?.zoomBy(.2); else if (ev.key === "-") mayo?.zoomBy(-.2); else if (ev.key === "Home") mayo?.home(); else return;
  ev.preventDefault();
});
/* the buttons on the left: hold one and it keeps going. W A S D walks, Q and E go around her. */
const GO = { in: k => mayo.zoomBy(.05 * k), out: k => mayo.zoomBy(-.05 * k), left: k => mayo.walkBy(-.1 * k), right: k => mayo.walkBy(.1 * k), home: () => mayo.home() };
for (const b of $("walk").children) {
  const go = GO[b.dataset.go]; let timer = 0, held = false; const stop = () => { clearInterval(timer); timer = 0; };
  b.addEventListener("pointerdown", () => { if (!mayo || b.dataset.go === "home") return; held = true; $("hint").hidden = true; go(1); stop(); timer = setInterval(go, 50, 1); });
  for (const what of ["pointerup", "pointerleave", "pointercancel", "blur"]) b.addEventListener(what, stop);
  b.addEventListener("click", () => { if (!mayo) return; $("hint").hidden = true; if (held) { held = false; go(1.5); return; } go(4); });              // a short press is one good step, the keyboard gets the same
}
setInterval(() => { $("walk").querySelector("[data-go=home]").hidden = !mayo || mayo.atHome; }, 400);
addEventListener("keydown", ev => {
  if (!mayo || $("chat").inert || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest?.("input, textarea, dialog")) return;
  const k = { w: () => mayo.stepBy(0, .15), s: () => mayo.stepBy(0, -.15), a: () => mayo.stepBy(-.15, 0), d: () => mayo.stepBy(.15, 0), q: () => mayo.walkBy(-.2), e: () => mayo.walkBy(.2) }[ev.key.toLowerCase()];
  if (k) { k(); $("hint").hidden = true; }
});
async function tap(ev) {
  const at = spotOf(ev), part = mayo?.touch(...at), thing = part ? null : mayo?.thingAt(...at);
  if (thing) return touchThing(thing);
  if (!part) { if (ev.timeStamp - lastMiss < 400) mayo?.goTo(...at); lastMiss = ev.timeStamp; return; }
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

/* the things in her room: tap one and she tells you about it (see things.js) */
const spotOf = ev => { const r = view.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2]; };
const finds = createFinds($("finds"), $("list")), tag = $("tag"), twinkle = $("twinkle"), less = matchMedia("(prefers-reduced-motion: reduce)");
let cheered = false;
async function touchThing(thing) {
  const news = finds.add(thing); tag.hidden = true; twinkle.toggleAttribute("hidden", true); news ? sound.found() : sound.poke();
  if (thing.does === "purr") sound.purr(); if (thing.does === "flicker") { mayo.flicker(); sound.flicker(); }
  let special = "";
  if (thing.does === "blow" && dark) { mayo.blow(); sound.puff(); special = "Yes. And no, you can't blow it out. It's not your birthday."; }
  if (thing.does === "rain") { if (mayo.party && !cheered) { cheered = true; mayo.cheer(); special = "The lights. I like any holiday with lights."; } else { mayo.rain(!mayo.raining); sound.rain(mayo.raining); } }       // her window: tap it and it starts to rain, tap again and it stops
  if (busy || answering || sulking) { if (news === "last") giveKey(); return; }      // she finishes her sentence first, and she doesn't talk while she is angry
  tapNo++; const reply = roomThing(thing, special); mayo.lookAway(0); mayo.notice(thing);
  document.body.classList.add("talked"); $("yours").textContent = ""; showIdeas(); const mine = tapNo; await speak(reply);
  if (news !== "last") return;                                          // you found everything!
  await wait(500); if (mine === tapNo && !busy) await speak({ text: "Look at you. I'm proud. Quietly. From in here.", face: "happy", pose: "clasp" });
  giveKey();
}
$("finds").onclick = () => { $("gift").open || $("secrets").showModal(); };

/* you bring her something (see gifts.js) */
$("gifts").replaceChildren(...GIFTS.map(gift => { const b = document.createElement("button"), i = new Image(); b.type = "button"; i.src = picture(gift.art); i.alt = ""; b.append(i, gift.name); b.onclick = () => bringHer(gift); return b; }));
$("give").onclick = () => $("tray").showModal();
async function bringHer(gift) {
  $("tray").close(); if (busy || !mayo) return; mayo.wake(); mayo.faceYou(); mayo.finish(); const mine = ++tapNo, turn = talkNo;
  if (sulking) { sulking = false; clearTimeout(sulkTimer); mayo.turnAway(false); await speak(forgive()); if (mine !== tapNo || turn !== talkNo) return; }      // a present always helps
  const i = new Image(); i.src = picture(gift.art); i.className = "flying"; i.style.opacity = 0; stage.append(i); mayo.lookAtPoint(0, -.6);
  /* it flies from below into her hands. Her hands are looked up again for every frame, so it always ends in them, also while she turns or the view moves. */
  const put = (k, size, show) => { const to = mayo.handsAt(), up = Math.sin(k * Math.PI) * 60, y = spot.h + 40 + (to.y - spot.h - 40) * k - up; i.style.transform = `translate(${to.x - 36}px, ${y - 36}px) scale(${size})`; i.style.opacity = show; };
  const play = (secs, draw) => new Promise(done => { const from = performance.now(), next = () => { const k = Math.min(1, (performance.now() - from) / 1000 / secs); draw(k); k < 1 ? requestAnimationFrame(next) : done(); }; next(); });
  if (!less.matches) await play(.95, k => put(1 - (1 - k) ** 2, .7 + .4 * Math.sin(k * Math.PI), Math.min(1, k * 5)));
  play(1.5, k => put(1, .7 - .35 * Math.max(0, k - .75) * 4, 1 - Math.max(0, k - .75) * 4)).then(() => i.remove());
  sound.gave(); mayo.lookAtPoint(0, 0); if (mine !== tapNo || turn !== talkNo) return;
  document.body.classList.add("talked"); $("yours").textContent = ""; await speak(given(gift));
}

/* the reward for finding everything: a key with your name, and the light switch */
const done = () => finds.size === NAMES.length, seen = { get() { try { return localStorage.getItem("mayo-key"); } catch { return "1"; } }, set(v) { try { localStorage.setItem("mayo-key", v); } catch {} } };
let keyFile = null;
function drawKey() {
  const name = $("keyname").value.trim(), picture = keyCard(name, NAMES.length).toDataURL("image/png"), bytes = Uint8Array.from(atob(picture.split(",")[1]), c => c.charCodeAt(0));
  keyFile = new File([bytes], "key-to-mayos-house.png", { type: "image/png" }); $("key").src = $("savekey").href = picture; $("key").alt = `A golden key. The key to Mayo's house, for ${name || "you"}.`; $("sharekey").hidden = !navigator.canShare?.({ files: [keyFile] });
}
function giveKey() {
  for (const d of document.querySelectorAll("dialog[open]")) d.close();
  $("keyname").value ||= yourName(); drawKey(); seen.set("1"); reward(); sound.gift();
  $("petals").replaceChildren(...Array.from({ length: 36 }, (_, i) => { const p = document.createElement("i"); p.style.cssText = `left:${Math.random() * 100}%;--d:${4 + Math.random() * 4}s;--w:${-Math.random() * 6}s;--s:${Math.random() * 120 - 60}px;background:${["#ffc94d", "#e2493f", "#ff8fa8"][i % 3]}`; return p; }));
  $("gift").showModal();
}
function reward() { $("lights").hidden = !done(); $("mykey").hidden = !done(); $("prize").textContent = done() ? "You found everything. The key is yours, and so is the light switch." : `Find all ${NAMES.length} and she gives you something.`; }
$("keyname").addEventListener("input", drawKey); $("gift").querySelector("form").addEventListener("submit", ev => { if (ev.submitter?.value === "dark") setLights(false); });
$("sharekey").onclick = () => navigator.share({ files: [keyFile] }).catch(() => {});
$("mykey").onclick = giveKey; reward();
let told = false;
function setLights(on) {
  if (dark === !on) return; dark = !on; document.body.classList.toggle("dark", dark); mayo?.night(dark); sound.lights(on); $("lights").querySelector("b").textContent = on ? "Lights off" : "Lights on"; $("lights").setAttribute("aria-label", on ? "Turn her lights off" : "Turn her lights on");
  if (dark) { const now = [...$("ideas").children], next = nightIdeas(now.length || 4); if (!now.length) showIdeas(); else now.forEach((b, i) => { const [q, text, face] = next[i]; b.className = "over"; b.onclick = () => ask(q, { text, face, pose: "clasp" }); setTimeout(() => dark && overwrite(b, q, less.matches), 2600 + i * 900); }); } else showIdeas();      // somebody writes over your questions
  if (dark && !told && !busy && !answering && !sulking) { told = true; tapNo++; speak({ text: "Power cuts. It gets very dark in here.", face: "surprised", pose: "shy" }); }
}
$("lights").onclick = () => setLights(dark);
for (const what of ["pointermove", "pointerdown"]) addEventListener(what, ev => mayo?.torch(...spotOf(ev)));
/* you pointed the light at the one outside. It is gone at once, and Mayo has an explanation. */
const EXCUSES = { far: "It's the fridge. It's always the fridge. Turn a light on and look once.", edge: "You've seen my videos? Then you know this window works both ways.", glass: "Horror. The old ones, where the door is the scary part.", door: "Taller than the cat. Shorter than the door." }, excused = new Set();
function caught(where) {
  if (where === "glass") { sound.slam(); mayo.torchDies(1.9); mayo.jump(); $("flash").classList.remove("bad"); void $("flash").offsetWidth; $("flash").classList.add("bad"); } else sound.hush();
  if (excused.has(where)) return; excused.add(where);
  setTimeout(() => { if (busy || answering || sulking || $("chat").inert) return; tapNo++; speak({ text: EXCUSES[where], face: where === "glass" ? "surprised" : "calm", pose: "clasp" }); }, where === "glass" ? 1500 : 400);
}
/* a mouse gets a little name tag */
view.addEventListener("pointermove", ev => {
  const thing = !quietly.on && ev.pointerType === "mouse" && !ev.buttons && !$("chat").inert ? mayo?.thingAt(...spotOf(ev)) : null;
  view.classList.toggle("over", !!thing); tag.hidden = !thing; if (!thing) return;
  tag.textContent = thing.name; tag.style.left = Math.min(ev.clientX, innerWidth - 130) + "px"; tag.style.top = ev.clientY + "px";
});
view.addEventListener("pointerleave", () => { tag.hidden = true; });
/* until you found a few, one of them twinkles now and then */
setInterval(() => {
  twinkle.toggleAttribute("hidden", true); if (!mayo || document.hidden || $("chat").inert || finds.size > 3 || less.matches) return;
  const free = THINGS.filter(t => !finds.has(t)).map(t => mayo.whereIs(t)).filter(p => p && document.elementFromPoint(p.x, p.y) === view), p = free[Math.floor(Math.random() * free.length)];
  if (!p) return; void twinkle.getBoundingClientRect(); twinkle.style.left = p.x + "px"; twinkle.style.top = p.y + "px"; twinkle.toggleAttribute("hidden", false);
}, 3200);

/* nobody there for a while: she falls asleep. Any move wakes her up. */
let greeted = false;
async function wake() {
  if (!mayo?.wake() || greeted || busy || answering) return;
  greeted = true; const turn = talkNo, taps = tapNo; await wait(900); if (turn === talkNo && taps === tapNo && !busy) speak({ text: "Oh good. I was running out of things to say to the lamp.", face: "happy", pose: "clasp" });
}
for (const what of ["pointermove", "pointerdown", "keydown", "wheel"]) addEventListener(what, wake, { passive: true });
setInterval(() => { const p = $("chat").inert ? null : mayo?.asleepAt(); $("zzz").hidden = !p; if (p) { if (!($("zzz").dataset.n++ % 5)) $("dream").src = picture(dreams[Math.floor(Math.random() * dreams.length)]); $("zzz").style.left = p.x + "px"; $("zzz").style.top = p.y + "px"; } }, 600);
/* another tab in front: the title waits for you */
const title = document.title; document.addEventListener("visibilitychange", () => { document.title = document.hidden ? "She's still up." : title; });

/* her own page, and the letters with the cards (about.js, cards.js) */
const cards = createCards({ mayo: () => mayo, voice: text => sound.voice(text), sound });
const about = createAbout({ mayo: () => mayo, voice: text => sound.voice(text), press: () => sound.press(), letters: cards.open, deck: cards.list, closed() { $("chat").inert = false; makeSpace(); $("who").focus({ preventScroll: true }); if (!log.children.length) speak(before ? welcomeBack() : GREETING); } });
const quiet = () => { tapNo++; speakNo++; if (sulking) { sulking = false; clearTimeout(sulkTimer); mayo.turnAway(false); } mayo.finish(); };            // she stops talking first
$("who").onclick = () => { if (!mayo || busy) return; try { localStorage.setItem("mayo-met", "1"); } catch {} $("who").classList.remove("shine"); quiet(); $("chat").inert = true; about.open(); showIdeas(); };
$("post").onclick = () => { if (!mayo || busy) return; quiet(); cards.open(); };

/* the photo card */
let shot = null;
$("photo").onclick = async () => {
  if (!mayo) return; sound.snap(); $("flash").classList.remove("go"); void $("flash").offsetWidth; $("flash").classList.add("go");
  const words = $("say").textContent || GREETING.text, c = card(mayo.photo(PICTURE.w, PICTURE.h), words, $("chat").dataset.mood);
  const blob = await new Promise(r => c.toBlob(r, "image/png")); URL.revokeObjectURL($("shot").src); shot = new File([blob], "mayo.png", { type: "image/png" });
  $("shot").src = $("save").href = URL.createObjectURL(blob); $("shot").alt = `Photo of Mayo. She says: ${words}`; $("share").hidden = !navigator.canShare?.({ files: [shot] }); $("album").showModal();
};
$("share").onclick = () => navigator.share({ files: [shot] }).catch(() => {});             // closing the share window is not an error
for (const id of ["album", "secrets", "gift", "tray"]) $(id).addEventListener("click", ev => { if (ev.target === $(id)) $(id).close(); });

/* was this visitor here before? Only that is kept, in their own browser. */
let before = false; try { before = !!localStorage.getItem("mayo-before"); localStorage.setItem("mayo-before", "1"); } catch {}

/* no opening for people who asked for less motion, or when the address ends in #chat */
const opening = !matchMedia("(prefers-reduced-motion: reduce)").matches && location.hash !== "#chat" && location.hash !== "#about";
if (opening) { document.body.classList.add("falling"); $("chat").inert = true; }
const house = opening ? createHouse(stage) : null;                     // the first picture of her house is there long before the 3D is
house?.first.then(() => document.body.classList.add("outside"));
busy = true; send.disabled = true;
try {
  mayo = await createMayo(view, f => { $("pct").textContent = Math.round(f * 100) + "%"; $("road").style.setProperty("--far", f); }, { thunder: () => sound.thunder(), pop: () => sound.pop(), caught, near: v => sound.dread(v), knock: () => sound.knock() });
  makeSpace(); view.classList.add("ready"); $("loading").hidden = true;
} catch (err) { console.error(err); house?.dispose(); $("left").hidden = $("post").hidden = $("photo").hidden = $("finds").hidden = $("give").hidden = true; $("loading").textContent = "Mayo can't show herself on this device, but she can still talk."; }
if (mayo && opening) await fallIn();
document.body.classList.remove("falling"); $("chat").inert = false; sound.home();
if (!opening) mayo?.begin();
busy = false; send.disabled = false; if (mayo && location.hash === "#about") { showIdeas(); $("who").click(); } else await speak(before ? welcomeBack() : GREETING); if (!talkNo) showIdeas();
if (done() && !seen.get() && !talkNo) giveKey();                     // found everything on an earlier visit, before there was a key

/* the opening: scrolling walks the camera into her house. Ends at the bottom, or with Skip. */
function fallIn() {
  const trail = $("trail"), fall = $("fall"), words = [...fall.querySelectorAll("[data-from]")];
  trail.append($("road").cloneNode(true)); trail.firstChild.id = ""; let was = 0, rest = 0;                       // the cat walks along while you scroll
  return new Promise(done => {
    const onScroll = () => {
      const p = Math.min(1, fall.scrollTop / Math.max(1, fall.scrollHeight - fall.clientHeight)); mayo.scrollFall(p);
      trail.style.setProperty("--far", p); trail.classList.toggle("back", p < was); if (p !== was) { trail.classList.add("walking"); clearTimeout(rest); rest = setTimeout(() => trail.classList.remove("walking"), 220); } was = p;
      const room = FLIGHT_END(); sound.walk(p, p > room ? darkness((p - room) / (1 - room)) : 0);
      $("scroll").classList.toggle("off", p > .01);
      for (const w of words) { const a = +w.dataset.from, b = +w.dataset.to, k = Math.max(0, Math.min(1, (p - a) / .018, (b - p) / .018)); w.style.opacity = k; w.style.transform = `translateY(${(p < (a + b) / 2 ? 1 : -1) * (1 - k) * 30}px)`; }
    };
    mayo.startFall(house, () => { for (const id of ["fall", "scroll", "skip", "trail"]) $(id).hidden = true; mayo.begin(); done(); });
    for (const id of ["fall", "scroll", "skip", "trail"]) $(id).hidden = false;
    fall.scrollTop = 0; onScroll(); fall.addEventListener("scroll", onScroll, { passive: true }); $("skip").onclick = () => mayo.skipFall(); fall.focus({ preventScroll: true });
  });
}
