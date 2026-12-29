// Mayo in 3D: loads her web copy, gives her the approved look, and moves her (breathing, blinking, looking, talking, poses).
import * as THREE from "three";
import { GLTFLoader } from "./vendor/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";
import { ride, darkness, mood, candlelit } from "./tour.js";

const FILE = "mayo/mayo-web.vrm", ROOM = "room/room.glb", ROOM_PICTURE = "room/room.webp";
/* the opening: she starts close up, waits, then the camera moves back */
const FLIGHT = .3;            // the first 30 % of the scrolling is the walk into her house, the rest is the ride through her room
export const FLIGHT_END = () => FLIGHT + .02;                              // where the ride through the room begins (0 to 1)
const REST = .42;              // how close she stands while you talk: 0 = whole body, 1 = only her face
const OPEN_WAIT = 2;          // seconds she stays close after the page opens
const OPEN_SPEED = 1.5;       // how fast the camera moves back: 1 = slow, 3 = quick

const PEACH = [1, .815, .665], BODY = [1, .955, .94], KNIT = [.42, .135, .18];   // skin as in blender/mayo_look.py
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- poses: same angles as blender/girl_poses.py ---------- */
const mirror = d => Object.fromEntries(Object.entries(d).map(([k, [x, y, z]]) => [k.replace("left", "right"), [x, -y, -z]]));
const STANCE = {
  hips: [0, .06, .035], spine: [.02, -.03, -.045], chest: [0, -.02, -.02],
  leftUpperLeg: [-.03, 0, -.045], leftLowerLeg: [.05, 0, 0], leftFoot: [-.02, .15, 0],
  rightUpperLeg: [-.2, .12, .065], rightLowerLeg: [.36, 0, 0], rightFoot: [-.14, -.25, 0],
};
const CLASP = { leftUpperArm: [-.32, -.62, -1.2], leftLowerArm: [0, -1.38, 0], leftHand: [.1, 0, -.1] };
const CROSS = { leftUpperArm: [-.3, -.7, -1.22], leftLowerArm: [0, -1.7, 0], leftHand: [0, 0, -.1] };
const CHIN = { leftUpperArm: [-.6, -.08, -1.1], leftLowerArm: [0, -2.25, 0], leftHand: [.1, 0, .3] };
const WAVE = { leftUpperArm: [-.55, .05, -1.05], leftLowerArm: [0, -2.2, 0], leftHand: [1, 0, .1] };            // palm towards you: from the side, the fingers look like one rude finger
const CURL = {
  soft: { Index: .20, Middle: .36, Ring: .44, Little: .40, thumb: [.42, .34, .20] },
  open: { Index: .08, Middle: .06, Ring: .1, Little: .14, thumb: [.05, .1, .1], fan: { Index: -.08, Middle: -.01, Ring: .06, Little: .14 } },
  rest: { Index: .42, Middle: .42, Ring: .46, Little: .48, thumb: [.42, .34, .20] },                 // no single finger sticks out
  point: { Index: 0, Middle: 1.2, Ring: 1.3, Little: 1.35, thumb: [.5, .42, .2] },
};
function fingers(side, kind) {
  const s = side === "left" ? 1 : -1, c = CURL[kind], o = {};
  for (const f of ["Index", "Middle", "Ring", "Little"])
    for (const [part, k] of [["Proximal", 1], ["Intermediate", 1.1], ["Distal", .8]]) o[side + f + part] = [0, part === "Proximal" ? s * (c.fan?.[f] ?? 0) : 0, -s * c[f] * k];
  ["Metacarpal", "Proximal", "Distal"].forEach((p, i) => { o[side + "Thumb" + p] = [0, s * c.thumb[i], 0]; });
  return o;
}
const make = (left, right, L, R, head, neck, sh = 0) => ({
  ...STANCE, ...left, ...mirror(right), ...fingers("left", L), ...fingers("right", R),
  head, neck, leftShoulder: [0, 0, sh], rightShoulder: [0, 0, -sh],
});
const POSES = {
  clasp: make(CLASP, CLASP, "soft", "soft", [.03, .03, .1], [.03, 0, .03]),
  think: make(CROSS, CHIN, "soft", "rest", [-.04, -.08, .15], [-.03, 0, .05]),
  wave: make(CLASP, WAVE, "soft", "open", [.02, .04, -.12], [0, 0, -.05]),
  shy: make(CLASP, CLASP, "soft", "soft", [.13, .08, .16], [.06, 0, .05], .1),
};
/* ---------- faces ---------- */
const FACES = {
  calm: { relaxed: .35, happy: .08 }, happy: { happy: .55 }, annoyed: { angry: .4 }, angry: { angry: .8 }, furious: { angry: 1 }, sad: { sad: .55 }, surprised: { surprised: .55 }, shy: { relaxed: .45, sad: .15 },
};
const MOUTHS = { a: "aa", e: "ee", i: "ih", y: "ih", o: "oh", u: "ou", w: "ou" };

