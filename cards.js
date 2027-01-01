// Letters from Mayo: every night you can open a few, and each one holds a card with a different Mayo on it.
// They look like old tarot cards, I to XII. Free, nothing to buy, and you never get the same card twice.
import { paintWindow } from "./arch.js";
const A_NIGHT = 3;                                                        // how many letters you can open per day
const KEY = "mayo-cards", W = 600, H = 860;
const RARE = { 3: { ink: "#b9a390", chance: 6 }, 4: { ink: "#c98a86", chance: 3 }, 5: { ink: "#d9b368", chance: 1.4 } };       // stars are never shown: they only decide the colour of the lines, and how easily a card comes
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"], SERIF = '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';
/* light = the colour of the window behind her. shot = the camera and her pose (portrait() in mayo.js). say = a line she has recorded. */
const CARDS = [
  { id: "wave", name: "One Wave", stars: 3, light: "#b39a86", shot: { yaw: .15, tall: 1.12, mid: 1.24, pose: "wave", face: "happy" }, say: "There. That's one wave. I only have a few." },
  { id: "tea", name: "Cold Tea", stars: 3, light: "#a97a3c", shot: { yaw: -.35, tall: .95, mid: 1.34, pose: "clasp", face: "sad" }, say: "Tea, and I forget it until it's cold. Then I drink it out of guilt." },
  { id: "clock", name: "Broken Clock", stars: 3, light: "#66708c", shot: { yaw: .4, tall: 1.3, mid: 1.15, pose: "think", face: "calm" }, say: "It's right twice a day. That's more than most of us." },
  { id: "boots", name: "Judging Boots", stars: 3, light: "#8c2436", shot: { yaw: -.5, tall: 1.9, mid: .82, tilt: .22, pose: "think", face: "annoyed" }, say: "No. These boots are for standing and judging." },
  { id: "leaf", name: "One Leaf", stars: 3, light: "#7d8a66", shot: { yaw: .3, tall: 1.05, mid: 1.28, pose: "shy", face: "surprised" }, say: "Mostly leaves. Once a spider. It was a good letter." },
  { id: "fridge", name: "It's the Fridge", stars: 3, light: "#5f7f94", shot: { yaw: -.6, tall: .82, mid: 1.42, pose: "clasp", face: "surprised" }, say: "Hearing the fridge from two rooms away. And I can keep a plant alive. One plant." },
  { id: "blush", name: "Not Blushing", stars: 4, light: "#b5606e", shot: { yaw: .3, tall: .6, mid: 1.5, pose: "shy", face: "shy" }, say: "I'm not blushing. The lamp is red. Shut up." },
  { id: "back", name: "Back of My Head", stars: 4, light: "#6f1626", shot: { yaw: 2.75, tall: 1.05, mid: 1.3, pose: "clasp", face: "angry" }, say: "No. I'm done. Talk to the back of my head." },
  { id: "fry", name: "The Last Fry", stars: 4, light: "#c0924e", shot: { yaw: -.2, tall: .8, mid: 1.42, pose: "clasp", face: "shy" }, say: "When you save the last fry for them. That's all I know." },
  { id: "button", name: "Not a Button", stars: 4, light: "#8f1f28", shot: { yaw: 0, tall: .52, mid: 1.52, pose: "clasp", face: "furious" }, say: "Do I look like a button to you?" },
  { id: "smile", name: "The Smile", stars: 5, light: "#d2a75c", shot: { yaw: .18, tall: .56, mid: 1.51, pose: "clasp", face: "happy" }, say: "I can. Nobody has ever seen it, and that's how it stays." },
  { id: "two", name: "Two in the Morning", stars: 5, light: "#5a6aa0", shot: { yaw: -.45, tall: 1.55, mid: .98, pose: "clasp", face: "calm" }, say: "Nothing good gets decided at this hour. Bed. I'll keep the light on." },
];
const today = () => new Date().toDateString(), wait = ms => new Promise(r => setTimeout(r, ms));

