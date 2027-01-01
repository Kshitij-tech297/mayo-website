// "Who is she?": Mayo's own page. The live 3D Mayo stands in the dark in front of a gothic window, and scrolling moves the camera around her.
// CHAPTERS is the whole page, from top to bottom. Change words and colours here.
//   light = the colour of the window behind her, and of the light on her hair and shoulders.
//   shot = where the camera is (see studio() in mayo.js). x = where she stands on a computer screen, 0 = left, 1 = right.
//   say = sentences with a play button. Use lines she has recorded (voice/lines.js).
import { windowSvg } from "./arch.js";
import { GIFTS, picture } from "./gifts.js";
// written on the dark: you only see it where your light is
const SECRETS = { mayo: "she looks the same\nin every photo", face: "she blinks less when you leave", moods: "there is a seventh", boots: "I never hear her walk", behind: "I stand here too", likes: "she kept the leaf I gave her", letters: "not all of them\nare from her" };
const TURN = Math.PI * 2;
const CHAPTERS = [
  { id: "mayo", menu: "Mayo", light: "#b39a86", side: "left", title: "She was up anyway.",
    text: "One small house, one lamp that stays on, one cat who makes the rules. You walked in at 2 AM and she let you stay.",
    shot: { yaw: .22, tall: 2.12, mid: .95, x: .68 }, face: "calm", pose: "clasp",
    facts: [["Lives in", "A small house at night"], ["Open", "2 AM until you leave"], ["Boss", "The cat"], ["Good with", "Candles"]],
    say: [["Mayo. Glasses, bad attitude, one cat. Nice to meet you, I guess.", "calm", "wave"], ["Because Ketchup was taken. Next question.", "calm", "clasp"]] },
  { id: "face", menu: "Her face", light: "#8c2436", side: "right", title: "This is her party face.",
    text: "Her eyes follow you. She'll say they don't.",
    shot: { yaw: -.3, tall: .66, mid: 1.5, x: .33 }, face: "calm", pose: "clasp",
    say: [["This is just my face. Inside I'm throwing a very small party.", "calm", "clasp"], ["Without them you're a warm blur. With them you're a blur with a face.", "happy", "clasp"], ["Yes. With kitchen scissors. You can tell, but nobody says it.", "annoyed", "clasp"]] },
  { id: "moods", menu: "Her moods", light: "#a97a3c", side: "left", title: "Pick a mood.",
    text: "She has six. She'd tell you she has one.",
    shot: { yaw: .2, tall: 1.08, mid: 1.27, x: .68 }, face: "calm", pose: "clasp",
    moods: [["Calm", "calm", "clasp", "#a97a3c", "I'm fine. This is what fine looks like on me."], ["Happy", "happy", "clasp", "#d2a75c", "You laughed. That one was mine."], ["Annoyed", "annoyed", "think", "#8f1f28", "I'm not mad. You'd know. I turn around."],
      ["Shy", "shy", "shy", "#b5606e", "That's not blush. It's warm in here."], ["Sad", "sad", "clasp", "#5f789e", "I say yes, and then I cry quietly."], ["Surprised", "surprised", "clasp", "#b8743c", "You drew me? With hands and everything? Brave."]] },
  { id: "boots", menu: "Her boots", light: "#66708c", side: "right", title: "Ten minutes to lace.",
    text: "So she never takes them off quickly.",
    shot: { yaw: -.55, tall: .78, mid: .25, tilt: .45, x: .34 }, face: "calm", pose: "clasp",
    say: [["No. These boots are for standing and judging.", "calm", "clasp"], ["Tall enough. The boots do a lot of the work.", "happy", "clasp"], ["Thank you. They're for stamping. I haven't needed to yet.", "calm", "clasp"]] },
  { id: "behind", menu: "Behind her", light: "#6f1626", side: "left", title: "You're behind her now.",
    text: "She knows.",
    shot: { yaw: Math.PI, tall: 1.3, mid: 1.16, x: .67 }, face: "annoyed", pose: "clasp",
    say: [["I know you're behind me.", "annoyed", "clasp"], ["Turn me back around. I can't see what you're doing.", "annoyed", "clasp"], ["I'm good at the one where I say nothing and you get nervous.", "calm", "clasp"]] },
  { id: "likes", menu: "Her things", light: "#a3685a", side: "right", title: "Things she'd fight for.",
    text: "Tap one. She has opinions.",
    shot: { yaw: TURN + .25, tall: 1.2, mid: 1.2, x: .33 }, face: "happy", pose: "clasp", gifts: true },
  { id: "letters", menu: "Her letters", light: "#c0924e", side: "left", title: "She writes back.",
    text: "Three letters a night, and a different Mayo in each one. There are twelve. She pretends not to count.",
    shot: { yaw: TURN - .2, tall: 2.12, mid: .95, x: .68 }, face: "shy", pose: "shy", mail: true },
];
const mix = (a, b, k) => a + (b - a) * k, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), ink = (a, b, k) => `rgb(${rgb(a).map((v, i) => Math.round(mix(v, rgb(b)[i], k))).join(" ")})`;
const el = (tag, cls, words) => { const e = document.createElement(tag); if (cls) e.className = cls; if (words) e.textContent = words; if (tag === "button") e.type = "button"; return e; };
const PLAY = '<svg viewBox="0 0 7 7" width="11" height="11" aria-hidden="true"><path fill="currentColor" d="M1 0L7 3.5L1 7z"/></svg>';

