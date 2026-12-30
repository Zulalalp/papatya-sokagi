// Klavye + fare + oyun kolu -> ortak eylemler
export const input = { mx: 0, my: 0, lookX: 0, lookY: 0, held: {}, pressed: new Set(), device: 'kbm', padConnected: false };
const KEYS = { KeyE: 'pick', KeyF: 'place', KeyQ: 'prev', KeyR: 'next', ShiftLeft: 'sprint', ShiftRight: 'sprint', Space: 'jump', KeyM: 'map', Tab: 'map', KeyK: 'skills', KeyC: 'album', KeyB: 'awards', KeyV: 'view', KeyT: 'focus', Digit1: 'sk0', Digit2: 'sk1', Digit3: 'sk2', Digit4: 'sk3', Digit5: 'sk4', Digit6: 'sk5', KeyX: 'drop', Escape: 'pause', KeyP: 'pause', KeyH: 'help' };
// Standart eşleme: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 Back, 9 Start, 10 L3, 11 R3, 12-15 D-pad
const PAD = { 0: 'pick', 7: 'pick', 2: 'place', 6: 'place', 1: 'jump', 3: 'use', 4: 'prev', 5: 'next', 8: 'map', 9: 'pause', 10: 'sprint', 11: 'focus', 12: 'skills', 13: 'drop', 14: 'slotL', 15: 'slotR' };
const keys = new Set(), mouse = new Set(), padPrev = {}; let padHeld = {}, dx = 0, dy = 0, sprintLatch = false;
export const nav = { handler: null, active: () => false };   // menü gezintisi (oyun kolu)
const repeat = { dir: null, t: 0 };
const typing = (e) => /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range';

export function initInput(canvas) {
  addEventListener('keydown', (e) => {
    input.device = 'kbm';
    if (typing(e)) { if (e.code === 'Escape') input.pressed.add('pause'); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Tab' && nav.active()) return;
    const a = KEYS[e.code];
    if (nav.active() && !['pause', 'map', 'skills', 'album', 'awards', 'help'].includes(a)) return;
    if (a || /^Arrow/.test(e.code)) e.preventDefault();
    if (!e.repeat) { keys.add(e.code); if (a) input.pressed.add(a); }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  const clear = () => { keys.clear(); mouse.clear(); dx = dy = 0; };
  addEventListener('blur', clear); input.clear = () => { clear(); input.pressed.clear(); };
  document.addEventListener('mousemove', (e) => { if (e.movementX || e.movementY) input.device = 'kbm'; if (document.pointerLockElement === canvas) { dx += Math.max(-200, Math.min(200, e.movementX)); dy += Math.max(-200, Math.min(200, e.movementY)); } });
  canvas.addEventListener('mousedown', (e) => {
    if (nav.active()) return;
    if (document.pointerLockElement !== canvas) { lockPointer(canvas); return; }
    const a = e.button === 0 ? 'pick' : e.button === 2 ? 'place' : e.button === 1 ? 'focus' : null; if (e.button === 1) e.preventDefault();
    if (a) { mouse.add(a); input.pressed.add(a); }
  });
  addEventListener('mouseup', (e) => mouse.delete(e.button === 0 ? 'pick' : e.button === 2 ? 'place' : 'focus'));
  addEventListener('contextmenu', (e) => { if (e.target === canvas) e.preventDefault(); });
  canvas.addEventListener('wheel', (e) => { if (!nav.active()) input.pressed.add(e.deltaY > 0 ? 'next' : 'prev'); }, { passive: true });
}
export function lockPointer(canvas) { if (input.device === 'pad') return; try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* tıklayınca yeniden denenir */ } }

const dz = (v) => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
export function pollInput(dt, sens, padSens, invert) {
  let gp = null; try { gp = [...navigator.getGamepads()].filter((g) => g?.connected).sort((a, b) => (b.mapping === 'standard') - (a.mapping === 'standard'))[0]; } catch { /* yok */ }
  input.padConnected = !!gp; padHeld = {};
  let x = 0, y = 0; const k = (c) => keys.has(c) ? 1 : 0;
  x = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'); y = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown');
  let lx = dx * .0022 * sens, ly = dy * .0022 * sens; dx = dy = 0;
  if (gp) {
    const ax = dz(gp.axes[0] || 0), ay = dz(gp.axes[1] || 0), rx = dz(gp.axes[2] || 0), ry = dz(gp.axes[3] || 0), menu = nav.active();
    if (ax || ay || rx || ry) input.device = 'pad';
    if (!menu) { x += ax; y -= ay; lx += rx * Math.abs(rx) * 3.4 * dt * padSens; ly += ry * Math.abs(ry) * 2.4 * dt * padSens; }
    gp.buttons.forEach((b, i) => {
      const down = b.pressed || b.value > .5;
      if (down) input.device = 'pad';
      if (down && !padPrev[i]) { if (menu) { if (i === 0) nav.handler?.('ok'); else if (i === 1 || i === 9) nav.handler?.('back'); else if (i === 4) nav.handler?.('tabL'); else if (i === 5) nav.handler?.('tabR'); } else if (PAD[i]) { input.pressed.add(PAD[i]); if (i === 10) sprintLatch = !sprintLatch; } }
      if (down && !menu && PAD[i]) padHeld[PAD[i]] = true;
      padPrev[i] = down;
    });
    if (menu) {
      const b = (i) => gp.buttons[i]?.pressed, dir = b(12) || ay < -.5 ? 'up' : b(13) || ay > .5 ? 'down' : b(14) || ax < -.5 ? 'left' : b(15) || ax > .5 ? 'right' : null;
      if (dir !== repeat.dir) { repeat.dir = dir; repeat.t = .4; if (dir) nav.handler?.(dir); } else if (dir && (repeat.t -= dt) < 0) { repeat.t = .11; nav.handler?.(dir); }
      if (ry) nav.handler?.('scroll', ry * 900 * dt);
    }
    if (!ax && !ay) sprintLatch = false;
  }
  const len = Math.hypot(x, y); if (len > 1) { x /= len; y /= len; }
  input.mx = x; input.my = y; input.lookX = lx; input.lookY = ly * (invert ? -1 : 1);
  const held = (a) => mouse.has(a) || !!padHeld[a] || [...keys].some((c) => KEYS[c] === a);
  input.held = { pick: held('pick'), place: held('place'), sprint: held('sprint') || sprintLatch };
}
