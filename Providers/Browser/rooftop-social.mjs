import { mountAquariumTitle } from './aquarium-title.mjs';
import { poseAt } from '../../Project/Scenes/regular-poses.mjs';
import * as T from 'three';
import { joint, makeWorkshop, toy } from './arcade-toys.mjs';
import { lift, label, soundscape } from './going-up.mjs';

const brass = 0xe5a050,
  ink = 0x182437,
  cream = 0xffebbf,
  coral = 0xff5845,
  sea = 0x0d8188;
const { sin, cos, PI } = Math;
function terrace(shop, scene, addBounds) {
  const { part, rigs } = shop,
    wind = [],
    traffic = [];
  const box = (...a) => part(rigs, 'box', ...a);
  // Leave the centreline clear from the doors to the aquarium.
  for (const side of [-1, 1]) {
    const x = side * 7;
    for (const end of [-1, 1]) {
      box(ink, x + end * 1.81, 1.72, 11, 0.072, 3.44, 0.072);
      part(rigs, 'ball', cream, x + end * 1.81, 3.46, 11, 0.093, 0.093, 0.093, 'light');
    }
    for (let i = -6; i <= 6; i++) {
      const s = part(
        rigs,
        'box',
        i % 2 ? cream : side > 0 ? coral : sea,
        x + i * 0.285,
        2.63,
        11,
        0.287,
        0.072,
        2.03,
      );
      s.rotation.x = 0.22;
      wind.push(
        part(
          rigs,
          'soft',
          i % 2 ? cream : side > 0 ? coral : sea,
          x + i * 0.285,
          2.282,
          11.97,
          0.282,
          0.29,
          0.067,
        ),
      );
    }
    addBounds('awning-' + side, [x - 1.95, 0, 10.34], [x + 1.95, 2.45, 11.66]);
    for (const j of [-1, 1]) {
      const a = x + j * 2.32;
      box(ink, x + j * 1.14, 2.31, 11, 0.046, 0.69, 0.054);
      part(rigs, 'pot', sea, a, 0.42, 11, 0.427, 0.84, 0.427);
      addBounds('fern-' + side + '-' + j, [a - 0.39, 0, 10.61], [a + 0.39, 1.6, 11.39]);
      for (let i = 0; i < 7; i++) {
        const p = joint(rigs, a, 0.79, 11);
        p.rotation.y = i * 2.4;
        part(p, 'ball', i % 2 ? 0x398d49 : 0x63bc65, 0.19, 0.28, 0, 0.15, 0.49, 0.054).rotation.z =
          -0.32 - i * 0.138;
      }
    }
    const title = side > 0 ? 'S O D A   ★   S L I C E' : 'S I D E   B    ♫';
    label(scene, title, x, 1.975, 11.11, 2.63, 0.39, side > 0 ? '#ff9976' : '#73ffda');
    box(ink, x, 1.98, 11, 2.72, 0.48, 0.19);
    if (side > 0) {
      part(rigs, 'soft', coral, x, 0.54, 11, 3.46, 1.05, 1);
      box(cream, x, 1.07, 11, 3.52, 0.106, 1.1);
      for (const y of [0.21, 0.29, 0.89]) box(cream, x, y, 11.505, 3.08, 0.035, 0.022);
      label(scene, '★    OPEN    ★', x, 0.597, 11.52, 1.2, 0.34, '#ffba7b');
      for (let j = -4; j <= 4; j++) {
        part(rigs, 'can', j % 2 ? sea : coral, x + j * 0.32, 1.268, 11, 0.095, 0.29, 0.095);
        part(rigs, 'can', cream, x + j * 0.32, 1.417, 11, 0.102, 0.025, 0.102);
        part(rigs, 'can', cream, x + j * 0.32, 1.268, 11, 0.096, 0.036, 0.096);
      }
    } else {
      for (const j of [-1, 1]) {
        part(rigs, 'soft', ink, x + j * 1.11, 0.79, 11, 0.82, 1.56, 0.75);
        for (const y of [0.48, 1.17]) {
          part(rigs, 'ring', brass, x + j * 1.11, y, 11.38, 0.296, 0.296, 0.296);
          part(rigs, 'ball', 0x414464, x + j * 1.11, y, 11.383, 0.265, 0.265, 0.044);
        }
      }
      box(sea, x, 0.43, 11, 1.44, 0.86, 0.8);
    }
    // Festoon cables draped between socket positions.
    for (const z of [-11, 11]) {
      if (z < 0) box(ink, x, 1.72, z, 0.07, 3.44, 0.07);
      const pos = (u) =>
        new T.Vector3((x - side * 1.81) * (1 - u), 3.43 - 0.51 * sin(PI * u), z + (z > 0 ? 1 : -1) * u);
      for (let k = 0; k < 10; k++) {
        const a = pos(k / 10),
          b = pos((k + 1) / 10),
          v = b.clone().sub(a),
          m = a.clone().lerp(b, 0.5);
        const strand = box(ink, m.x, m.y, m.z, 0.036, 0.036, v.length() + 0.012);
        strand.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), v.normalize());
        part(rigs, 'ball', k % 3 ? 0xffde86 : 0xff9b62, m.x, m.y - 0.076, m.z, 0.055, 0.081, 0.055, 'light');
      }
    }
  }
  for (const z of [-12, 12]) box(ink, 0, 3.43, z, 0.036, 0.036, 0.036); // cable joint
  for (const [x, z, c] of [
    [-10, 6, coral],
    [-11, 5, sea],
    [10, -5, brass],
  ]) {
    part(rigs, 'ball', c, x, 0.296, z, 0.762, 0.359, 0.69, 'felt');
    part(rigs, 'ball', c, x, 0.55, z - 0.34, 0.67, 0.55, 0.42, 'felt');
    addBounds('lounge-' + x, [x - 0.64, 0, z - 0.61], [x + 0.64, 1, z + 0.61]);
  }
  for (let j = 0; j < 4; j++) {
    const a = joint(rigs, 0, 7 + j * 3, -32 - j * 4);
    part(a, 'ball', sea, 0, 0, 0, 1.82, 0.36, 0.57, 'metal');
    part(a, 'ball', ink, 0.21, 0.24, 0, 0.82, 0.316, 0.46);
    part(a, 'box', cream, 1.44, 0, 0.22, 0.41, 0.09, 0.45, 'light');
    traffic.push(a);
  }
  return (t) => {
    wind.forEach((p, i) => (p.rotation.x = 0.12 * sin(t * 2 + i * 0.37)));
    traffic.forEach((a, i) => (a.position.x = ((t * (3 + i * 0.5) + i * 27) % 96) - 48));
  };
}

