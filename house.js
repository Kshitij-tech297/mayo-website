// The opening: a walk to Mayo's cottage. It was filmed in Blender (blender/web_house.py) as 96 pictures; scrolling moves through them.
// The doorway is cut out of every picture, so the real, live Mayo in the canvas below shows through it.
import { WALK } from "./house/walk.js";

const NEAR = 5;                                                          // how many pictures before and after the current one stay ready
const mix = (a, b, k) => a + (b - a) * k;

export function createHouse(stage) {
  const canvas = document.createElement("canvas"); canvas.id = "house"; stage.append(canvas);
  const g = canvas.getContext("2d"), kind = innerWidth / innerHeight < .8 ? "tall" : "wide", { size: [W, H], steps } = WALK[kind], N = steps.length;
  const files = Array(N), ready = new Map(), busy = new Set(); let now = 0, closed = false;

  /* download: the first picture, then every 16th, 8th, 4th … so there is always something close to show */
  const order = [0]; for (let s = 16; s >= 1; s >>= 1) for (let i = 0; i < N; i += s) if (!order.includes(i)) order.push(i);
  const get = async i => { const r = await fetch(`house/${kind}/${String(i).padStart(3, "0")}.webp`); if (r.ok) files[i] = await r.blob(); };
  const first = get(0).then(() => prepare(0)).then(() => show(0));
  first.then(() => { for (let n = 0; n < 6; n++) (async () => { while (order.length && !closed) { const i = order.shift(); if (files[i]) continue; await get(i).catch(() => {}); gather(); } })(); }).catch(err => console.error(err));
  /* unpack only the pictures around the current one: all 96 at once would fill a phone's memory */
  async function prepare(i) {
    if (ready.has(i) || busy.has(i) || !files[i]) return;
    busy.add(i); try { const b = await createImageBitmap(files[i]); if (closed) b.close(); else ready.set(i, b); } finally { busy.delete(i); }
  }
  function gather() {
    if (closed) return;
    const c = Math.round(now); for (let k = 0; k <= NEAR; k++) for (const i of [c + k, c - k]) if (i >= 0 && i < N) prepare(i);
    if (![...ready.keys()].some(i => Math.abs(i - c) <= 2)) { let best = -1; files.forEach((f, i) => { if (f && (best < 0 || Math.abs(i - c) < Math.abs(best - c))) best = i; }); if (best >= 0) prepare(best); }
    for (const [i, b] of ready) if (Math.abs(i - c) > NEAR + 3 && ready.size > NEAR * 2 + 3) { b.close(); ready.delete(i); }
  }

  /* one soft dot, used for the fireflies and the smoke */
  const dot = (r, gr, b) => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, `rgba(${r},${gr},${b},1)`); q.addColorStop(.25, `rgba(${r},${gr},${b},.35)`); q.addColorStop(1, `rgba(${r},${gr},${b},0)`); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return c; };
  const spark = dot(255, 214, 120), puff = dot(150, 158, 185), sway = { x: 0, y: 0 };

  function show(p, t = 0, dt = 0, w = stage.clientWidth, h = stage.clientHeight, mouse = {}, calm = false) {
    const dpr = Math.min(devicePixelRatio || 1, 1.5), cw = Math.round(w * dpr), ch = Math.round(h * dpr); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    now = Math.max(0, Math.min(N - 1, p * (N - 1))); gather();
    const i = Math.min(N - 2, Math.floor(now)), k = now - i, A = steps[i], B = steps[i + 1], far = 1 - Math.min(1, p / .5);
    const door = A.door.map((v, n) => mix(v, B.door[n], k));                                       // where the doorway is right now, 0 to 1
    sway.x += ((mouse.x || 0) - sway.x) * Math.min(1, dt * 3); sway.y += ((mouse.y || 0) - sway.y) * Math.min(1, dt * 3);
    const big = Math.max(w / W, h / H) * (1 + .02 * far), X = (w - W * big) / 2 - sway.x * w * .008 * far, Y = (h - H * big) / 2 + sway.y * h * .008 * far;           // fill the page, whatever its shape
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const put = (n, alpha) => {                                                                      // zoom a picture a little, so its doorway lies exactly where the doorway is now
      const D = steps[n].door, s = (door[3] - door[1]) / (D[3] - D[1]); let x = (door[0] + door[2]) / 2 - (D[0] + D[2]) / 2 * s, y = (door[1] + door[3]) / 2 - (D[1] + D[3]) / 2 * s;
      if (s >= 1) { x = Math.min(0, Math.max(1 - s, x)); y = Math.min(0, Math.max(1 - s, y)); }
      g.globalAlpha = alpha; g.drawImage(ready.get(n), X + x * W * big, Y + y * H * big, W * big * s, H * big * s);
    };
    if (ready.has(i)) { put(i, 1); if (k > .02 && ready.has(i + 1)) put(i + 1, k); }
    else if (ready.size) put([...ready.keys()].reduce((a, b) => Math.abs(b - now) < Math.abs(a - now) ? b : a), 1);
    /* living things on top: fireflies in the garden, smoke from the chimney */
    const spot = n => { const a = A.spots[n], b = B.spots[n]; return [X + mix(a[0], b[0], k) * W * big, Y + mix(a[1], b[1], k) * H * big, mix(a[2], b[2], k)]; };
    if (!calm) for (const n in A.spots) {
      const [x, y, d] = spot(n); if (d < .6) continue; const u = h / d;                               // u = how big one metre looks there, roughly
      if (n === "smoke") { g.globalCompositeOperation = "source-over"; for (let q = 0; q < 6; q++) { const a = (q / 6 + t * .06) % 1, r = u * (.25 + a * 1.1); g.globalAlpha = Math.min(1, a * 5) * (1 - a) * .30; g.drawImage(puff, x + u * a * .9 - r, y - u * a * 2 - r, r * 2, r * 2); } }
      else { const c = n.charCodeAt(0), fx = x + Math.sin(t * .5 + c) * u * .5, fy = y + Math.sin(t * .8 + c * 2) * u * .22, r = Math.min(26, u * .085); g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.max(0, Math.sin(t * 1.3 + c * 1.7)) * .95; g.drawImage(spark, fx - r, fy - r, r * 2, r * 2); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    return { x0: X + door[0] * W * big, y0: Y + door[1] * H * big, x1: X + door[2] * W * big, y1: Y + door[3] * H * big };
  }
  return {
    first,
    /** p = how far the visitor has walked (0 to 1). Returns where the doorway is on the page, in pixels. */
    update: show,
    hide(on) { canvas.style.visibility = on ? "hidden" : ""; },
    dispose() { closed = true; for (const b of ready.values()) b.close(); ready.clear(); files.length = 0; canvas.remove(); },
  };
}
