// The ride through Mayo's room, after the camera went through the front door.
// Every stop: when (0 to 1), where the camera is, what it looks at, how wide it sees. Metres; Mayo stands at 0,0,0 and looks towards +z.
import * as THREE from "three";
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const STOPS = [
  { at: 0 },                                                                    // the normal view of her room
  { at: .17, from: V(-.66, 1.02, -.30), to: V(-.70, .86, -1.66), wide: 40 },     // her lamp
  { at: .34, from: V(-.74, 1.08, -.02), to: V(-1.36, .70, -.90), wide: 40 },     // the cat
  { at: .51, from: V(.10, 1.50, -.62), to: V(.155, 1.54, -1.9), wide: 40 },      // the window
  { at: .65, from: V(.40, 1.14, -.86), to: V(.62, 1.0, -1.54), wide: 34 },       // the candle, during the power cut
  { at: .76, from: V(.95, 1.35, .15), to: V(.30, 1.2, -1.0), narrow: V(.62, 1.12, -1.4), wide: 34 },         // around her, in the dark
  { at: .87 },                                                                  // her face
];
const soft = t => t * t * (3 - 2 * t), step = (a, b, x) => soft(Math.max(0, Math.min(1, (x - a) / (b - a))));
/** The power cut. How dark the room is: the lights flicker, go out, and later jump back on. */
const CUT = [[.545, 0], [.553, .75], [.562, .1], [.578, .85], [.588, .25], [.603, 1], [.845, 1], [.852, .35], [.858, .9], [.87, 0]];
export function darkness(q) {
  if (q <= CUT[0][0]) return 0;
  for (let i = 1; i < CUT.length; i++) if (q < CUT[i][0]) { const [a, x] = CUT[i - 1], [b, y] = CUT[i]; return x + (y - x) * step(a, b, q); }
  return 0;
}
const path = new THREE.CatmullRomCurve3(STOPS.map(() => V(0, 0, 0)), false, "centripetal"), pos = V(0, 0, 0), look = V(0, 0, 0);
/** Moves the camera. home = { from, to, wide } is where it would stand without the ride. */
export function ride(camera, q, home) {
  const n = STOPS.length - 1; let i = 0; while (i < n - 1 && q > STOPS[i + 1].at) i++;
  const a = STOPS[i], b = STOPS[i + 1], k = step(a.at, b.at, q), tall = camera.aspect < 1 ? 1.35 : 1;       // a phone is narrow, so it looks a bit wider
  STOPS.forEach((s, j) => path.points[j].copy(s.from ?? home.from)); path.getPoint((i + k) / n, pos);
  const aim = s => (tall > 1 && s.narrow) || s.to || home.to; look.lerpVectors(aim(a), aim(b), k);                 // narrow = where a phone looks, so the candle stays in view
  const w = s => s.wide ? s.wide * tall : home.wide; camera.fov = w(a) + (w(b) - w(a)) * k; camera.updateProjectionMatrix();
  camera.position.copy(pos); camera.lookAt(look);
}
/* light that can go out: everything painted gets dark, except around the candle */
export const mood = { dark: { value: 0 }, flame: { value: 1 }, torch: { value: V(-999, -999, 1) }, bolt: { value: 0 } };       // torch = the flashlight: x, y, size, in pixels
const BEAM = "float beam = dark * (1. - smoothstep(torch.z * .3, torch.z, distance(gl_FragCoord.xy, torch.xy)));";
/** Things on her walls that only show in the dark. In the light of the flashlight (glow false), or only outside of it (glow true). */
export function darkInk(material, glow = false) {
  material.customProgramCacheKey = () => "darkInk" + glow;             // two different shaders: three.js must not mix them up
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, mood);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float dark; uniform vec3 torch;").replace("#include <map_fragment>", `#include <map_fragment>\n${BEAM}\ndiffuseColor.a *= ${glow ? "smoothstep(.2, .6, dark) * (1. - smoothstep(0., .15, beam))" : "beam"};`);
  };
  return material;
}
/** The one outside: only a cold hint of it in the dark, everything in your flashlight or in lightning. Its eyes always shine a little. */
export function moonlit(material) {
  material.customProgramCacheKey = () => "moonlit";
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, mood);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float dark; uniform float bolt; uniform vec3 torch;").replace("#include <map_fragment>", `#include <map_fragment>
        ${BEAM}
        float shine = smoothstep(.42, .8, dot(diffuseColor.rgb, vec3(.333)));
        diffuseColor.rgb *= mix(vec3(.2, .25, .36) + shine * vec3(.75, .7, .6), vec3(1.5, 1.45, 1.35), clamp(beam + bolt, 0., 1.));`);
  };
  return material;
}
export function candlelit(material) {
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, mood);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRoom;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoom = (modelMatrix * vec4(position, 1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRoom; uniform float dark; uniform float flame; uniform float bolt; uniform vec3 torch;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        float far = distance(vRoom, vec3(.65, 1.02, -1.54));
        vec3 glow = vec3(1.25, .86, .52) * flame * (exp(-far * far * 7.) * 1.1 + .16 * exp(-far * 1.6)) + vec3(.012, .012, .022);
        ${BEAM}
        diffuseColor.rgb *= mix(vec3(1.), glow, dark) + vec3(1.05, .95, .78) * beam + vec3(.7, .85, 1.35) * bolt * (.45 + 2.6 * exp(-1.1 * distance(vRoom, vec3(.15, 1.3, -1.5))));`);
  };
  return material;
}