/** on = { mayo(), voice(text), sound } */
export function createCards(on) {
  const $ = id => document.getElementById(id), mail = $("mail"), deck = $("deck"), seal = $("seal"), box = $("card"), less = matchMedia("(prefers-reduced-motion: reduce)"), pictures = new Map();
  let have = { got: [], day: "", left: A_NIGHT }; try { have = { ...have, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch {}
  const fresh = () => { if (have.day !== today()) { have.day = today(); have.left = A_NIGHT; } return have; }, save = () => { try { localStorage.setItem(KEY, JSON.stringify(have)); } catch {} };
  const missing = () => CARDS.filter(c => !have.got.includes(c.id)), can = () => fresh().left > 0 && missing().length > 0;

  /** Paints one card. Mayo on it is the real 3D one, posed for a moment. */
  function draw(c) {
    if (pictures.has(c.id)) return pictures.get(c.id);
    const k = document.createElement("canvas"); k.width = W; k.height = H; const g = k.getContext("2d"), line = RARE[c.stars].ink, top = 640;
    g.fillStyle = "#0b0406"; g.fillRect(0, 0, W, H); const glow = g.createRadialGradient(W / 2, 270, 20, W / 2, 270, 430); glow.addColorStop(0, c.light + "66"); glow.addColorStop(1, c.light + "00"); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    const glass = document.createElement("canvas"); glass.width = W; glass.height = top; const v = glass.getContext("2d"); paintWindow(v, W / 2 - 200 * 1.12, 62, 1.12, c.light);
    v.globalCompositeOperation = "destination-in"; const out = v.createLinearGradient(0, top * .5, 0, top); out.addColorStop(0, "#000"); out.addColorStop(1, "transparent"); v.fillStyle = out; v.fillRect(0, 0, W, top); g.drawImage(glass, 0, 0);
    const her = document.createElement("canvas"); her.width = W; her.height = top; const h = her.getContext("2d"); h.drawImage(on.mayo().portrait({ ...c.shot, light: c.light }, W, top), 0, 0);      // she fades into the dark at the bottom
    h.globalCompositeOperation = "source-atop"; const f = h.createLinearGradient(0, top * .6, 0, top * .98); f.addColorStop(0, "transparent"); f.addColorStop(1, "#0b0406"); h.fillStyle = f; h.fillRect(0, 0, W, top); g.drawImage(her, 0, 50);
    g.strokeStyle = line; g.lineWidth = 2; g.strokeRect(22, 22, W - 44, H - 44); g.lineWidth = 1; g.strokeRect(31, 31, W - 62, H - 62);
    g.textAlign = "center"; g.fillStyle = line; g.font = `400 26px ${SERIF}`; const number = ROMAN[CARDS.indexOf(c)], wide = g.measureText(number).width + 36; g.fillStyle = "#0b0406"; g.fillRect(W / 2 - wide / 2, 14, wide, 26); g.fillStyle = line; g.fillText(number, W / 2, 36);
    g.fillStyle = "#f3e6d8"; g.font = `400 46px ${SERIF}`; g.fillText(c.name, W / 2, top + 78, W - 110);
    let size = 27, lines; do { size -= 1; g.font = `italic 400 ${size}px ${SERIF}`; lines = [""]; for (const word of c.say.split(" ")) { const next = (lines.at(-1) + " " + word).trim(); if (g.measureText(next).width > W - 130 && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next; } } while (lines.length > 2 && size > 17);
    g.fillStyle = "#b9a390"; lines.forEach((l, i) => g.fillText(l, W / 2, top + 122 + i * size * 1.3));
    pictures.set(c.id, k.toDataURL("image/png")); return pictures.get(c.id);
  }

  let no = 0;
  const buttons = () => { $("next").hidden = !can(); $("next").textContent = `Next letter (${fresh().left} left)`; const n = document.querySelector("#post b"); n.textContent = "Letters"; $("post").classList.toggle("new", can()); $("post").setAttribute("aria-label", can() ? `Letters from Mayo: ${have.left} to open` : "Letters from Mayo"); };
  function put(c) {
    const i = new Image(), foil = document.createElement("i"); i.src = draw(c); i.alt = `Card ${ROMAN[CARDS.indexOf(c)]}: ${c.name}. "${c.say}"`; foil.className = "foil"; box.replaceChildren(i, foil); mail.dataset.stars = c.stars; mail.style.setProperty("--rare", RARE[c.stars].ink);
    $("savecard").href = i.src; $("savecard").download = `mayo-${c.id}.png`; $("mailsay").textContent = `${ROMAN[CARDS.indexOf(c)]}. ${c.name}`;
  }
  async function talk(c, mine) { const m = on.mayo(), v = await on.voice(c.say); if (mine !== no || !mail.open) return; m.finish(); m.say(c.say, () => {}, v); }
  /** A sealed letter. Tap it: the seal glows in the colour of the card, then the letter fades and the card turns over. */
  function letter() {
    if (!on.mayo()) return; if (!can()) return list();
    no++; mail.dataset.state = "sealed"; mail.dataset.stars = ""; mail.style.removeProperty("--rare"); box.replaceChildren(); $("mailsay").textContent = "Break the seal"; seal.disabled = false; deck.open && deck.close(); mail.open || mail.showModal(); seal.focus();
  }
  seal.onclick = async () => {
    if (mail.dataset.state !== "sealed" || !can()) return; seal.disabled = true; const mine = ++no;
    let pool = missing(), n = Math.random() * pool.reduce((s, c) => s + RARE[c.stars].chance, 0), c = pool.find(x => (n -= RARE[x.stars].chance) <= 0) ?? pool.at(-1);
    have.got.push(c.id); have.left--; save(); put(c); $("mailsay").textContent = ""; mail.dataset.state = "opening"; on.sound.press();
    if (!less.matches) await wait(c.stars === 5 ? 1700 : 1150); if (mine !== no) return;
    c.stars === 5 ? on.sound.gift() : on.sound.found(); mail.dataset.state = "open"; $("mailsay").textContent = `${ROMAN[CARDS.indexOf(c)]}. ${c.name}`; buttons(); await wait(less.matches ? 0 : 700); if (mine === no) { talk(c, mine); (($("next").hidden ? null : $("next")) ?? $("savecard")).focus({ preventScroll: true }); }
  };
  /** Look at a card you already have. */
  function view(c) { const mine = ++no; deck.open && deck.close(); put(c); mail.dataset.state = "open"; buttons(); mail.open || mail.showModal(); talk(c, mine); }

  function list() {
    fresh(); if (mail.open) mail.close(); $("deckleft").textContent = missing().length === 0 ? "All twelve. She'd never say it, but she's impressed." : `${have.got.length} of ${CARDS.length} found. ${have.left ? `${have.left} ${have.left === 1 ? "letter" : "letters"} left tonight.` : "The mailbox is empty. Come back tomorrow night."}`;
    $("deckopen").hidden = !can();
    $("cards").replaceChildren(...CARDS.map((c, i) => { const b = document.createElement("button"); b.type = "button"; b.style.setProperty("--rare", RARE[c.stars].ink); if (have.got.includes(c.id)) { const im = new Image(); im.alt = c.name; b.append(im); setTimeout(() => { im.src = draw(c); }, pictures.has(c.id) ? 0 : 60); b.onclick = () => view(c); } else { b.disabled = true; b.textContent = ROMAN[i]; b.setAttribute("aria-label", `Card ${ROMAN[i]}, not found yet`); } return b; }));
    deck.open || deck.showModal();
  }
  mail.addEventListener("close", () => { no++; on.mayo()?.finish(); buttons(); });
  $("next").onclick = letter; $("deckopen").onclick = letter; $("allcards").onclick = list;
  for (const d of [mail, deck]) d.addEventListener("click", ev => { if (ev.target === d) d.close(); });
  /* the card leans towards your finger, and the shine moves over it */
  mail.addEventListener("pointermove", ev => { if (less.matches || mail.dataset.state !== "open") return; const r = box.getBoundingClientRect(), x = Math.max(-1, Math.min(1, (ev.clientX - r.left) / r.width * 2 - 1)), y = Math.max(-1, Math.min(1, (ev.clientY - r.top) / r.height * 2 - 1)); box.style.setProperty("--x", x); box.style.setProperty("--y", y); });
  buttons();
  return { letter, list, open: () => can() ? letter() : list() };
}
