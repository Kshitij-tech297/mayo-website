// The photo card: a picture of Mayo with the last thing she said, made in the browser. It is never uploaded anywhere.
const W = 1080, H = 1350, EDGE = 28, BOX = 330;               // size of the card, the frame, and the box with her words
const GOLD = { calm: "#e8b765", happy: "#ffc94d", annoyed: "#e2493f", shy: "#ff8fa8", sad: "#7fa3d9", surprised: "#ff9a4a" };
export const PICTURE = { w: W - EDGE * 2, h: H - BOX - EDGE };  // the size her picture has to be

function wrap(g, text, width) {
  const lines = [""];
  for (const word of text.split(" ")) { const next = (lines.at(-1) + " " + word).trim(); if (g.measureText(next).width > width && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next; }
  return lines;
}
/** picture = a canvas with Mayo on it. Returns the finished card, also a canvas. */
export function card(picture, words, mood) {
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), gold = GOLD[mood] ?? GOLD.calm;
  g.fillStyle = "#0d0406"; g.fillRect(0, 0, W, H); g.fillStyle = gold; g.fillRect(12, 12, W - 24, H - 24);
  for (const x of [12, W - 24]) for (const y of [12, H - 24]) { g.fillStyle = "#0d0406"; g.fillRect(x, y, 12, 12); }      // corners like pixels
  g.drawImage(picture, EDGE, EDGE, PICTURE.w, PICTURE.h);
  const top = H - BOX, paint = g.createLinearGradient(0, top, 0, H); paint.addColorStop(0, "#321219"); paint.addColorStop(1, "#1a090d");
  g.fillStyle = gold; g.fillRect(12, top - 12, W - 24, 12); g.fillStyle = paint; g.fillRect(EDGE, top, W - EDGE * 2, BOX - EDGE);
  g.font = "700 46px Georgia, serif"; const name = g.measureText("Mayo").width; g.fillStyle = "#0d0406"; g.fillRect(60, top - 54, name + 72, 84); g.fillStyle = gold; g.fillRect(68, top - 46, name + 56, 68);
  g.fillStyle = "#24090d"; g.textBaseline = "alphabetic"; g.fillText("Mayo", 96, top + 4);
  let size = 56, lines; do { size -= 4; g.font = `400 ${size}px Georgia, serif`; lines = wrap(g, words, W - 190); } while (lines.length * size * 1.3 > 190 && size > 22);
  g.fillStyle = "#fff4e6"; lines.forEach((l, i) => g.fillText(l, 96, top + 62 + size * .8 + i * size * 1.3));
  return c;
}

/* the golden key: her glasses are the handle */
const KEY = [".####...####............", "#....#.#....#...........", "#....###....############", "#....#.#....############", ".####...####......#..#..", "..................##.##."];
/** The card you get when you found everything. Returns a canvas. */
export function keyCard(name, count) {
  const w = 1200, h = 820, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), gold = "#ffc94d";
  g.fillStyle = "#0d0406"; g.fillRect(0, 0, w, h); g.fillStyle = gold; g.fillRect(14, 14, w - 28, h - 28);
  const paint = g.createLinearGradient(0, 0, 0, h); paint.addColorStop(0, "#4a1a24"); paint.addColorStop(1, "#1a090d"); g.fillStyle = paint; g.fillRect(28, 28, w - 56, h - 56);
  for (const x of [14, w - 28]) for (const y of [14, h - 28]) { g.fillStyle = "#0d0406"; g.fillRect(x, y, 14, 14); }
  const p = 30, x0 = (w - KEY[0].length * p) / 2, y0 = 100;
  for (const [dx, dy, col] of [[8, 8, "#0d0406"], [0, 0, gold]]) KEY.forEach((row, y) => [...row].forEach((k, x) => { if (k === "#") { g.fillStyle = col; g.fillRect(x0 + x * p + dx, y0 + y * p + dy, p, p); } }));
  g.fillStyle = "#fff2c4"; KEY.forEach((row, y) => [...row].forEach((k, x) => { if (k === "#" && KEY[y - 1]?.[x] !== "#") g.fillRect(x0 + x * p, y0 + y * p, p, 7); }));        // light from above
  g.textAlign = "center"; g.fillStyle = "#fff4e6"; g.font = "700 74px Georgia, serif"; g.fillText("The key to Mayo's house", w / 2, 430);
  g.fillStyle = gold; let size = 84; do g.font = `italic ${--size}px Georgia, serif`; while (g.measureText(`for ${name || "you"}`).width > w - 200); g.fillText(`for ${name || "you"}`, w / 2, 570);
  g.fillStyle = "#dcc0ad"; g.font = "34px Georgia, serif"; g.fillText(`Found all ${count} things in her room`, w / 2, 660); g.fillText(new Date().toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric" }), w / 2, 716);
  return c;
}
