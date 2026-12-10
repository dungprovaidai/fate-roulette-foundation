// Original, deterministic audio synthesis for the shared production kit (no external samples, no licensing).
// Writes 16-bit mono WAV files to assets/audio/showcase/. Usage: node scripts/synth-audio.mjs
import fs from 'node:fs';
import path from 'node:path';

const SR = 32000;
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.join(root, 'assets/audio/showcase');
fs.mkdirSync(outDir, { recursive: true });

let seed = 1234567;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const noise = () => rnd() * 2 - 1;
const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const TAU = Math.PI * 2;

function add(dst, src, at, gain = 1) {
  const o = Math.floor(at * SR);
  for (let i = 0; i < src.length && o + i < dst.length; i++) if (o + i >= 0) dst[o + i] += src[i] * gain;
}
function lp(x, cutFn) {
  let y = 0;
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const fc = typeof cutFn === 'function' ? cutFn(i / SR) : cutFn;
    const a = 1 - Math.exp((-TAU * fc) / SR);
    y += a * (x[i] - y);
    out[i] = y;
  }
  return out;
}
function hp(x, fc) {
  const l = lp(x, fc);
  return x.map((v, i) => v - l[i]);
}
function bp(x, cutFn, q = 1) {
  // state-variable filter
  let low = 0, band = 0;
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const fc = typeof cutFn === 'function' ? cutFn(i / SR) : cutFn;
    const f = 2 * Math.sin((Math.PI * Math.min(fc, SR / 6)) / SR);
    low += f * band;
    const high = x[i] - low - band / q;
    band += f * high;
    out[i] = band;
  }
  return out;
}
const env = (n, a, d, curve = 3) => {
  const e = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    e[i] = Math.min(1, t / Math.max(a, 1e-4)) * Math.pow(Math.max(0, 1 - t / d), curve);
  }
  return e;
};
const mulE = (x, e) => x.map((v, i) => v * e[i]);
function reverb(x, mix = 0.3, size = 1) {
  const delays = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => Math.floor(d * size * (SR / 44100)));
  const out = new Float32Array(x.length);
  for (const d of delays) {
    const line = new Float32Array(d);
    let p = 0, damp = 0;
    for (let i = 0; i < x.length; i++) {
      const y = line[p];
      damp += 0.35 * (y - damp);
      line[p] = x[i] + damp * 0.82;
      p = (p + 1) % d;
      out[i] += y / delays.length;
    }
  }
  return x.map((v, i) => v * (1 - mix * 0.5) + out[i] * mix * 2.2);
}
function saw(f, n, detune = 0) {
  const o = new Float32Array(n);
  let ph = rnd();
  for (let i = 0; i < n; i++) {
    ph += (f * (1 + detune)) / SR;
    ph -= Math.floor(ph);
    o[i] = ph * 2 - 1;
  }
  return o;
}
const sine = (fFn, n, ph0 = 0) => {
  const o = new Float32Array(n);
  let ph = ph0;
  for (let i = 0; i < n; i++) {
    const f = typeof fFn === 'function' ? fFn(i / SR) : fFn;
    ph += (TAU * f) / SR;
    o[i] = Math.sin(ph);
  }
  return o;
};
function norm(x, peak = 0.9) {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  return x.map((v) => (v / (m || 1)) * peak);
}
function save(name, x, peak = 0.9, fade = 0.02) {
  const y = norm(x, peak);
  const nf = Math.floor(fade * SR);
  for (let i = 0; i < nf && i < y.length; i++) {
    y[i] *= i / nf;
    y[y.length - 1 - i] *= i / nf;
  }
  const data = Buffer.alloc(44 + y.length * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + y.length * 2, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(SR, 24);
  data.writeUInt32LE(SR * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(y.length * 2, 40);
  for (let i = 0; i < y.length; i++) data.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(y[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(path.join(outDir, name + '.wav'), data);
}

// ---------------- instruments ----------------
function kick(g = 1) {
  const n = Math.floor(0.45 * SR);
  const body = sine((t) => 42 + 110 * Math.exp(-t * 28), n);
  return mulE(body, env(n, 0.001, 0.45, 2.2)).map((v) => v * g);
}
function hat(g = 1, len = 0.05) {
  const n = Math.floor(len * SR);
  return mulE(hp(Float32Array.from({ length: n }, noise), 6000), env(n, 0.001, len, 2)).map((v) => v * g);
}
function bassNote(m, len = 0.3, g = 1) {
  const n = Math.floor(len * SR);
  const f = mtof(m);
  const x = saw(f, n).map((v, i) => v * 0.6 + Math.sin((TAU * f * i) / SR) * 0.6);
  return mulE(lp(x, (t) => 160 + 900 * Math.exp(-t * 14)), env(n, 0.004, len, 1.6)).map((v) => v * g);
}
function bell(m, len = 3, g = 1) {
  const n = Math.floor(len * SR);
  const f = mtof(m);
  const out = new Float32Array(n);
  [[1, 1], [2.01, 0.55], [2.76, 0.45], [5.4, 0.25], [8.93, 0.14]].forEach(([r, a], k) => {
    const s = sine(f * r, n);
    const e = env(n, 0.002, len / (1 + k * 0.55), 2);
    for (let i = 0; i < n; i++) out[i] += s[i] * e[i] * a;
  });
  return out.map((v) => v * g);
}
function pad(midis, len, { cut0 = 300, cut1 = 1800, g = 1, att = 1.2, rel = 1.5 } = {}) {
  const n = Math.floor(len * SR);
  const mix = new Float32Array(n);
  for (const m of midis)
    for (const d of [-0.006, 0, 0.007]) {
      const s = saw(mtof(m), n, d);
      for (let i = 0; i < n; i++) mix[i] += s[i];
    }
  const f = lp(mix, (t) => cut0 + (cut1 - cut0) * Math.min(1, t / len));
  const e = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    e[i] = Math.min(1, t / att) * Math.min(1, (len - t) / rel);
  }
  return mulE(f, e).map((v) => (v * g) / (midis.length * 1.5));
}
function stab(midis, len = 0.35, g = 1) {
  const n = Math.floor(len * SR);
  const mix = new Float32Array(n);
  for (const m of midis) for (const d of [-0.005, 0.005]) { const s = saw(mtof(m), n, d); for (let i = 0; i < n; i++) mix[i] += s[i]; }
  return mulE(lp(mix, (t) => 600 + 3000 * Math.exp(-t * 9)), env(n, 0.012, len, 1.8)).map((v) => (v * g) / midis.length);
}

// ---------------- SFX ----------------
save('tick', (() => {
  const n = Math.floor(0.11 * SR);
  const c = mulE(bp(Float32Array.from({ length: n }, noise), 2600, 3), env(n, 0.0005, 0.05, 2.5));
  const t = mulE(sine(1150, n), env(n, 0.0005, 0.09, 3));
  return c.map((v, i) => v * 1.4 + t[i] * 0.5);
})());
save('spin-whoosh', (() => {
  const n = Math.floor(5 * SR);
  const x = Float32Array.from({ length: n }, noise);
  const f = bp(x, (t) => 250 + 2200 * Math.sin(Math.PI * Math.min(1, t / 5)) ** 1.5, 1.2);
  const trem = f.map((v, i) => v * (0.7 + 0.3 * Math.sin((TAU * (14 - 10 * (i / n)) * i) / SR)));
  return reverb(trem, 0.2);
})());
save('boom', (() => {
  const n = Math.floor(3 * SR);
  const b = mulE(sine((t) => 30 + 70 * Math.exp(-t * 6), n), env(n, 0.002, 3, 1.6));
  const c = mulE(lp(Float32Array.from({ length: n }, noise), 300), env(n, 0.001, 0.5, 3));
  return reverb(b.map((v, i) => v + c[i] * 0.8), 0.35);
})());
save('hit', (() => {
  const n = Math.floor(0.7 * SR);
  const th = mulE(sine((t) => 50 + 130 * Math.exp(-t * 30), n), env(n, 0.001, 0.5, 2));
  const cr = mulE(bp(Float32Array.from({ length: n }, noise), 1800, 0.8), env(n, 0.0005, 0.18, 3));
  return th.map((v, i) => v + cr[i] * 0.9);
})());
save('whoosh', (() => {
  const n = Math.floor(0.8 * SR);
  const x = bp(Float32Array.from({ length: n }, noise), (t) => 400 + 3200 * Math.sin((Math.PI * t) / 0.8), 1.5);
  return mulE(x, env(n, 0.2, 0.8, 1.2));
})());
save('thunder', (() => {
  const n = Math.floor(4 * SR);
  const x = lp(Float32Array.from({ length: n }, noise), (t) => 260 + 140 * Math.sin(t * 9));
  const crack = mulE(hp(Float32Array.from({ length: n }, noise), 1500), env(n, 0.001, 0.25, 4));
  const rumble = x.map((v, i) => v * (0.5 + 0.5 * Math.sin(i / SR * 5) ** 2) * Math.pow(Math.max(0, 1 - i / n), 1.4));
  return reverb(rumble.map((v, i) => v * 1.6 + crack[i] * 0.7), 0.3, 1.4);
})());
save('heartbeat', (() => {
  const o = buf(1.0);
  for (const [at, g] of [[0, 1], [0.24, 0.75]]) {
    const n = Math.floor(0.3 * SR);
    add(o, mulE(sine((t) => 48 + 25 * Math.exp(-t * 25), n), env(n, 0.004, 0.3, 2)), at, g);
  }
  return o;
})());
save('footstep', (() => {
  const n = Math.floor(0.22 * SR);
  const th = mulE(sine((t) => 70 + 60 * Math.exp(-t * 40), n), env(n, 0.001, 0.15, 2));
  const sc = mulE(lp(Float32Array.from({ length: n }, noise), 1400), env(n, 0.001, 0.08, 2.5));
  return th.map((v, i) => v + sc[i] * 0.7);
})());
save('rune-charge', (() => {
  const n = Math.floor(2.5 * SR);
  const out = new Float32Array(n);
  for (const r of [1, 1.5, 2, 3, 4.02]) {
    const s = sine((t) => mtof(50) * r * (1 + 0.8 * (t / 2.5) ** 2), n);
    for (let i = 0; i < n; i++) out[i] += s[i] * (i / n) * 0.3;
  }
  const sh = hp(Float32Array.from({ length: n }, noise), 5000).map((v, i) => v * (i / n) ** 2 * 0.4);
  return reverb(out.map((v, i) => v + sh[i]), 0.25);
})());
save('magic-burst', (() => {
  const o = buf(2);
  [74, 81, 86, 93, 98].forEach((m, i) => add(o, bell(m, 1.8, 0.4), i * 0.02));
  const n = Math.floor(1.2 * SR);
  add(o, bp(Float32Array.from({ length: n }, noise), (t) => 6000 * Math.exp(-t * 3) + 300, 1).map((v, i) => v * Math.pow(1 - i / n, 2) * 1.2), 0);
  add(o, mulE(sine((t) => 55 + 60 * Math.exp(-t * 14), n), env(n, 0.002, 1.2, 2)), 0, 1.1);
  return reverb(o, 0.3);
})());
save('growl', (() => {
  const n = Math.floor(2.4 * SR);
  const src = saw(52, n).map((v, i) => v * (0.6 + 0.4 * Math.sin((TAU * 23 * i) / SR)) + noise() * 0.3);
  const f1 = bp(src, (t) => 520 + 380 * Math.sin(t * 3.1), 4);
  const f2 = bp(src, (t) => 1250 + 500 * Math.sin(t * 2.3 + 1), 5);
  const mixed = src.map((v, i) => Math.tanh((f1[i] * 3 + f2[i] * 2 + v * 0.3) * 1.8));
  return reverb(mulE(mixed, env(n, 0.25, 2.4, 0.8)), 0.25);
})());
save('reveal-sting', (() => {
  const o = buf(3.4);
  add(o, pad([38, 45, 50, 53], 3.4, { cut0: 200, cut1: 2600, att: 0.3, rel: 1.4, g: 1.4 }), 0);
  add(o, bell(74, 3, 0.5), 0.05);
  add(o, bell(77, 3, 0.35), 0.12);
  const n = Math.floor(2.5 * SR);
  add(o, mulE(sine((t) => 32 + 40 * Math.exp(-t * 5), n), env(n, 0.002, 2.5, 1.6)), 0, 1.3);
  return reverb(o, 0.35, 1.3);
})());
save('title-hit', (() => {
  const o = buf(4.5);
  const rev = Float32Array.from({ length: Math.floor(1.6 * SR) }, noise);
  add(o, bp(rev, (t) => 200 + 5000 * (t / 1.6) ** 2, 1.4).map((v, i) => v * (i / rev.length) ** 2 * 0.8), 0);
  const n = Math.floor(3.2 * SR);
  add(o, mulE(sine((t) => 28 + 80 * Math.exp(-t * 8), n), env(n, 0.002, 3.2, 1.6)), 1.6, 1.4);
  add(o, bell(50, 3, 0.7), 1.6);
  add(o, bell(62, 2.8, 0.4), 1.62);
  return reverb(o, 0.35, 1.5);
})());
save('sting-cliff', (() => {
  const o = buf(3.8);
  add(o, pad([50, 51, 56, 57, 62], 3.8, { cut0: 400, cut1: 3500, att: 0.15, rel: 1.8, g: 1.5 }), 0);
  const n = Math.floor(3 * SR);
  add(o, mulE(sine((t) => 90 * Math.exp(-t * 0.9), n), env(n, 0.001, 3, 1.5)), 0.05, 1.2);
  return reverb(o, 0.3, 1.2);
})());
save('glass-shimmer', (() => {
  const o = buf(3.4);
  [81, 85, 88, 93, 97, 100].forEach((m, i) => add(o, bell(m, 2.6, 0.5 - i * 0.04), i * 0.11));
  return reverb(o, 0.4, 1.3);
})());
save('rain-loop', (() => {
  const n = 8 * SR;
  const x = Float32Array.from({ length: n }, noise);
  const o = lp(hp(x, 800), 7000).map((v) => v * 0.6);
  const l = lp(x, 400).map((v) => v * 0.7);
  const m = o.map((v, i) => v + l[i]);
  const f = Math.floor(0.5 * SR); // loop crossfade
  for (let i = 0; i < f; i++) { const a = i / f; m[i] = m[i] * a + m[n - f + i] * (1 - a); }
  return m.slice(0, n - f);
})(), 0.7, 0.001);
save('wind-drone', (() => {
  const n = 10 * SR;
  const x = bp(Float32Array.from({ length: n }, noise), (t) => 320 + 180 * Math.sin(t * 0.7) + 90 * Math.sin(t * 1.9), 3);
  const d = pad([26, 33], 10, { cut0: 200, cut1: 200, g: 0.8, att: 2, rel: 2 });
  return x.map((v, i) => v * 1.6 * (0.6 + 0.4 * Math.sin(i / SR * 0.5)) + d[i] * 1.3);
})(), 0.7, 0.05);

// ---------------- score (D minor, 89s) ----------------
const DUR = 90;
const S = [0, 6, 22, 36, 43, 58, 67, 79, 84, 89];
const music = buf(DUR);
const D = 38; // D2
// opening: drone + bell
add(music, pad([26, 33, 38, 45], 8, { cut0: 120, cut1: 900, g: 1.4, att: 3, rel: 2 }), 0);
add(music, bell(74, 4, 0.5), 3.0);
add(music, bell(62, 4, 0.5), 5.0);
// hunter wheel 6–22: ominous pulse
const hunterChords = [[38, 50, 53, 57], [34, 46, 50, 53], [36, 48, 51, 55], [33, 45, 49, 52]];
for (let b = 0; b < 4; b++) add(music, pad(hunterChords[b], 4.4, { cut0: 200, cut1: 1500, g: 1.15, att: 1.5, rel: 1.8 }), 6 + b * 4);
for (let t = 6; t < 22; t += 1) add(music, kick(0.5 + 0.3 * ((t - 6) / 16)), t);
for (let t = 6.5; t < 22; t += 1) add(music, hat(0.1 + 0.15 * ((t - 6) / 16)), t);
add(music, bell(62, 3, 0.35), 8);
add(music, bell(65, 3, 0.35), 12);
add(music, bell(69, 3, 0.35), 16);
add(music, bell(62, 3, 0.45), 20);
// protector wheel 22–36: warm lift, shimmering arps
const protChords = [[34, 46, 50, 53, 62], [41, 48, 53, 57, 65], [31, 43, 46, 50, 62], [33, 45, 49, 52, 64]];
for (let b = 0; b < 4; b++) add(music, pad(protChords[b], 4, { cut0: 400, cut1: 2800, g: 1.2, att: 0.8, rel: 1.6 }), 22 + b * 3.6);
const arp = [74, 77, 81, 86, 81, 77];
for (let k = 0; k < 14 * 4; k++) add(music, bell(arp[k % 6] + (k % 12 < 6 ? 0 : -2), 1.2, 0.17), 22 + k * 0.25);
for (let t = 22; t < 36; t += 0.5) add(music, kick(0.35 + 0.35 * ((t - 22) / 14)), t);
// reveal 36–43: sparse, low
add(music, pad([26, 38, 45, 53], 8, { cut0: 150, cut1: 1100, g: 1.5, att: 1.2, rel: 3 }), 35.5);
add(music, bell(62, 5, 0.45), 37);
add(music, bell(61, 5, 0.3), 40);
// chase 43–67: driving 140 bpm
const beat = 60 / 140;
const bars = [[38, 38, 41, 38, 36, 38, 41, 43], [34, 34, 37, 34, 33, 34, 37, 38]];
const roots = [38, 38, 34, 33];
for (let bar = 0; 43 + bar * beat * 4 < 67; bar++) {
  const t0 = 43 + bar * beat * 4;
  const root = roots[bar % 4];
  const inten = Math.min(1, 0.55 + (t0 - 43) / 30);
  for (let s = 0; s < 8; s++) add(music, bassNote(root + [0, 0, 3, 0, -2, 0, 3, 5][s], beat * 0.45, 0.9 * inten), t0 + s * beat * 0.5);
  for (let s = 0; s < 4; s++) add(music, kick(0.9 * inten), t0 + s * beat);
  for (let s = 0; s < 16; s++) add(music, hat(s % 4 === 2 ? 0.28 : 0.13), t0 + s * beat * 0.25);
  if (bar % 2 === 0) add(music, stab([root + 24, root + 27, root + 31], 0.4, 0.35 * inten), t0 + beat * 2.5);
  add(music, stab([root + 24, root + 27, root + 31], 0.5, 0.3 * inten), t0 + beat * 3.5);
  if (bar % 4 === 0) add(music, pad([root + 12, root + 19, root + 27], beat * 16, { cut0: 400, cut1: 3200, g: 0.8, att: 2, rel: 1 }), t0);
}
// combat 67–79: heavier
for (let bar = 0; 67 + bar * beat * 4 < 79; bar++) {
  const t0 = 67 + bar * beat * 4;
  const root = roots[bar % 4];
  for (let s = 0; s < 8; s++) add(music, bassNote(root + [0, 0, 12, 0, 0, 7, 0, 5][s], beat * 0.4, 1.0), t0 + s * beat * 0.5);
  for (let s = 0; s < 4; s++) add(music, kick(1.1), t0 + s * beat);
  for (let s = 0; s < 16; s++) add(music, hat(s % 2 ? 0.2 : 0.1), t0 + s * beat * 0.25);
  add(music, stab([root + 24, root + 27, root + 31, root + 36], 0.6, 0.5), t0);
  add(music, stab([root + 24, root + 27, root + 31], 0.4, 0.4), t0 + beat * 2);
  add(music, bell(root + 36, 1.2, 0.25), t0 + beat * 1.5);
}
// cliffhanger 79–84: drop to heartbeat + cluster
add(music, pad([38, 39, 45, 50, 51], 6, { cut0: 200, cut1: 3000, g: 1.5, att: 1.5, rel: 1.5 }), 79);
// ending 84–89: lone bell + low resolve
add(music, pad([26, 38, 45, 50], 6, { cut0: 200, cut1: 700, g: 1.3, att: 0.6, rel: 2.5 }), 83.5);
add(music, bell(74, 5, 0.5), 84.3);
add(music, bell(69, 5, 0.4), 85.6);
add(music, bell(62, 5, 0.5), 87);
save('music-showcase', reverb(music, 0.22, 1.2).map((v) => Math.tanh(v * 0.9)), 0.85, 0.5);
console.log('audio written to', outDir, fs.readdirSync(outDir).join(', '));