/* ---------- approved look ---------- */
function tint(mat, rgb) {
  for (const key of ["color", "shadeColorFactor"]) {
    const c = mat[key]; if (c) { c.r *= rgb[0]; c.g *= rgb[1]; c.b *= rgb[2]; }
  }
}
const painted = new Map();
/** Warm colour goes on skin only; the stockings painted in the same picture stay black. */
function tintSkinOnly(mat, rgb) {
  const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gain = rgb.map(v => v ** (1 / 2.4));
  for (const key of ["map", "shadeMultiplyTexture"]) {
    const t = mat[key]; if (!t?.image) { if (key === "map") return tint(mat, rgb); continue; }
    if (!painted.has(t.source.uuid)) {
      const c = document.createElement("canvas"); c.width = t.image.width; c.height = t.image.height;
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(t.image, 0, 0); const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
      for (let i = 0; i < d.length; i += 4) { const k = Math.max(0, Math.min(1, (lin(d[i + 2] / 255) - .1) / .2)); for (let j = 0; j < 3; j++) d[i + j] *= 1 + (gain[j] - 1) * k; }
      g.putImageData(im, 0, 0); painted.set(t.source.uuid, c);
    }
    const n = new THREE.CanvasTexture(painted.get(t.source.uuid)); n.colorSpace = t.colorSpace; n.flipY = t.flipY; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.anisotropy = 4;
    mat[key] = n;
  }
}
function blush(geometry) {
  const p = geometry.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let w = 0, lips = 0;
    if (z > .018) {
      w = .55 * Math.exp(-(((Math.abs(x) - .046) / .027) ** 2) - ((y - 1.499) / .015) ** 2);
      lips = Math.exp(-((x / .013) ** 4) - ((y - 1.464) / .0034) ** 2);
    }
    col.set([1 + .17 * w, 1 - .456 * w - .48 * lips, 1 - .236 * w - .22 * lips], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(col, 3));
}
function keyholeTexture(n = 512) {
  const c = document.createElement("canvas"); c.width = c.height = n;
  const g = c.getContext("2d"), im = g.createImageData(n, n);
  const srgb = v => 255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - .055);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = Math.abs((i + .5) * .32 / n - .16), y = (n - j - .5) * .32 / n + 1.16;
    const lo = 1.303 + .039 * (a / .058) ** 1.55, hi = 1.362 - .021 * (a / .058) ** 1.55, gap = Math.min(y - lo, hi - y);
    const shade = Math.exp(-(((a - .004 - (y - 1.3) * .27) / .009) ** 2) - ((y - 1.303) / .029) ** 2), edge = Math.exp(-Math.max(0, gap) / .005);
    im.data.set([srgb(1 - .34 * shade - .07 * edge), srgb(PEACH[1] * .872 * (1 - .42 * shade - .14 * edge)),
      srgb(PEACH[2] * .837 * (1 - .5 * shade - .16 * edge)), 255 * Math.min(1, Math.max(0, gap * 2400 + .5))], (j * n + i) * 4);
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function addKeyhole(top, skin) {
  const src = top.geometry, p = src.attributes.position, idx = src.index, uv = new Float32Array(p.count * 2), keep = [];
  for (let i = 0; i < p.count; i++) uv.set([.5 + p.getX(i) / .32, (p.getY(i) - 1.16) / .32], i * 2);
  for (let t = 0; t < idx.count; t += 3) {
    const v = [0, 1, 2].map(k => idx.getX(t + k));
    if (v.every(i => p.getZ(i) > .016 && Math.abs(p.getX(i)) < .15 && p.getY(i) > 1.2 && p.getY(i) < 1.46)) keep.push(...v);
  }
  const g = new THREE.BufferGeometry();
  for (const k of ["position", "normal", "skinIndex", "skinWeight"]) g.setAttribute(k, src.attributes[k]);
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(keep);
  const m = skin.clone(); m.map = m.shadeMultiplyTexture = keyholeTexture(); m.normalMap = null;
  m.color.setRGB(1, 1, 1); m.transparent = true; m.alphaTest = 0; m.depthWrite = false; m.vertexColors = false; m.ignoreVertexColor = true;
  m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.needsUpdate = true;
  const mesh = new THREE.SkinnedMesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = top.renderOrder + 1;
  top.parent.add(mesh); mesh.position.copy(top.position); mesh.quaternion.copy(top.quaternion); mesh.scale.copy(top.scale);
  mesh.bind(top.skeleton, top.bindMatrix);
}
function dress(scene) {
  let top, skin;
  scene.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    for (const m of [o.material].flat()) {
      const n = m.name;
      if (/Face_00_SKIN/.test(n)) { tint(m, PEACH); if (!m.isOutline) { if (!o.geometry.attributes.color) blush(o.geometry); m.vertexColors = true; m.ignoreVertexColor = false; m.needsUpdate = true; } }
      else if (/Body_00_SKIN/.test(n)) { tintSkinOnly(m, PEACH.map((v, i) => v * BODY[i])); if (!m.isOutline) skin = m; }
      else if (/Tops/.test(n)) { tint(m, KNIT); if (!m.isOutline) top = o; }
      else if (/HAIR/.test(n)) { m.emissive?.multiplyScalar(.2); m.parametricRimColorFactor?.multiplyScalar(.5); }
      else if (/GlassesLowLens/.test(n)) { m.transparent = true; m.opacity = .04; m.depthWrite = false; }
    }
  });
  if (top && skin) addKeyhole(top, skin);
}

