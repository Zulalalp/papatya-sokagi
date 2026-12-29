// Tüm ses üretimi kodla yapılır; dış dosya yok.
let ctx, music, sfx, timer, step = 0, next = 0;
export const vol = { music: .5, sfx: .7 };
export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { return; }
  music = ctx.createGain(); sfx = ctx.createGain(); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
  music.connect(lp).connect(ctx.destination); sfx.connect(ctx.destination); setVolumes();
  next = ctx.currentTime + .3; timer = setInterval(schedule, 200);
}
export function setVolumes() { if (!ctx) return; music.gain.value = vol.music * .5; sfx.gain.value = vol.sfx * .6; }
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
function note(out, m, t, len, type, g, atk = .01) { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = hz(m); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + atk); a.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(a).connect(out); o.start(t); o.stop(t + len + .05); }
// Ağır vals: Fmaj7 - Dm7 - Gm7 - C7 - Am7 - Dm7 - B♭maj7 - C7
const CH = [[53, 57, 60, 64], [50, 57, 60, 65], [55, 58, 62, 65], [48, 58, 60, 64], [57, 60, 64, 67], [50, 57, 60, 65], [46, 57, 58, 62], [48, 55, 58, 64]];
const SC = [65, 67, 69, 72, 74, 77, 79, 81]; let mel = 3;
function schedule() {
  if (ctx.state !== 'running') return;
  if (next < ctx.currentTime) next = ctx.currentTime + .1;
  while (next < ctx.currentTime + .6) {
    const c = CH[Math.floor(step / 6) % 8], b = step % 6;
    if (b === 0) note(music, c[0] - 12, next, 1.8, 'triangle', .28, .02);
    if (b === 2 || b === 4) for (const n of c.slice(1)) note(music, n, next, .9, 'sine', .08, .03);
    if (Math.random() < (b % 2 ? .22 : .55)) { mel = Math.max(0, Math.min(7, mel + Math.floor(Math.random() * 5) - 2)); note(music, SC[mel], next, 1.3, 'triangle', .13); note(music, SC[mel] + 12, next, .5, 'sine', .035); }
    next += .29; step++;
  }
}
const seq = (ns, gap, len, type, g) => { if (ctx) ns.forEach((n, i) => note(sfx, n, ctx.currentTime + i * gap, len, type, g)); };
export const play = {
  pick: () => seq([74 + Math.floor(Math.random() * 5)], 0, .14, 'sine', .3),
  place: () => seq([67 + [0, 2, 4, 7][Math.floor(Math.random() * 4)], 79], .06, .3, 'triangle', .3),
  vase: () => seq([72, 76, 79, 84], .08, .5, 'triangle', .3),
  award: () => seq([65, 69, 72, 77, 81, 84], .1, .8, 'triangle', .3),
  secret: () => seq([84, 88, 91, 96], .07, .9, 'sine', .28),
  no: () => seq([57, 55], .1, .2, 'sine', .3),
  ui: () => seq([81], 0, .07, 'sine', .15),
  meow: () => { if (!ctx) return; const o = ctx.createOscillator(), a = ctx.createGain(), t = ctx.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(820, t + .12); o.frequency.linearRampToValueAtTime(480, t + .4); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.12, t + .06); a.gain.linearRampToValueAtTime(0, t + .42); o.connect(a).connect(sfx); o.start(t); o.stop(t + .5); },
};
