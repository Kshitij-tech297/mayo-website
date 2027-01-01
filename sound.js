// Every sound on the page. Her voice is recorded (voice.js); the browser builds all the others from waves and noise.
import { prepare } from "./voice.js";
// Change LOUD to make something louder or softer (0 = silent).
export const LOUD = { all: .9, words: .8, night: .5, room: .06, voice: .2, steps: .4, door: 1.1, power: .5, cat: .2, taps: .16, rain: .11, scare: .5 };

/* words she never recorded (your name, the time): one tiny note for every second letter. pitch in Hz, wave = sine (soft), triangle (warm) or square (sharp) */
const VOICE = {
  calm: { pitch: 300, wave: "triangle", up: 1.02 }, happy: { pitch: 380, wave: "triangle", up: 1.16 }, shy: { pitch: 350, wave: "sine", up: 1.06 },
  annoyed: { pitch: 235, wave: "square", up: .9 }, sad: { pitch: 235, wave: "sine", up: .9 }, surprised: { pitch: 430, wave: "triangle", up: 1.25 },
};
const rand = (a, b) => a + Math.random() * (b - a), clamp = v => Math.max(0, Math.min(1, v));

/** The sounds themselves. ctx = the browser's sound machine. Kept separate so they can also be measured without playing them. */
export function build(ctx) {
  const master = ctx.createGain(), guard = ctx.createDynamicsCompressor(); master.gain.value = LOUD.all; guard.threshold.value = -12; guard.ratio.value = 8;     // guard = nothing can ever get painfully loud
  master.connect(guard).connect(ctx.destination);
  const rate = ctx.sampleRate, make = (sec, fill) => { const b = ctx.createBuffer(1, Math.ceil(sec * rate), rate); fill(b.getChannelData(0)); return b; };
  const node = (type, set) => { const n = ctx[`create${type}`](); for (const k in set) n[k]?.setValueAtTime ? n[k].setValueAtTime(set[k], 0) : n[k] = set[k]; return n; };
  const filter = (type, frequency, Q = .7) => node("BiquadFilter", { type, frequency, Q }), gain = v => node("Gain", { gain: v });
  const play = (buffer, to, { loop = false, t = ctx.currentTime, speed = 1, offset = 0, len } = {}) => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = loop; s.playbackRate.value = speed; s.connect(to); s.start(t, offset, len); return s; };
  const line = (...nodes) => { nodes.reduce((a, b) => a.connect(b)); return nodes[0]; };
  /* gain that rises quickly and fades out */
  const hit = (t, loud, attack, fade) => { const g = gain(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + attack + fade); return g; };
  const note = (wave, from, to, t, loud, attack, fade, out = master) => { const o = node("Oscillator", { type: wave }); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + attack + fade); line(o, hit(t, loud, attack, fade), out); o.start(t); o.stop(t + attack + fade + .02); };

  const noise = make(4, d => { let low = 0; for (let i = 0; i < d.length; i++) { low = .97 * low + .03 * (Math.random() * 2 - 1); d[i] = low * 5; } for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[d.length - 2000 + i] * (1 - k); } });
  const hiss = make(1, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  const cricket = make(3.2, d => { for (const start of [.1, .82, 1.5, 2.45]) for (let n = 0; n < 4; n++) for (let i = 0; i < .026 * rate; i++) d[Math.floor((start + n * .042) * rate) + i] = Math.sin(i / rate * 4350 * 2 * Math.PI) * Math.sin(i / (.026 * rate) * Math.PI) ** 2; });
  const purrs = make(2.6, d => { for (let i = 0; i < d.length; i++) { const t = i / rate, breath = t < 1.3 ? 1 : .6, edge = Math.min(1, (t % 1.3) * 6, (1.3 - t % 1.3) * 6); d[i] = (Math.random() * 2 - 1) * Math.max(0, Math.sin(t * 25 * 2 * Math.PI)) ** 3 * breath * edge; } });
  const wood = make(1.9, d => { let t = 0; while (t < 1.8) { const k = t / 1.8, i = Math.floor(t * rate); d[i] = (Math.random() < .5 ? -1 : 1) * Math.sin(k * Math.PI) ** .6 * rand(.5, 1); t += 1 / (38 + 70 * Math.sin(k * 2.6) + rand(-9, 9)); } });             // dry wood sticks and slips: a row of tiny knocks

  /* what goes on all the time: night outside, a quiet room, and the cat */
  const night = gain(0), muffle = filter("lowpass", 9000), room = gain(0), cat = gain(0), rain = gain(0); line(night, muffle, master); room.connect(master); cat.connect(master);
  const wind = gain(.09), sway = node("Oscillator", { frequency: .07 }), swayBy = gain(.05); line(sway, swayBy, wind.gain); sway.start();
  play(noise, line(filter("bandpass", 420, .4), wind, night), { loop: true });
  for (const [side, speed, loud] of [[-.7, 1, .09], [.8, .93, .06], [.2, 1.07, .035]]) play(cricket, line(gain(loud), node("StereoPanner", { pan: side }), night), { loop: true, speed, offset: rand(0, 3) });
  play(noise, line(filter("lowpass", 260), gain(.35), room), { loop: true, speed: .7 });
  play(purrs, line(filter("bandpass", 260, .8), gain(2.2), cat), { loop: true });
  play(hiss, line(filter("bandpass", 1500, .35), gain(.5), rain, master), { loop: true, speed: .8 }); play(noise, line(filter("lowpass", 700), rain), { loop: true, speed: 1.3 });
  const slide = (g, v, sec = .5) => g.gain.setTargetAtTime(v, ctx.currentTime, sec / 3);

  const dread = gain(0); for (const f of [46, 49.5, 73]) { const o = node("Oscillator", { type: "triangle", frequency: f }); line(o, dread); o.start(); } line(dread, filter("lowpass", 240), master);        // a low hum while it is near
  const words = gain(LOUD.words); words.connect(master);
  return {
    master, words,
    /** outside: 1 = in the garden, 0 = in her room. nearCat 0 to 1. dark 0 to 1. */
    place(outside, nearCat, dark) { slide(night, LOUD.night * (.13 + .87 * outside)); muffle.frequency.setTargetAtTime(700 + 8300 * outside ** 2, ctx.currentTime, .2); slide(room, LOUD.room * (1 - outside) * (1 - dark), .15); slide(cat, LOUD.cat * nearCat); },
    rain(v) { slide(rain, v ? LOUD.rain : 0, 1.6); },
    /** One letter of her voice. */
    letter(char, mood = "calm", t = ctx.currentTime) {
      const v = VOICE[mood] ?? VOICE.calm, p = v.pitch * (1 + ((char.toLowerCase().charCodeAt(0) * 7) % 9 - 4) * .018), loud = LOUD.voice * (v.wave === "square" ? .5 : v.wave === "sine" ? .9 : .8);
      note(v.wave, p, p * v.up, t, loud, .006, .07, line(filter("lowpass", 1900), master));
      note("sine", p * 2, p * 2 * v.up, t, loud * .25, .004, .04);
    },
    step(t = ctx.currentTime) { const s = rand(.85, 1.15); note("sine", 120 * s, 55, t, LOUD.steps * .7, .004, .1); for (let i = 0; i < 5; i++) play(hiss, line(filter("bandpass", rand(700, 2100), 1.2), hit(t + i * .013, LOUD.steps * rand(.1, .32), .002, .045), master), { t: t + i * .013, offset: rand(0, .8), len: .1 }); },
    door(t = ctx.currentTime) { const out = gain(LOUD.door); out.connect(master); for (const [f, q, loud] of [[430, 9, 5], [980, 14, 4.5], [2150, 16, 2]]) play(wood, line(filter("bandpass", f, q), gain(loud), out), { t }); note("sine", 170, 70, t, LOUD.door * .5, .003, .09); },
    owl(t = ctx.currentTime) { const out = filter("lowpass", 900), far = node("Delay", { delayTime: .23 }), back = gain(.32); out.connect(night); line(out, far, back, night); for (const [at, len] of [[0, .22], [.42, .12], [.6, .5]]) note("sine", 395, 350, t + at, .24, .06, len, out); },
    lightsOut(t = ctx.currentTime) { note("sine", 130, 38, t, LOUD.power, .003, .5); note("sawtooth", 100, 28, t, LOUD.power * .16, .003, .8, line(filter("lowpass", 600), master)); play(hiss, line(filter("bandpass", 1800, .8), hit(t, LOUD.power * .5, .001, .03), master), { t, len: .1 }); },
    lightsOn(t = ctx.currentTime) { for (const at of [0, .09]) play(hiss, line(filter("bandpass", 2600, .9), hit(t + at, LOUD.power * .35, .001, .02), master), { t: t + at, len: .06 }); note("triangle", 240, 236, t + .1, LOUD.power * .12, .02, .5); },
    press(t = ctx.currentTime) { note("square", 520, 700, t, LOUD.taps * .3, .002, .05); note("triangle", 780, 780, t + .05, LOUD.taps * .7, .002, .09); },
    snap(t = ctx.currentTime) { for (const at of [0, .07]) play(hiss, line(filter("bandpass", 3200, .8), hit(t + at, LOUD.taps * 2.2, .001, .03), master), { t: t + at, len: .06 }); },
    found(t = ctx.currentTime) { [660, 880, 1320].forEach((f, i) => note("triangle", f, f, t + i * .08, LOUD.taps * .7, .004, .22)); },
    gift(t = ctx.currentTime) { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { note("triangle", f, f, t + i * .13, LOUD.taps * 1.1, .006, .5); note("sine", f / 2, f / 2, t + i * .13, LOUD.taps * .5, .01, .5); }); },
    thunder(t = ctx.currentTime + rand(.7, 1.6)) { for (const [at, loud] of [[0, .5], [.35, .8], [1, .5]]) play(noise, line(filter("lowpass", rand(110, 220)), hit(t + at, LOUD.power * loud * 1.6, .08, 1.9), master), { t: t + at, speed: rand(.5, .8), len: 2.4 }); },
    pop(t = ctx.currentTime + .5) { note("sine", 90, 45, t, LOUD.taps * .5, .004, .22, muffle); for (let i = 0; i < 5; i++) play(hiss, line(filter("bandpass", rand(1500, 3000), 1), hit(t + .2 + i * rand(.03, .08), LOUD.taps * .12, .001, .02), master), { t: t + .2, len: .8, offset: rand(0, .2) }); },
    hush(t = ctx.currentTime) { play(hiss, line(filter("bandpass", 700, .7), hit(t, LOUD.taps * 1.6, .05, .5), master), { t, len: .7 }); note("sine", 240, 95, t, LOUD.taps * .5, .03, .6); },
    knock(t = ctx.currentTime + .5) { for (const at of [0, .55, 1.25]) { note("sine", 210, 120, t + at, LOUD.scare * .5, .002, .09); play(hiss, line(filter("bandpass", 1900, 5), hit(t + at, LOUD.scare * .5, .001, .05), master), { t: t + at, len: .1 }); } },
    slam(t = ctx.currentTime) {
      note("sine", 95, 34, t, LOUD.scare * 1.5, .002, .7); play(hiss, line(filter("bandpass", 2600, 3), hit(t, LOUD.scare * 1.1, .001, .22), master), { t, len: .4 });
      for (const f of [311, 330, 467, 495, 698]) note("sawtooth", f, f * .94, t + .02, LOUD.scare * .13, .03, 1.1, line(filter("lowpass", 1700), master));
      play(hiss, line(filter("bandpass", 900, 1.2), hit(t + .5, LOUD.scare * .35, .5, .9), master), { t: t + .5, len: .5 });
    },
    dread(v) { slide(dread, v * LOUD.scare * .4, 1.5); },
    puff(t = ctx.currentTime) { play(hiss, line(filter("lowpass", 900), hit(t, LOUD.taps * 2, .03, .22), master), { t, len: .3 }); },
    gave(t = ctx.currentTime) { [587, 880].forEach((f, i) => note("triangle", f, f * 1.01, t + i * .1, LOUD.taps * .8, .005, .25)); },
    poke(t = ctx.currentTime) { note("sine", 330, 620, t, LOUD.taps * 1.6, .004, .1); },
  };
}