function softShadow() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgba(12,4,2,.62)"); r.addColorStop(.5, "rgba(12,4,2,.24)"); r.addColorStop(1, "rgba(12,4,2,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ---------- her bedroom: made by blender/web_room.py, its lamp and candle light is already painted into one picture ---------- */
async function loadRoom(scene, renderer) {
  const [gltf, picture] = await Promise.all([new GLTFLoader().loadAsync(ROOM), new THREE.TextureLoader().loadAsync(ROOM_PICTURE)]);
  picture.flipY = false; picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const paint = candlelit(new THREE.MeshBasicMaterial({ map: picture, side: THREE.DoubleSide })), top = new THREE.Group();
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    o.material = paint; const p = o.geometry.attributes.position, idx = o.geometry.index, low = [], high = [];         // the ceiling becomes its own piece, so it can be lifted off
    for (let t = 0; t < idx.count; t += 3) { const v = [0, 1, 2].map(k => idx.getX(t + k)); (v.every(i => p.getY(i) > 2.37) ? high : low).push(...v); }
    const g = o.geometry.clone(); g.setIndex(high); o.geometry.setIndex(low); top.add(new THREE.Mesh(g, paint));
  });
  scene.add(gltf.scene, top); return top;
}

/* ---------- the stage ---------- */
export async function createMayo(canvas, onProgress) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, .05, 20);
  /* light: a soft warm one from the front, and the hall light from the open door behind her. The hall light throws her real shadow. */
  const key = new THREE.DirectionalLight(0xfff1e4, 1.6); key.position.set(-1.2, 1.9, 2.4);
  const hall = new THREE.DirectionalLight(0xffb878, 1.1); hall.position.set(1.36, 1.95, -2.52); hall.castShadow = true;
  hall.shadow.mapSize.set(1024, 1024); hall.shadow.radius = 5; hall.shadow.blurSamples = 12; hall.shadow.bias = -.0005;
  Object.assign(hall.shadow.camera, { left: -1.6, right: 1.6, top: 1.9, bottom: -1.9, near: .5, far: 8 });
  const all = new THREE.AmbientLight(0xffeee2, .85); scene.add(key, hall, all);
  const lamps = [key, hall, all].map(l => [l, l.intensity]);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const room = loadRoom(scene, renderer).catch(err => console.error("The room did not load", err));      // Mayo still shows without it

  const loader = new GLTFLoader(); loader.register(p => new VRMLoaderPlugin(p));
  const gltf = await loader.loadAsync(FILE, e => onProgress?.(e.total ? e.loaded / e.total : 0));
  const vrm = gltf.userData.vrm; let ceiling = null;
  VRMUtils.removeUnnecessaryVertices?.(gltf.scene);
  dress(vrm.scene); scene.add(vrm.scene); ceiling = await room;
  vrm.scene.traverse(o => { if (o.isMesh) o.castShadow = ![o.material].flat().some(m => /Lens/.test(m.name)); });
  const sb = vrm.springBoneManager;                              // hair and skirt move softly; her body does not wobble
  if (sb) for (const j of [...sb.joints]) if (/bust/i.test(j.bone.name)) sb.deleteJoint(j);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = .010; scene.add(ground);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4, 5), new THREE.ShadowMaterial({ color: 0x0c0402, opacity: .55, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, .012, .6); floor.receiveShadow = true; scene.add(floor);
  const feet = ["leftFoot", "rightFoot", "leftToes", "rightToes"].map(n => vrm.humanoid.getRawBoneNode(n)).filter(Boolean);
  vrm.scene.updateMatrixWorld(true); const at = o => o.getWorldPosition(new THREE.Vector3()), restY = feet.map(f => at(f).y);

  const look = new THREE.Object3D(); scene.add(look); vrm.lookAt.target = look;
  const bones = {}, e = new THREE.Euler(), q = new THREE.Quaternion();
  for (const n of Object.keys(POSES.clasp)) { const b = vrm.humanoid.getNormalizedBoneNode(n); if (b) bones[n] = { node: b, base: new THREE.Quaternion() }; }
  let pose = "clasp", poseUntil = 0, face = "calm", faceUntil = 0, time = 0;
  const faceNow = {}, eye = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, head = { x: 0, y: 0 };
  let blinkAt = 2, blinkT = -1, speech = null, turn = 0;
  const mouth = { aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 };

  /* turning: yaw = which way she faces, tilt = how high we look from, zoom 0 = whole body, 1 = face */
  const view = { yaw: 0, tilt: .05, zoom: 1, spin: 0, held: false }, want = { yaw: 0, tilt: .05, zoom: 1 };
  /* opening: a moment close up, then the camera moves back, she looks around on her own, then rests */
  let introAt = Infinity, slow = 0, busyUntil = 0, sulk = 0, avoid = 0, userAim = -9, glanceAt = Infinity; const glance = { x: 0, y: 0 };
  /* a touch pushes her a little and she swings back, like a soft spring */
  const push = { x: 0, z: 0, vx: 0, vz: 0, head: 0 };
  function applyPose(k) {
    for (const [n, b] of Object.entries(bones)) { q.setFromEuler(e.set(...POSES[pose][n])); b.base.slerp(q, k); b.node.quaternion.copy(b.base); }
  }
  const add = (n, x, y, z) => { q.setFromEuler(e.set(x, y, z)); bones[n]?.node.quaternion.multiply(q); };

  function step(dt) {
    time += dt; const t = time, ease = r => 1 - Math.exp(-dt * r);
    if (poseUntil && t > poseUntil) { pose = "clasp"; poseUntil = 0; }
    if (faceUntil && t > faceUntil) { face = "calm"; faceUntil = 0; avoid = 0; }
    applyPose(ease(5));
    if (!view.held && Math.abs(view.spin) > .02) { want.yaw += view.spin * dt; view.spin *= Math.exp(-dt * 3.5); }
    for (const k of ["yaw", "tilt", "zoom"]) view[k] += (want[k] - view[k]) * ease(k === "zoom" ? (t < slow ? OPEN_SPEED : 8) : sulk ? 4 : 16);
    if (t > introAt) { introAt = Infinity; want.zoom = REST; slow = t + 3.5; busyUntil = t + 15; glanceAt = t + 1.2; }
    if (t > glanceAt) {                                                 // short looks here and there; after a while only now and then
      const own = t < busyUntil, rest = !own || Math.random() < .3;
      glance.x = rest && (glance.x || own) ? 0 : (Math.random() < .5 ? -1 : 1) * (.45 + Math.random() * .5); glance.y = glance.x ? Math.random() * .7 - .45 : 0;
      glanceAt = t + (own ? 1.3 + Math.random() * 1.5 : glance.x ? 1.6 : 9 + Math.random() * 10);
    }
    const alone = t - userAim > 2.5 && !speech && !sulk, ax = alone ? glance.x : aim.x, ay = alone ? glance.y : aim.y;
    vrm.scene.rotation.y = view.yaw; frame();
    for (const a of ["x", "z"]) { push["v" + a] += (-170 * push[a] - 13 * push["v" + a]) * dt; push[a] += push["v" + a] * dt; }
    add("spine", push.x * .5, 0, push.z * .5); add("chest", push.x * .4, 0, push.z * .4);
    const move = calm ? 0 : 1, br = Math.sin(t * 1.7) * move;
    add("chest", br * .012, 0, 0); add("spine", 0, Math.sin(t * .43) * .015 * move, Math.sin(t * .6) * .01 * move);
    add("leftShoulder", 0, 0, br * .012); add("rightShoulder", 0, 0, -br * .012);
    eye.x += (ax - eye.x) * ease(10); eye.y += (ay - eye.y) * ease(10);          // eyes first, head follows
    head.x += (ax - head.x) * ease(alone ? 2 : 3); head.y += (ay - head.y) * ease(alone ? 2 : 3);
    look.position.set(eye.x * 1.1, 1.5 + eye.y * .7 + view.tilt * 2, 3);
    const away = Math.atan2(Math.sin(-view.yaw), Math.cos(-view.yaw)), seen = Math.max(0, Math.min(1, (2.3 - Math.abs(away)) / .8));
    turn += (Math.max(-.85, Math.min(.85, away)) * (sulk ? 0 : seen) + avoid - turn) * ease(4);                // she keeps looking at you until you go behind her
    add("neck", -head.y * .08, head.x * .12 + turn * .4, 0);
    add("head", -head.y * .1 - view.tilt * .25 + push.x * push.head + Math.sin(t * .9) * .008 * move, head.x * .16 + turn * .5, push.z * push.head + Math.sin(t * .5) * .015 * move);
    if (pose === "wave" && move) add("rightHand", 0, 0, Math.sin(t * 9) * .22);

    if (t > blinkAt) { blinkT = 0; blinkAt = t + 2 + Math.random() * 3.5; }
    let blink = 0; if (blinkT >= 0) { blinkT += dt; blink = Math.max(0, 1 - Math.abs(blinkT - .08) / .08); if (blinkT > .16) blinkT = -1; }
    let shape = null, loud = 1;
    if (speech) {
      const { voice } = speech, i = voice ? Math.max(0, voice.letter() - 1) : Math.floor((t - speech.start) * speech.rate);
      if (voice) loud = voice.spoken() ? voice.level() : .8;
      if (voice ? voice.done() : i >= speech.text.length) { speech.done(); speech = null; }
      else { speech.onChar(i + 1); shape = MOUTHS[speech.text[i].toLowerCase()] ?? (/[a-z]/i.test(speech.text[i]) ? "keep" : null); }
    }
    const ex = vrm.expressionManager;
    for (const k in mouth) { const want = k === shape ? .6 * loud : shape === "keep" ? mouth[k] * .6 : 0; mouth[k] += (want - mouth[k]) * ease(20); ex.setValue(k, mouth[k]); }
    for (const k of ["happy", "angry", "sad", "relaxed", "surprised"]) {
      faceNow[k] = (faceNow[k] ?? 0) + ((FACES[face][k] ?? 0) - (faceNow[k] ?? 0)) * ease(6); ex.setValue(k, faceNow[k]);
    }
    ex.setValue("blink", blink * (1 - .5 * (faceNow.happy ?? 0)));
    vrm.update(dt);
  }

  /* the room fills the whole page; Mayo stands in the middle of the part that the chat does not cover */
  let free = null, tour = -1; const FOV = 24, home = { from: new THREE.Vector3(), to: new THREE.Vector3(), wide: FOV };
  function frame() {
    const z = view.zoom, mix = (a, b) => a + (b - a) * z, w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, f = free ?? { x: 0, y: 0, w, h }, aspect = f.w / f.h;
    const tall = mix(Math.max(1.96, .95 / aspect), Math.max(.42, .4 / aspect)) * h / f.h, mid = mix(.79, 1.53);
    const far = tall / 2 / Math.tan(FOV * Math.PI / 360), up = view.tilt;
    camera.position.set(0, mid + Math.sin(up) * far, Math.cos(up) * far); camera.lookAt(0, mid, 0);
    if (tour >= 0) { home.from.copy(camera.position); home.to.set(0, mid, 0); ride(camera, tour, home); }
    if (ceiling) ceiling.visible = camera.position.y < 2.3;                        // looking from above: lift the ceiling off, like a doll house
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); place();
  }
  function place() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, f = free ?? { x: 0, y: 0, w, h };
    camera.aspect = w / h;
    camera.setViewOffset(w, h, w / 2 - (f.x + f.w / 2), h / 2 - (f.y + f.h / 2), w, h); frame();
  }
  /* the opening: her room is drawn here, the pictures of her house lie on top of it (house.js), with a hole where the front door is */
  let house = null, fall = null, goal = null, slide = null;
  function endFall() {
    const done = fall.onEnd; house.dispose(); house = fall = null; tour = -1; light(0); camera.fov = FOV; view.zoom = want.zoom = 1;       // ends close to her face, like the last stop
    slide = { from: { x: 0, y: 0, w: canvas.clientWidth, h: canvas.clientHeight }, k: 0 }; done();
  }
  function light(dark) {
    if (mood.dark.value > .6 && dark < .4 && fall) { face = "surprised"; faceUntil = time + 2.5; blinkT = 0; }                            // the light is back: oh, you
    mood.dark.value = dark; mood.flame.value = calm ? 1 : .92 + .06 * Math.sin(time * 9) + .05 * Math.sin(time * 23.7); for (const [l, full] of lamps) l.intensity = full * (1 - .97 * dark);
    ground.visible = floor.visible = dark < .7;
  }
  function draw(dt) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    if (slide) {                                                      // she moves over to make space for the chat
      slide.k = Math.min(1, slide.k + dt / (calm ? .01 : 1.1)); const k = 1 - (1 - slide.k) ** 3, to = goal ?? slide.from;
      free = Object.fromEntries(["x", "y", "w", "h"].map(a => [a, slide.from[a] + (to[a] - slide.from[a]) * k])); if (slide.k >= 1) slide = null; place();
    }
    if (!house) { renderer.render(scene, camera); return; }
    fall.t += dt; fall.p += (fall.want - fall.p) * (1 - Math.exp(-dt * 7));
    if (fall.p > .985) { endFall(); place(); renderer.render(scene, camera); return; }
    const fly = Math.min(1, fall.p / FLIGHT), q = (fall.p - FLIGHT - .02) / (1 - FLIGHT - .02); light(q > 0 ? darkness(q) : 0);
    if (fly >= 1) {                                                   // through the door: from here on the camera rides through the room
      tour = Math.max(0, q); want.zoom = view.zoom = q > .5 ? 1 : 0; free = null; place(); house.hide(true); renderer.render(scene, camera); return;
    }
    house.hide(false); if (tour >= 0) { tour = -1; camera.fov = FOV; } want.zoom = view.zoom = 0;                      // she stands in the doorway, full body
    const b = house.update(fly, fall.t, dt, w, h, aim, calm), bw = Math.min(w, b.x1 - b.x0), bh = Math.min(h, b.y1 - b.y0), into = Math.min(1, Math.max(0, (fly - .55) / .4));
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; free = { x: cx + (w / 2 - cx) * into - bw / 2, y: cy + (h / 2 - cy) * into - bh / 2, w: bw, h: bh }; place();
    const x0 = Math.max(0, Math.floor(b.x0) - 2), y0 = Math.max(0, Math.floor(b.y0) - 2), x1 = Math.min(w, Math.ceil(b.x1) + 2), y1 = Math.min(h, Math.ceil(b.y1) + 2);
    renderer.autoClear = false; renderer.clear();
    if (x1 <= x0 || y1 <= y0) { renderer.autoClear = true; return; }
    renderer.setScissorTest(true); renderer.setScissor(x0, h - y1, Math.max(1, x1 - x0), Math.max(1, y1 - y0)); renderer.render(scene, camera);      // only the part behind the open door
    renderer.setScissorTest(false); renderer.autoClear = true;
  }
  new ResizeObserver(() => { resize(); draw(0); }).observe(canvas);
  resize(); applyPose(1); for (let i = 0; i < 40; i++) step(1 / 60);
  vrm.scene.updateMatrixWorld(true); vrm.scene.position.y = .008 - Math.min(...feet.map((f, i) => at(f).y - restY[i])); sb?.reset();
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => { let d = Math.min(clock.getDelta(), .25); const d0 = d; while (d > .001) { step(Math.min(d, .05)); d -= .05; } draw(d0); });

  /* which part of her is under the finger: [part, bone, bone, thickness in metres] */
  const PARTS = [["head", "head", null, .15], ["hand", "leftHand", "leftMiddleProximal", .06], ["hand", "rightHand", "rightMiddleProximal", .06],
    ["arm", "leftUpperArm", "leftHand", .08], ["arm", "rightUpperArm", "rightHand", .08], ["body", "hips", "upperChest", .14],
    ["leg", "leftUpperLeg", "leftFoot", .1], ["leg", "rightUpperLeg", "rightFoot", .1], ["boot", "leftFoot", "leftToes", .08], ["boot", "rightFoot", "rightToes", .08]];
  const ray = new THREE.Raycaster(), hit = new THREE.Vector3(), near = new THREE.Vector3();
  function partAt(x, y) {
    ray.setFromCamera(new THREE.Vector2(x, y), camera); let best = null;
    for (const [part, a, b, size] of PARTS) {
      const A = vrm.humanoid.getRawBoneNode(a), B = b && vrm.humanoid.getRawBoneNode(b); if (!A || (b && !B)) continue;
      const p = at(A), q2 = B ? at(B) : p.clone(); if (part === "head") { p.y += .075; q2.y += .075; }
      const d = Math.sqrt(ray.ray.distanceSqToSegment(p, q2, near, hit)) / size, depth = near.distanceTo(camera.position);
      if (d < 1 && (!best || depth - size < best.depth)) best = { part, depth: depth - size, point: near.clone(), centre: hit.clone() };
    }
    if (!best) return null;
    if (best.part === "head") best.part = best.point.y > best.centre.y + .045 ? "hair" : "face";
    if (Math.cos(view.yaw) < -.2) best.part = best.part === "hair" ? "hair" : "back";
    return best;
  }
  return {
    /** Tells her which part of the page is free (in pixels), so the chat never covers her. */
    standIn(x, y, w, h) { goal = { x, y, w, h }; if (!house && !slide) { free = goal; resize(); draw(0); } },
    /** The opening: she is inside her house at night. onEnd runs once, at the end of the ride. */
    startFall(pictures, onEnd) { house = pictures; fall = { p: 0, want: 0, t: 0, onEnd }; draw(0); },
    /** 0 = outside her house, 1 = inside her room */
    scrollFall(p) { if (fall) fall.want = p; },
    skipFall() { if (fall) endFall(); },
    lookAtPoint(x, y) { aim.x = Math.max(-1, Math.min(1, x)); aim.y = Math.max(-1, Math.min(1, y)); if (x || y) userAim = time; },
    /** Starts the opening close-up. Turning her or zooming takes over at once. With "reduce motion" on, there is no camera move. */
    begin(wait = OPEN_WAIT) { introAt = time + (calm ? 0 : wait); if (calm) view.zoom = want.zoom = REST; },
    /** 0 = looks at you, 1 = turns her face away */
    lookAway(k) { avoid = k * .55 * (Math.random() < .5 ? -1 : 1); },
    /** Turns her back on you, or comes back. */
    turnAway(on) { if (!!sulk === on) return; sulk = on ? 1 : 0; view.spin = 0; introAt = Infinity; const full = Math.PI * 2; want.yaw = Math.round(want.yaw / full) * full + (on ? Math.PI * .9 : 0); },
    setPose(name, secs = 0) { pose = POSES[name] ? name : "clasp"; poseUntil = secs ? time + secs : 0; },
    setFace(name, secs = 5) { face = FACES[name] ? name : "calm"; faceUntil = time + secs; },
    /** Moves her mouth through the text. onChar(n) = how many letters are out so far. voice = her recording, or null. */
    say(text, onChar, voice = null) { speech?.done(); voice?.start(); return new Promise(done => { speech = { text, onChar, voice, done: () => { voice?.stop(); onChar(text.length); done(); }, start: time, rate: 24 }; }); },
    /* turning by hand. Never from below: the lowest view is straight on. */
    /** Finishes the line she is saying right now. */
    finish() { speech?.done(); speech = null; },
    hold(on) { view.held = on; if (on) view.spin = 0; },
    turnBy(dx, dy, speed = 0) { if (introAt < Infinity) introAt = time; want.yaw += dx; want.tilt = Math.max(0, Math.min(1.25, want.tilt + dy)); view.spin = calm ? 0 : Math.max(-9, Math.min(9, speed)); },
    zoomBy(d) { introAt = Infinity; glanceAt = Math.min(glanceAt, time + 6); if (time < slow) want.zoom = view.zoom; slow = 0; want.zoom = Math.max(0, Math.min(1, want.zoom + d)); },
    home() { view.spin = 0; introAt = Infinity; glanceAt = Math.min(glanceAt, time + 6); const full = Math.PI * 2; want.yaw = Math.round(want.yaw / full) * full; want.tilt = .05; want.zoom = REST; },
    /** She feels it at once: gets pushed away from the finger, blinks. Returns the part, or null if you missed her. */
    touch(x, y) {
      const h = partAt(x, y); if (!h) return null;
      const side = h.point.clone().sub(h.centre).applyAxisAngle(new THREE.Vector3(0, 1, 0), -view.yaw), k = calm ? .3 : 1;
      const front = Math.cos(view.yaw) >= 0 ? 1 : -1, low = h.part === "leg" || h.part === "boot" ? .4 : 1;
      push.vx -= 1.5 * front * k * low; push.vz += Math.max(-1, Math.min(1, side.x * 14 + (h.centre.x * Math.cos(view.yaw)) * 5)) * 1.8 * k * low;
      push.head = h.part === "face" || h.part === "hair" ? 1.5 : .5; blinkT = 0; blinkAt = time + 2;
      return h.part;
    },
  };
}