export function rooftopSocial(scene, cabinets, addBounds, skipIntro) {
  const shop = makeWorkshop(scene),
    { part, rigs } = shop,
    regulars = [],
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const title = mountAquariumTitle(scene, skipIntro || reduced);
  const decor = terrace(shop, scene, addBounds),
    audio = soundscape();
  function add(role, ...args) {
    const a = toy(shop, ...args);
    a.role = role;
    regulars.push(a);
    return a;
  }
  const guest = add('guide', 'Pixel', 0, 0.65, 14.74, 1.28);
  const intro = lift(shop, scene, guest);
  for (const [i, name, size, height] of [
    [0, 'Bloop', 1.15, 0],
    [1, 'Fizz', 1.18, 0],
    [4, 'Gummy', 1.03, 0],
    [5, 'Claw', 0.63, 0.61],
    [8, 'Puff', 1.2, 0.4],
    [12, 'Crumb', 0.83, 0.59],
  ]) {
    const {
        position: [x, , z],
        rotation: r,
      } = cabinets[i],
      u = sin(r),
      v = cos(r),
      a = x + u * 0.94,
      b = z + v * 0.94;
    add('play', name, 0, a, b, size, r + PI, height);
    regulars.at(-1).cabinet = cabinets[i].id;
    const support = joint(rigs);
    regulars.at(-1).support = support;
    if (name === 'Crumb') {
      part(support, 'can', ink, a, 0.295, b, 0.068, 0.59, 0.068);
      part(support, 'can', coral, a, 0.55, b, 0.376, 0.096, 0.376);
      part(support, 'can', ink, a, 0.045, b, 0.314, 0.09, 0.314);
    }
    if (name === 'Claw')
      for (let j = 0; j < 2; j++) {
        const crate = joint(support, a, 0.155 + j * 0.3, b);
        crate.rotation.y = r;
        part(crate, 'soft', 0xb96634, 0, 0, 0, 0.687, 0.3, 0.61);
        for (const y of [-0.11, 0.11]) part(crate, 'box', brass, 0, y, 0, 0.7, 0.05, 0.63);
      }
  }
  add('sleep', 'Mochi', 0, -6.1, -16.4, 0.92, -0.36, 0.47);
  add('garden', 'Sprout', 0, 9.47, 11.95, 0.87, PI);
  add('circle', 'Orbit', 0, 0, 4, 0.69, 0, 1.63);
  add('dance', 'Noodle', 0, -7, 12.14, 1.23);
  add('skate', 'Wobble', 0, -3, 8, 0.8);
  add('float', 'Mochi', 2, 1.28, 1.36, 0.58, 0, 1.38);
  const pizza = add('snack', 'Crumb', 1, 6.1, -16.4, 0.77, PI, 0.47);
  part(pizza.body, 'ball', brass, 0, -0.13, 0.429, 0.26, 0.048, 0.206);
  for (let i = 0; i < 3; i++)
    part(pizza.body, 'ball', coral, 0.126 * (i - 1), -0.084, 0.42 + 0.04 * cos(i * 4), 0.044, 0.014, 0.042);
  const bot = add('clean', 'Pixel', 1, 2, 9.67, 0.57);
  part(bot.base, 'can', sea, 0, 0.077, 0, 0.62, 0.154, 0.62);
  part(bot.base, 'can', cream, 0, 0.04, 0, 0.657, 0.077, 0.657);
  for (let i = 0; i < 3; i++)
    add('watch', ['Fizz', 'Bloop', 'Gummy'][i], 1, -4.3 + i * 0.72, -3.05 - i * 0.67, 0.68 + 0.15 * i, -2.36);
  add('dance', 'Noodle', 2, -8, 12.49, 0.72, 0.71);
  add('watch', 'Orbit', 2, 9, 7, 0.52, -1.9, 1.27);
  add('sleep', 'Mochi', 1, -10, 6, 0.54, 0, 0.59);
  add('watch', 'Wobble', 2, 7.53, 11.28, 0.24, 0, 1.13);
  const can = joint(regulars.find((a) => a.role === 'garden').body, 0, 0.01, 0.47);
  part(can, 'can', brass, 0, 0, 0, 0.21, 0.28, 0.21);
  part(can, 'can', brass, 0.26, 0.07, 0, 0.067, 0.43, 0.067).rotation.z = -1.1;
  const water = Array.from({ length: 5 }, () => part(can, 'ball', 0x75daff, 0.475, 0, 0, 0.019, 0.059, 0.019));
  const nav = document.querySelector('nav');
  const style = document.createElement('style');
  style.textContent =
    'nav.arriving{top:auto;bottom:16px;left:auto;right:14px;justify-content:flex-end;max-width:100%}nav.arriving button:disabled,body:has(nav.arriving) footer,body:has(nav.arriving) #crosshair{display:none}';
  document.head.append(style);
  const skip = document.createElement('button');
  skip.textContent = 'SKIP INTRO';
  document.querySelector('nav').prepend(skip);
  let skipped = skipIntro || reduced,
    start = null;
  nav.classList.toggle('arriving', !skipped);
  function finish(natural = false) {
    if (skipped) return;
    if (natural !== true) title.skip();
    skipped = true;
    skip.hidden = true;
    nav.classList.remove('arriving');
  }
  skip.onclick = finish;
  skip.hidden = skipped;
  shop.bake();
  const eye = new T.Vector3();
  return {
    finish,
    update(now, view, active) {
      // Do not charge the first shader compilation against the ride.
      if (start === null) start = -1;
      else if (start === -1) start = now;
      const seconds = start === -1 ? 0 : Math.max(0, (now - start) / 1000);
      if (seconds >= 20 && !skipped) finish(true);
      const t = reduced ? 0 : seconds,
        ride = skipped ? 20 + t : seconds;
      view.getWorldPosition(eye);
      decor(t);
      intro(ride);
      const presenting = title.update(eye, seconds, audio.enabled() && !active && !document.hidden);
      audio(ride, view, eye, active || presenting);
      for (const [i, a] of regulars.entries()) {
        const { base, body, role, name, hands, feet, eyes, drops, shade, angle, y } = a;
        const s = t * 2.5 + i,
          w = sin(s),
          bounce = Math.abs(sin(s * 2)),
          near = eye.distanceTo(base.position) < 1.85;
        shade.scale.x = 0.74;
        shade.position.x = -0.31;
        shade.visible = !['circle', 'float', 'watch', 'sleep', 'snack'].includes(role) && !y;
        if (role === 'play') {
          const room =
            active?.id === a.cabinet
              ? 0
              : T.MathUtils.smoothstep(Math.hypot(eye.x - base.position.x, eye.z - base.position.z), 0.76, 1.53);
          if (a.support) a.support.visible = room > 0.01;
          if (room <= 0.01) {
            base.visible = false;
            continue;
          }
          base.scale.setScalar(a.size * room);
        }
        base.visible = true;
        const [pitch, roll, open, length] = poseAt(name, i + t * (role === 'dance' ? 2.8 : 0.92));
        body.rotation.x = pitch;
        const sleep = role === 'sleep' || role === 'float';
        for (const eye of eyes) eye.scale.y = sleep || s % 9 < 0.22 ? 0.115 : open;
        const excited = role === 'dance' || (role === 'watch' && near) || (name === 'Fizz' && w > 0.24);
        const stretch = excited ? 0.1 * sin(s * 2) : 0.021 * w;
        body.scale.set(1 - stretch * 0.55, length + stretch, 1 - stretch * 0.55);
        body.position.y = 0.54 + stretch * 0.38;
        if (role === 'guide') {
          if (ride < 4) body.rotation.x = -0.25 * (1 - T.MathUtils.smoothstep(ride, 3.25, 4));
          shade.visible = ride >= 16.25;
          feet.forEach((f, j) => (f.rotation.x = ride > 16 && ride < 20 ? sin(ride * 12 + j * PI) * 0.7 : 0));
          continue;
        }
        body.rotation.z = roll + (excited ? 0.18 * w : 0.04 * w);
        base.position.y = y + (excited ? 0.13 * bounce : 0);
        for (const [j, h] of hands.entries()) {
          h.position.y = excited ? 0.32 + 0.18 * w : -0.1;
          if (role === 'play') {
            h.position.set(
              (j ? 1 : -1) * 0.237,
              name === 'Gummy' ? 0.49 + 0.064 * w : (1.04 - y) / a.size - 0.54 + 0.052 * sin(9 * t + j * PI),
              0.46,
            );
          }
          if (role === 'snack') h.position.set(j ? 0.25 : -0.25, -0.11 + 0.07 * w, 0.4);
          feet[j].rotation.x = (j ? 1 : -1) * w * (name === 'Crumb' ? 0.61 : 0.1);
        }
        if (name === 'Bloop' && role === 'play') body.scale.z = 0.82;
        if (name === 'Fizz' && excited) body.rotation.z = 0.19 * sin(t * 29);
        if (name === 'Puff') {
          const loss = T.MathUtils.smoothstep(sin(t * 0.76), 0.25, 0.88);
          body.rotation.z = loss * 1.21;
          body.position.y -= loss * 0.29;
          drops.forEach((d, j) => {
            d.visible = loss > 0.25;
            d.position.y = -0.21 - ((t * 1.7 + j * 0.323) % 0.49);
            d.rotation.z = -body.rotation.z;
          });
        }
        if (sleep) {
          body.rotation.z = 1.43 + roll + 0.045 * w;
          body.position.y = 0.46;
          if (role === 'float') base.position.y = y + 0.16 * w;
        }
        if (role === 'circle') {
          base.position.set(3.42 * sin(t * 0.31), y + 0.23 * w, 3.42 * cos(t * 0.31));
          base.rotation.y = t * 0.31;
        }
        if (role === 'skate') {
          base.position.x = 3.48 * sin(t * 0.62);
          base.rotation.y = 1.57 * cos(t * 0.62) * 1.24;
          base.position.z = 8.64 + 0.59 * cos(t * 0.62);
        }
        if (role === 'clean') {
          base.position.x = 1.45 + 1.07 * sin(t * 0.77);
          base.rotation.y = t * 2;
        }
        if (role === 'garden') {
          can.rotation.z = -0.46 + 0.32 * w;
          water.forEach((d, j) => {
            d.position.y = 0.18 - ((t * 1.27 + j * 0.1) % 0.51);
            d.visible = w < 0;
          });
        }
        if (role === 'watch') base.rotation.y = angle + 0.22 * w;
      }
      for (const a of regulars) a.connectArms();
      shop.draw(eye);
    },
  };
}
