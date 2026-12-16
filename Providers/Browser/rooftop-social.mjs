import { mountAquariumTitle } from './aquarium-title.mjs';
import * as T from 'three';
import { joint, makeWorkshop } from './arcade-toys.mjs';
import { label, soundscape } from './going-up.mjs';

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

export function rooftopSocial(scene, addBounds, skipIntro) {
  const shop = makeWorkshop(scene);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const title = mountAquariumTitle(scene, skipIntro || reduced);
  const decor = terrace(shop, scene, addBounds),
    audio = soundscape();
  // The maintenance machine is scenery, never a character from the player roster.
  const bot = joint(shop.rigs, 2, 0, 9.67);
  const { part } = shop;
  part(bot, 'can', cream, 0, 0.047, 0, 0.36, 0.085, 0.36);
  part(bot, 'can', sea, 0, 0.134, 0, 0.34, 0.14, 0.34);
  part(bot, 'can', ink, 0, 0.219, 0, 0.26, 0.04, 0.26);
  part(bot, 'can', brass, 0, 0.27, 0, 0.082, 0.07, 0.082, 'light');
  const brushes = [-1, 1].map((side) => {
    const brush = joint(bot, side * 0.24, 0.03, 0.235);
    for (let i = 0; i < 3; i++)
      part(brush, 'box', ink, 0, 0, 0, 0.285, 0.022, 0.035).rotation.y = (i * PI) / 3;
    return brush;
  });
  shop.bake();
  const eye = new T.Vector3();
  let start;
  return {
    update(now, view, active) {
      start ??= now;
      const seconds = (now - start) / 1000,
        t = reduced ? 0 : seconds;
      view.getWorldPosition(eye);
      decor(t);
      const presenting = title.update(eye, seconds, audio.enabled() && !active && !document.hidden);
      audio(20 + seconds, view, eye, active || presenting);
      bot.position.x = 1.45 + 1.07 * sin(t * 0.77);
      bot.rotation.y = 1.57 * cos(t * 0.77);
      brushes.forEach((b, i) => (b.rotation.y = t * (i ? 9 : -9)));
      shop.draw(eye);
    },
  };
}
