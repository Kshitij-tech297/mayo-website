// The air in Mayo's room: dust that floats through the light, and the soft glow around her lamp and her candle.
import * as THREE from "three";
const DUST = 90;                                                          // how many specks of dust
const LAMP = [-.74, .93, -1.5], CANDLE = [.65, 1.05, -1.5];               // where the light comes from, in metres

function softDot(stops) {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, a] of stops) r.addColorStop(at, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
export function createAir(scene, calm) {
  const glow = (at, size, ink) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot([[0, .75], [.18, .32], [.5, .09], [1, 0]]), color: ink, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.set(...at); s.scale.setScalar(size); s.renderOrder = 1; scene.add(s); return s; };
  const lamp = glow(LAMP, 1.05, 0xff9a4a), candle = glow(CANDLE, .5, 0xffb45e);
  /* every speck has its own slow path. Close to the lamp it is brighter, far away it disappears. */
  const place = new Float32Array(DUST * 3), ink = new Float32Array(DUST * 3), specks = Array.from({ length: DUST }, () => ({ x: -1.5 + Math.random() * 2.6, y: .3 + Math.random() * 1.9, z: -1.6 + Math.random() * 1.9, a: Math.random() * 6.28, v: .5 + Math.random() }));
  const shape = new THREE.BufferGeometry(); shape.setAttribute("position", new THREE.BufferAttribute(place, 3)); shape.setAttribute("color", new THREE.BufferAttribute(ink, 3));
  const dust = new THREE.Points(shape, new THREE.PointsMaterial({ size: .011, map: softDot([[0, 1], [.4, .5], [1, 0]]), vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); dust.frustumCulled = false; scene.add(dust);
  return {
    /** Every frame. dark = 0 to 1, flame = how bright the candle burns. */
    update(t, dt, dark, flame) {
      const breath = calm ? 1 : 1 + .03 * Math.sin(t * 1.9) + .02 * Math.sin(t * 5.3);
      lamp.material.opacity = .42 * (1 - dark) * breath; candle.material.opacity = (.3 + .35 * dark) * Math.min(1.4, flame);
      specks.forEach((s, i) => {
        if (!calm) { s.y += dt * .012 * s.v; if (s.y > 2.25) s.y = .3; }
        const x = s.x + Math.sin(t * .13 * s.v + s.a) * .12, y = s.y + Math.sin(t * .21 * s.v + s.a * 2) * .04, z = s.z + Math.cos(t * .11 * s.v + s.a) * .1;
        place.set([x, y, z], i * 3); const d = Math.hypot(x - LAMP[0], y - LAMP[1], z - LAMP[2]), c = Math.hypot(x - CANDLE[0], y - CANDLE[1], z - CANDLE[2]);
        const light = ((1 - dark) * Math.exp(-d * 1.1) + flame * .5 * Math.exp(-c * 2.4)) * (.55 + .45 * Math.sin(t * .9 * s.v + s.a * 3)); ink.set([light, light * .78, light * .5], i * 3);
      });
      shape.attributes.position.needsUpdate = shape.attributes.color.needsUpdate = true;
    },
  };
}