/** on = { mayo(), voice(text), press(), letters(), left(), closed() } */
export function createAbout(on) {
  const $ = id => document.getElementById(id), page = $("about"), poster = $("poster"), index = $("index"), arch = poster.querySelector(".arch");
  const less = matchMedia("(prefers-reduced-motion: reduce)"), side = matchMedia("(max-height: 480px) and (min-width: 561px)"), phone = matchMedia("(max-width: 760px)");
  let open = false, here = -1, talking = 0, moodInk = null; arch.innerHTML = windowSvg;

  /* she says one line. The button that started it fills up while she talks. */
  async function tell(button, text, face, pose) {
    const mine = ++talking, mayo = on.mayo(); mayo.finish(); on.press(); for (const b of page.querySelectorAll(".saying")) b.classList.remove("saying");
    const voice = await on.voice(text); if (mine !== talking || !open) return;
    if ($("hear").dataset.on === "false" && !less.matches) $("hear").animate({ color: ["#ffc94d", "#ffc94d", "#d9c8b8"] }, 1600);      // she talks but the sound is off: the button lights up
    const secs = voice?.total ?? text.length / 24; mayo.setFace(face, secs + 6); mayo.setPose(pose, pose === "wave" ? 2.6 : secs + 1.5); button.classList.add("saying");
    await mayo.say(text, n => button.style.setProperty("--said", Math.min(1, n / text.length)), voice);
    if (mine === talking) button.classList.remove("saying");
  }

  const parts = CHAPTERS.map((c, i) => {
    const s = el("section", "part " + c.side), box = el("div", "tell"); s.id = "about-" + c.id; box.append(el(i ? "h3" : "h2", "", c.title), el("p", "", c.text));
    if (c.facts) { const d = el("dl"); for (const [k, v] of c.facts) { const row = el("div"); row.append(el("dt", "", k), el("dd", "", v)); d.append(row); } box.append(d); }
    if (c.say) { const list = el("div", "lines"); for (const [text, face, pose] of c.say) { const b = el("button", "quote"); b.innerHTML = PLAY; b.append(el("span", "", text)); b.onclick = () => tell(b, text, face, pose); list.append(b); } box.append(list); }
    if (c.moods) {
      const list = el("div", "moods"), said = el("p", "said", "\u00a0"); said.setAttribute("role", "status");
      for (const [name, face, pose, colour, text] of c.moods) { const b = el("button", "mood", name); b.style.setProperty("--its", colour); b.onclick = () => { moodInk = colour; for (const o of list.children) o.setAttribute("aria-pressed", o === b); said.textContent = text; paint(); tell(b, text, face, pose); }; list.append(b); }
      box.append(list, said);
    }
    if (c.gifts) {
      const list = el("div", "shelf"), said = el("p", "said", "\u00a0"); said.setAttribute("role", "status"); const turn = {};
      for (const g of GIFTS) { const b = el("button", "toy"), img = new Image(); img.src = picture(g.art); img.alt = ""; b.append(img, el("span", "", g.name)); b.onclick = () => { const n = turn[g.name] = (turn[g.name] ?? -1) + 1, text = g.say[n % g.say.length]; said.textContent = text; tell(b, text, g.face, "clasp"); }; list.append(b); }
      box.append(list, said);
    }
    if (c.mail) { const row = el("div", "row"), b = el("button", "go", "Open a letter"), all = el("button", "", "All cards"), t = el("button", "", "Talk to her"); b.onclick = () => on.letters(); all.onclick = () => on.deck(); t.onclick = close; row.append(b, all, t); box.append(row); }
    const secret = el("p", "secret", SECRETS[c.id]); secret.setAttribute("aria-hidden", "true"); s.append(box, secret); page.append(s);
    const dot = el("button", "", c.menu); dot.onclick = () => go(i); index.append(dot); return s;
  });
  const go = i => page.scrollTo({ top: parts[i].offsetTop, behavior: less.matches ? "auto" : "smooth" });

  /** Where she stands: beside the words on a computer, above them on a phone. */
  function shot(c) {
    const s = c.shot; if (side.matches) return { tilt: 0, y: .5, ...s, x: s.x < .5 ? .24 : .76, tall: s.tall * 1.08 };
    if (phone.matches) return { tilt: 0, ...s, x: .5, y: .3, tall: s.tall * 1.72 };
    return { tilt: 0, y: .5, ...s };
  }
  /** Everything follows the scrolling: the camera, the window behind her and its light. */
  function paint() {
    if (!open) return;
    const at = page.scrollTop, n = parts.length - 1; let i = 0; while (i < n - 1 && parts[i + 1].offsetTop <= at) i++;
    const raw = Math.max(0, Math.min(1, (at - parts[i].offsetTop) / Math.max(1, parts[i + 1].offsetTop - parts[i].offsetTop))), p = i + raw, u = Math.max(0, Math.min(1, (raw - .12) / .76)), k = u * u * (3 - 2 * u);
    const A = CHAPTERS[i], B = CHAPTERS[i + 1], a = shot(A), b = shot(B), now = {}; for (const key of ["yaw", "tall", "mid", "tilt", "x", "y"]) now[key] = mix(a[key], b[key], k);
    const lightOf = c => c.moods && moodInk ? moodInk : c.light, light = ink(lightOf(A), lightOf(B), k), size = Math.min(1.75, 1 + Math.max(0, 1.86 / now.tall - 1) * .42);
    on.mayo().studio(now, light); poster.style.setProperty("--light", light); poster.style.setProperty("--x", now.x * 100 + "%"); poster.style.setProperty("--y", now.y * 100 + "%");
    arch.style.transform = `translate(-50%, -50%) scale(${size})`;                                               // closer to her = the window comes closer too, but slower
    document.body.style.setProperty("--fade", mix(A.shot.tall > 1.6 ? 94 : 62, B.shot.tall > 1.6 ? 94 : 62, k) + "%");
    const near = Math.round(p); if (near === here) return; here = near;
    [...index.children].forEach((b, j) => j === near ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")); talking++; const m = on.mayo(), c = CHAPTERS[near]; m.finish(); for (const b of page.querySelectorAll(".saying")) b.classList.remove("saying"); m.setFace(c.face, 9999); m.setPose(c.pose, 0);
    parts.forEach((s, j) => s.classList.toggle("here", j === near));
  }
  /* your light: the writing in the dark shows around the pointer */
  page.addEventListener("pointermove", ev => { const s = parts[here]?.lastElementChild; if (!s) return; const r = s.getBoundingClientRect(); s.style.setProperty("--hx", ev.clientX - r.left + "px"); s.style.setProperty("--hy", ev.clientY - r.top + "px"); poster.style.setProperty("--mx", ev.clientX + "px"); poster.style.setProperty("--my", ev.clientY + "px"); });
  page.addEventListener("scroll", paint, { passive: true }); addEventListener("resize", paint);
  page.addEventListener("keydown", ev => { const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[ev.key]; if (d) { ev.preventDefault(); go(Math.max(0, Math.min(parts.length - 1, here + d))); } });
  addEventListener("keydown", ev => { if (open && ev.key === "Escape" && !document.querySelector("dialog[open]")) close(); });

  /* it gets dark for a moment; behind the dark the room and her page change places */
  let moving = false;
  async function wipe(change) {
    if (moving) return; moving = true; const dark = $("wipe"), fade = (a, b, ms) => Promise.race([dark.animate({ opacity: [a, b] }, { duration: less.matches ? 1 : ms, easing: "ease-in-out", fill: "both" }).finished, new Promise(r => setTimeout(r, ms + 200))]);
    await fade(0, 1, 420); change(); await fade(1, 0, 900); for (const a of dark.getAnimations()) a.cancel(); moving = false;
  }
  function show(yes) {
    open = yes; here = -1; talking++; document.body.classList.toggle("about", yes); for (const x of [page, index, $("back"), $("hear")]) x.hidden = !yes;
    if (yes) { page.scrollTop = 0; moodInk = null; paint(); page.focus({ preventScroll: true }); } else { const m = on.mayo(); m.finish(); m.studio(null); m.setFace("calm", 1); m.setPose("clasp", 0); on.closed(); }
  }
  function close() { if (open) wipe(() => show(false)); }
  $("back").onclick = close;
  return { open() { if (!open && on.mayo()) wipe(() => show(true)); }, close, get isOpen() { return open; } };
}