/** Turns sound on and off, and decides when each sound is heard. */
export function createSound(...buttons) {                                // all of them do the same and always show the same
  let ctx = null, s = null, on = false, wet = false, was = { p: 0, dark: 0 }, now = [1, 0, 0], letters = 0, owlTimer = 0, purrTimer = 0, walked = 0, lastDread = 0;
  const saved = { get() { try { return localStorage.getItem("mayo-sound"); } catch { return null; } }, set(v) { try { localStorage.setItem("mayo-sound", v); } catch {} } };
  const label = () => { for (const button of buttons) { button.dataset.on = on; button.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on"); button.querySelector("b").textContent = on ? "Sound on" : ctx ? "Sound off" : "Hear her voice"; } };
  const owl = () => { clearTimeout(owlTimer); owlTimer = setTimeout(() => { if (on && !document.hidden && now[0] > .5) s.owl(); owl(); }, rand(14000, 30000)); };
  function turn(v) {
    if (v && !ctx) { try { ctx = new AudioContext(); s = build(ctx); s.place(...now); s.rain(wet); owl(); } catch (err) { console.warn("No sound on this device", err); return; } }
    on = v; if (on) ctx.resume(); s?.master.gain.setTargetAtTime(on ? LOUD.all : 0, ctx.currentTime, .06); label();
  }
  for (const button of buttons) button.addEventListener("click", () => { turn(!on); saved.set(on ? "on" : "off"); });
  /* a browser only allows sound after the visitor clicked or typed something */
  const first = ev => { if (buttons.some(b => b.contains(ev.target))) return; removeEventListener("pointerup", first, true); removeEventListener("keydown", first, true); if (!ctx && saved.get() !== "off") turn(true); };
  addEventListener("pointerup", first, true); addEventListener("keydown", first, true);
  document.addEventListener("visibilitychange", () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  label();
  const ready = () => on && ctx.state === "running", go = name => { if (ready()) s[name](); };
  return {
    /** p = how far they scrolled, 0 to 1. dark = the power cut, 0 to 1. */
    walk(p, dark) {
      const outside = clamp((.3 - p) / .1), cat = clamp(1 - Math.abs(p - .56) / .07); now = [outside, cat, dark]; if (s) s.place(...now);
      walked += Math.abs(p - was.p); if (p < .29 && walked > .017) { walked = 0; go("step"); }
      if (was.p < .07 && p >= .07 && p < .3) go("door");
      if (was.dark < .6 && dark >= .6) go("lightsOut"); if (was.dark > .4 && dark <= .4) go("lightsOn");
      was = { p, dark };
    },
    home() { now = [0, 0, 0]; was = { p: 1, dark: 0 }; s?.place(...now); },
    letter(char, mood) { if (/[\p{L}\p{N}]/u.test(char) && letters++ % 2 === 0 && ready()) s.letter(char, mood); },
    /** Gets her recorded voice for this text ready. null = sound is off, or she never recorded it. */
    async voice(text) {
      if (!ready()) return null;
      try { return await Promise.race([prepare(ctx, s.words, text), new Promise(r => setTimeout(r, 2500, null))]); } catch (err) { console.warn("Her voice did not load", err); return null; }
    },
    press() { go("press"); }, knock() { go("knock"); }, slam() { go("slam"); }, dread(v) { v = Math.round(v * 10) / 10; if (v !== lastDread && ready()) { lastDread = v; s.dread(v); } }, poke() { go("poke"); }, flicker() { go("lightsOn"); }, snap() { go("snap"); }, lights(on) { go(on ? "lightsOn" : "lightsOut"); }, gift() { go("gift"); }, thunder() { go("thunder"); }, pop() { go("pop"); }, hush() { go("hush"); }, puff() { go("puff"); }, gave() { go("gave"); }, rain(v) { wet = v; s?.rain(v); }, found() { go("found"); },
    purr() { if (!ready()) return; s.place(0, 1, 0); clearTimeout(purrTimer); purrTimer = setTimeout(() => s.place(...now), 3500); },
  };
}
