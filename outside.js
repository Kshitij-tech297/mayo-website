// What happens outside Mayo's window: rain, lightning, New Year fireworks, and somebody who should not be there.
// Everything here hangs between the painted night and the window frame, so the frame stays in front of it.
import * as THREE from "three";
import { darkInk, moonlit } from "./tour.js";
// Seconds. away = how long it is gone, stay = how long it stays, change = how fast its face changes while your light is somewhere else.
export const GHOST = { away: [5, 11], stay: [6, 10], change: 2.4, awayInTheLight: [40, 80] };
const WRITING = ["LET ME IN", "SHE KNOWS ME", "TURN AROUND"];        // what it writes on the wet glass
const STORM = [9, 19];                                             // seconds between two flashes of lightning
const rand = ([a, b]) => a + Math.random() * (b - a), today = new Date();
export const party = (today.getMonth() === 11 && today.getDate() === 31) || (today.getMonth() === 0 && today.getDate() === 1);      // New Year: fireworks

function texture(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return [t, c.getContext("2d")]; }

const DOOR = new THREE.Vector3(1.16, 1.5, -2.05);                    // the open door on the right behind her
/** glass = { x0, x1, y0, y1, z } in metres. calm = the visitor asked for less motion. on = { caught, near, knock, thunder, pop } are called when they happen. */
export function createOutside(scene, glass, calm, on) {
  const W = 72, H = Math.round(W * (glass.y1 - glass.y0) / (glass.x1 - glass.x0)), [sky, g] = texture(W, H);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(glass.x1 - glass.x0, glass.y1 - glass.y0), new THREE.MeshBasicMaterial({ map: sky, transparent: true, depthWrite: false }));
  pane.position.set((glass.x0 + glass.x1) / 2, (glass.y0 + glass.y1) / 2, glass.z + .006); pane.visible = false; pane.renderOrder = -2; scene.add(pane);

  /* The one outside: the watcher from Episode 6 (blender/web_ghost.py). One picture holds five faces and a hand. */
  const PIC = 1088, FACE = 192, wide = glass.x1 - glass.x0, tall = glass.y1 - glass.y0, midX = (glass.x0 + glass.x1) / 2, midY = (glass.y0 + glass.y1) / 2;
  const sheet = new THREE.TextureLoader().load("room/watcher.webp"), cut = (x, w, h) => { const t = sheet; const m = new THREE.PlaneGeometry(1, 1), uv = m.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (x + uv.getX(i) * w) / PIC, 1 - (1 - uv.getY(i)) * h / 256); return [m, t]; };
  sheet.colorSpace = THREE.SRGBColorSpace; sheet.magFilter = THREE.NearestFilter;
  const person = (x, w, h, order) => { const [shape, map] = cut(x, w, h), m = new THREE.Mesh(shape, moonlit(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))); m.visible = false; m.renderOrder = order; m.position.z = glass.z + .012; scene.add(m); return m; };
  const faces = [0, 1, 2, 3, 4].map(i => person(i * FACE, FACE, 256, -1)), hands = [person(960, 128, 213, 0), person(960, 128, 213, 0)];
  const door = person(0, FACE, 256, 0);                                                      // and once it is not outside any more
  const state = { here: false, next: 0, k: 0, x: 0, y: 0, size: 1, how: "far", visits: 0, mood: 0, since: 0, seen: 0, jump: 0, prints: 0, door: 0 }, spot = new THREE.Vector3();
  function arrive(t, how) {
    const n = state.visits++; state.how = how ?? (n === 0 ? "far" : n % 3 === 1 ? "edge" : "glass"); state.here = true; state.mood = 0; state.since = t; state.seen = 0; state.jump = 0; state.next = t + rand(GHOST.stay) * (state.how === "glass" ? 1.7 : 1);
    [state.x, state.y, state.size] = { far: [midX + wide * (.12 + Math.random() * .2), glass.y0 + .13, .27], edge: [glass.x1 + .05, midY - .06, .95], glass: [midX + .09, midY - .03, 1] }[state.how];
    if (state.how === "glass") on.knock();
  }
  function leave(t) { state.here = false; state.next = t + rand(GHOST.away); }
  function show(t, dt, dark, lit) {
    const s = state, look = s.here && lit(spot.set(s.x, s.y + .16 * s.size, glass.z));
    if (s.here && dark > .5 && s.how === "glass" && !look && !s.jump && t - s.since > GHOST.change && s.mood < 3) { s.mood++; s.since = t; }        // it only moves when you don't look
    if (look && !s.jump) s.seen += dt;
    if (s.jump) { if (t > s.jump) { s.jump = 0; s.k = 0; s.prints = 1; leave(t); if (!calm) s.door = -t - 3.2; } }
    else if (s.here && s.seen > (s.how === "glass" ? .38 : .28)) { if (s.how === "glass" && !calm && dark > .5) { s.jump = t + .42; s.since = t; on.caught("glass"); } else { on.caught(s.how); s.k = Math.min(s.k, .35); leave(t); } }
    s.k += ((s.here ? 1 : 0) - s.k) * (1 - Math.exp(-dt * (s.here ? 1.6 : 9)));
    const rush = s.jump ? 1 - Math.exp(-(t - s.since) * 16) : 0, size = s.size * (1 + rush * .75), sway = calm || rush ? 0 : 1;
    faces.forEach((f, i) => {
      f.visible = s.k > .02 && i === (s.jump ? 4 : s.mood); if (!f.visible) return; f.material.opacity = s.k; f.scale.set(.6 * size, .8 * size, 1);
      f.position.x = s.x + Math.sin(t * .5) * .006 * sway - (s.how === "edge" ? .07 * s.k : 0); f.position.y = s.y - rush * .13 + Math.sin(t * .9) * .004 * sway;
    });
    s.prints = Math.max(0, s.prints - dt / 25); const press = s.here && s.how === "glass";                                          // the marks of its hands stay on the glass for a while
    hands.forEach((h, i) => { h.material.opacity = press ? s.k : s.prints * .3; h.visible = h.material.opacity > .02; h.scale.set((i ? -1 : 1) * .2, .33, 1); h.position.x = midX + (i ? -.2 : .215); h.position.y = glass.y0 + (i ? .15 : .21); });
    /* after that: for a moment something stands in the open door behind her */
    if (s.door < 0 && t > -s.door) s.door = t + 7;
    if (s.door > 0) { const there = lit(spot.copy(DOOR)); if (there) s.seen += dt; if (t > s.door || (there && s.seen > .5)) { if (there) on.caught("door"); s.door = 0; } }
    door.visible = s.door > 0 && dark > .5; if (door.visible) { door.position.copy(DOOR); door.position.y -= .12; door.scale.set(.6, .8, 1); door.material.opacity = 1; }
  }
  /* words on the wet glass, written from the other side */
  const [mist, ink] = texture(150, 60), note = new THREE.Mesh(new THREE.PlaneGeometry(.5, .2), darkInk(new THREE.MeshBasicMaterial({ map: mist, transparent: true, depthWrite: false }))); note.position.set(midX, glass.y1 - .2, glass.z + .016); note.renderOrder = 1; note.visible = false; scene.add(note);
  let letters = 0, nextLetter = 0, words = 0;
  function write(t, dark) {
    if (!rain || dark < .5) { letters = 0; nextLetter = 0; note.visible = false; return; }
    note.visible = true; nextLetter ||= t + 5; if (t < nextLetter) return;
    if (letters >= WRITING[words % WRITING.length].length) { letters = 0; words++; }                  // it was there long enough: the next words
    const text = WRITING[words % WRITING.length];
    letters++; nextLetter = t + (letters === text.length ? 15 : .55 + Math.random() * .5);
    ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, 150, 60); ink.setTransform(-1, 0, 0, 1, 150, 0); ink.fillStyle = "rgba(214,228,240,.85)"; ink.font = 'bold 23px "Segoe Print", "Bradley Hand", cursive';      // mirrored: it stands outside
    let x = 75 - ink.measureText(text).width / 2; [...text.slice(0, letters)].forEach((c, i) => { ink.fillText(c, x, 32 + (i * 7 % 5)); if (i % 3 === 1) ink.fillRect(x + 6, 34, 1, 8 + i * 5 % 14); x += ink.measureText(c).width; }); mist.needsUpdate = true;
  }

  /* weather */
  const drops = Array.from({ length: 85 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 90 + Math.random() * 70, l: 3 + Math.random() * 4 })); let rockets = [], rain = false, wet = 0, bolt = 0, nextBolt = 0, nextRocket = 0, painted = 0, wasDark = null;
  const burst = () => { const x = 12 + Math.random() * (W - 24), y = 10 + Math.random() * H * .32, ink = ["#ffc94d", "#ff8fa8", "#e2493f", "#cfe0ff"][Math.floor(Math.random() * 4)]; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, v = (i % 2 ? 17 : 10) + Math.random() * 3; rockets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, ink }); } on.pop(); };
  function paint(dt) {
    g.clearRect(0, 0, W, H);
    if (bolt > .02) { g.fillStyle = `rgba(196,212,255,${bolt * .6})`; g.fillRect(0, 0, W, H); }
    if (wet > .02) { g.fillStyle = `rgba(20,26,44,${wet * .3})`; g.fillRect(0, 0, W, H); g.fillStyle = `rgba(176,198,236,${wet * .7})`; for (const d of drops) { if (!calm) { d.y += d.v * dt; d.x -= d.v * dt * .12; } if (d.y > H) { d.y = -d.l; d.x = Math.random() * W * 1.1; } g.fillRect(Math.round(d.x), Math.round(d.y), 1, Math.round(d.l)); } }
    rockets = rockets.filter(r => (r.t += dt) < 1.5);
    for (const r of rockets) { const slow = Math.exp(-r.t * 1.6); r.x += r.vx * dt * slow; r.y += (r.vy * slow + 7 * r.t) * dt; g.globalAlpha = Math.max(0, 1 - r.t / 1.5); g.fillStyle = r.ink; g.fillRect(Math.round(r.x), Math.round(r.y), 1, 1); } g.globalAlpha = 1;
    sky.needsUpdate = true;
  }
  return {
    get raining() { return rain; }, rain(v) { rain = v; nextBolt = 0; }, cheer() { for (let i = 0; i < 3; i++) setTimeout(burst, i * 350); },
    /** Every frame. dark = 0 to 1. lit(point, metres) = is the flashlight on it? Returns how bright the lightning is, 0 to 1. */
    update(t, dt, dark, camera, lit) {
      wet += ((rain ? 1 : 0) - wet) * Math.min(1, dt * 1.5); bolt *= Math.exp(-dt * 5);
      if (rain && !calm) { nextBolt ||= t + 4; if (t > nextBolt) { nextBolt = t + rand(STORM); bolt = 1; on.thunder(); if (dark > .9 && !state.here && !state.door) { arrive(t, "glass"); state.k = 1; state.mood = 3; state.next = t + 1.1; } } }
      if (party && !rain && !calm && t > nextRocket) { if (nextRocket) burst(); nextRocket = t + 2 + Math.random() * 4; }
      const busy = wet > .02 || bolt > .02 || rockets.length > 0; if (busy && t - painted > .05) { paint(Math.min(.1, t - painted)); painted = t; } pane.visible = busy; if (!busy) painted = t;
      /* the lights are on: now and then it stands far away between the trees, and is gone when you point at it. In the dark it comes closer every time. */
      const inDark = dark > .5; if (inDark !== wasDark) { wasDark = inDark; state.here = false; state.k = state.prints = state.jump = state.door = 0; state.visits = 0; state.next = t + (inDark ? 2.5 : 25); }
      if (!state.jump && t > state.next) { if (state.here) { leave(t); if (!inDark) state.next = t + rand(GHOST.awayInTheLight); } else if (!lit(spot.set(midX, midY, glass.z))) arrive(t, inDark ? undefined : "far"); }
      write(t, dark); show(t, dt, dark, lit); on.near(inDark ? Math.max(state.k * (state.how === "far" ? .3 : 1), state.door > 0 ? 1 : 0) : 0);
      return bolt;
    },
  };
}
