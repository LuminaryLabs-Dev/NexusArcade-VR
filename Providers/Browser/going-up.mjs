import * as T from 'three';
import { joint } from './arcade-toys.mjs';
export function label(parent, text, x, y, z, w, h, color = '#ffdb89') {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.round((768 * h) / w);
  const ctx = canvas.getContext('2d'),
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }));
  parent.add(sign);
  sign.position.set(x, y, z);
  function print(s) {
    const { width: a, height: b } = canvas;
    ctx.fillStyle = '#101c28';
    ctx.fillRect(0, 0, a, b);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.strokeRect(7, 7, a - 14, b - 14);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = 'bold ' + Math.floor(b * 0.61) + 'px sans-serif';
    ctx.fillStyle = color;
    ctx.shadowBlur = 13;
    ctx.shadowColor = color;
    ctx.fillText(s, a / 2, b * 0.54, a * 0.9);
    map.needsUpdate = true;
  }
  print(text);
  return print;
}
export function rideAt(t) {
  const travel = T.MathUtils.smoothstep(t, 13, 16);
  return {
    floor: t >= 10 ? 'R' : 1 + Math.floor(41 * T.MathUtils.clamp((t - 6) / 4, 0, 1) ** 2),
    travel,
    run: T.MathUtils.smoothstep(t, 16, 20),
    press: T.MathUtils.smoothstep(t, 4, 5) * (1 - T.MathUtils.smoothstep(t, 5.4, 6)),
  };
}
export function lift(shop, scene, guest) {
  const { part, rigs } = shop,
    car = joint(rigs, 0, 0, 16.25),
    signs = joint(scene, 0, 0, 16.25),
    brass = 0xeaba6c,
    wood = 0x5d2830,
    teal = 0x104344;
  const box = (p, c, x, y, z, w, h, d, f) => part(p, 'box', c, x, y, z, w, h, d, f);
  const doors = [];
  box(car, wood, 0, 1.5, 0.57, 3.6, 3, 0.09);
  box(car, teal, 0, 0.027, -0.78, 3.6, 0.04, 2.7);
  box(car, wood, 0, 3, -0.78, 3.6, 0.1, 2.7);
  for (const i of [-1, 1]) {
    box(car, wood, i * 1.8, 1.5, -0.78, 0.09, 3, 2.7);
    box(car, brass, i * 1.71, 0.95, -0.78, 0.055, 0.063, 2.68, 'metal');
    box(car, teal, 1.42 * i, 1.5, -2.04, 0.83, 3, 0.14);
    for (const x of [1, 1.09, 1.68, 1.73]) box(car, brass, x * i, 1.5, -1.947, 0.025, 3, 0.036, 'metal');
    box(car, 0xffdfa0, 1.36 * i, 2.08, -1.934, 0.09, 0.47, 0.07, 'light');
    const d = joint(car, i * 0.5, 0, -2.11);
    doors.push(d);
    box(d, 0x274651, 0, 1.4, 0, 1.003, 2.8, 0.072);
    for (const x of [-0.46, -0.38, 0.38, 0.46]) box(d, brass, x, 1.275, 0.045, 0.014, 2.5, 0.018, 'metal');
    for (const y of [0.17, 0.26, 1.91, 2.0]) box(d, brass, 0, y, 0.045, 0.76, 0.013, 0.018, 'metal');
    for (const [n, a] of [0.32, 0.27, 0.17].entries())
      box(d, n === 1 ? teal : brass, -i * 0.38, 1.33, 0.052 + n * 0.01, a, 0.012, a, 'metal').rotation.set(
        Math.PI / 2,
        Math.PI / 4,
        0,
      );
  }
  box(car, wood, 0, 2.56, -2.01, 2.04, 0.9, 0.18);
  for (const y of [2.13, 2.56]) box(car, brass, 0, y, -1.902, 2.06, 0.025, 0.05);
  box(car, brass, 1.255, 1.115, -1.927, 0.253, 0.81, 0.061, 'metal');
  for (let i = 0; i < 4; i++)
    part(car, 'ball', i === 3 ? 0xffb838 : 0x173439, 1.25, 0.862 + i * 0.171, -1.881, 0.066, 0.066, 0.032);
  const lamp = part(car, 'ball', 0x7cffdb, 1.25, 1.375, -1.856, 0.058, 0.058, 0.021, 'light');
  const print = label(signs, '▲   01', 0, 2.338, -1.9, 1.27, 0.348);
  label(signs, 'R', 1.25, 1.373, -1.831, 0.068, 0.075);
  label(signs, 'N  /  A', -1.35, 1.37, -1.94, 0.352, 0.147);
  // Pixel steps off a brass-edged travel case when the doors open.
  part(car, 'soft', 0x964733, 0.47, 0.252, -1.46, 1.03, 0.406, 0.91);
  for (const x of [0.16, 0.78]) box(car, brass, x, 0.256, -1.46, 0.061, 0.41, 0.922, 'metal');
  let floor = 0;
  return (t) => {
    const { travel, run, press, floor: next } = rideAt(t);
    car.visible = signs.visible = t < 20;
    lamp.visible = t >= 5;
    doors.forEach((d, k) => {
      d.position.x = (k ? 1 : -1) * (0.5 + travel * 1.04);
    });
    if (next !== floor) {
      floor = next;
      print(next === 'R' ? '★  ROOFTOP' : '▲   ' + String(next).padStart(2, '0'));
    }
    const { base, body, hands } = guest;
    base.position.set(
      0.47 + run * 3.2,
      0.46 * (1 - T.MathUtils.smoothstep(t, 15.68, 16.25)) +
        Math.abs(Math.sin(t * 12)) * (t >= 10 && t < 20 ? 0.14 : 0),
      14.79 - run * 9.84,
    );
    base.rotation.y =
      -0.32 +
      0.32 * T.MathUtils.smoothstep(t, 2, 3.35) +
      3.12 * T.MathUtils.smoothstep(t, 3.6, 4.65) -
      0.57 * T.MathUtils.smoothstep(t, 16, 19);
    body.rotation.z = 0.07 * Math.sin(t * 3) * (t >= 10 ? 1 : 0.38);
    hands[0].position.set(-0.45 - press * 0.16, 0.02 + press * 0.16, 0.06 + press * 0.25);
    hands[1].position.y = t > 10 && t < 16 ? 0.38 : -0.11;
    if (t >= 20) base.rotation.y = 0.72;
  };
}

export function soundscape() {
  let ctx,
    beat = -1,
    ding = false;
  const button = document.createElement('button');
  button.textContent = 'SOUND OFF';
  button.setAttribute('aria-pressed', 'false');
  document.querySelector('nav').append(button);
  function unlock() {
    if (!window.AudioContext) return;
    ctx ??= new AudioContext();
    ctx.resume().catch(() => {});
    button.textContent = 'SOUND ON';
    button.setAttribute('aria-pressed', 'true');
  }
  function first() {
    if (!ctx) unlock();
  }
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target !== button) first();
    },
    { capture: true },
  );
  window.addEventListener('keydown', (e) => {
    if (e.target !== button) first();
  });
  button.onclick = () => {
    if (ctx?.state === 'running') {
      ctx.suspend();
      button.textContent = 'SOUND OFF';
      button.setAttribute('aria-pressed', 'false');
    } else unlock();
  };
  function note(hz, length, volume, pan = 0, delay = 0, end = hz) {
    const now = ctx.currentTime + delay,
      o = ctx.createOscillator(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner();
    p.pan.value = pan;
    o.frequency.setValueAtTime(hz, now);
    o.frequency.exponentialRampToValueAtTime(end, now + length);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(volume, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + length);
    o.connect(g).connect(p).connect(ctx.destination);
    o.start(now);
    o.stop(now + length);
  }
  const right = new T.Vector3();
  const play = (t, view, eye, quiet) => {
    if (!ctx || ctx.state !== 'running' || document.hidden || quiet) return;
    const n = Math.floor(t * 2.5);
    if (n === beat) return;
    beat = n;
    if (t < 13) note([330, 392, 494, 587, 554, 494, 392, 294][n % 8], 0.57, 0.032);
    if (!ding && t >= 10 && t < 13) {
      note(880, 1.5, 0.1);
      note(1319, 1.2, 0.05, 0, 0.17);
      ding = true;
    }
    if (t < 6) return;
    right.setFromMatrixColumn(view.matrixWorld, 0);
    const dx = -7 - eye.x,
      dz = 10 - eye.z,
      r = Math.max(1, Math.hypot(dx, dz)),
      pan = (dx * right.x + dz * right.z) / r;
    note(
      [220, 330, 440, 554, 330, 494, 659, 415][n % 8],
      0.315,
      (0.075 * Math.min(1, (t - 6) / 9)) / (1 + r * 0.19),
      pan,
    );
    if (n % 13 === 0 && t >= 16) {
      const x = (n % 2 ? 5 : -5) - eye.x,
        z = 5 - eye.z,
        d = Math.max(1, Math.hypot(x, z)),
        p = (right.x * x + right.z * z) / d;
      note(680, 0.14, 0.042 / d, p, 0, 1100);
      note(1020, 0.16, 0.048 / d, p, 0.16, 710);
    }
  };
  play.enabled = () => ctx?.state === 'running';
  return play;
}
