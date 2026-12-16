import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const paints = {
  Bloop: [0x32c4f8, 0x9892ff, 0x67eecb],
  Crumb: [0xf2a445, 0xc57132, 0xdd8951],
  Fizz: [0xea3553, 0x0dbfa7, 0xff922d],
  Mochi: [0xffdae6, 0xfaffde, 0xb6f8ef],
  Pixel: [0xffac28, 0x54ded8, 0xff7190],
  Sprout: [0xff7740, 0x52cdba, 0xffb941],
  Gummy: [0x59df7a, 0xff87aa, 0x69cafa],
  Orbit: [0xa08aff, 0xff8b62, 0x63ddfd],
  Noodle: [0xff7886, 0xffbb28, 0x83ffab],
  Claw: [0xea513f, 0xffb430, 0x61cae5],
  Puff: [0xf5f4ff, 0xa7c6ef, 0xffddee],
  Wobble: [0xffca1c, 0xffae22, 0xffe285],
};
const ink = 0x151329,
  white = 0xfff6dc,
  pink = 0xff766d,
  mint = 0x60ffda;
export function joint(parent, x = 0, y = 0, z = 0) {
  const o = new T.Group();
  parent.add(o);
  o.position.set(x, y, z);
  return o;
}
// Keep articulated transforms on the CPU. Submit shared shapes in a few draws per finish.
export function makeWorkshop(scene) {
  const root = joint(scene),
    rigs = new T.Group(),
    parts = [],
    batches = new Map();
  root.name = 'Rooftop regulars';
  const shapes = {
    ball: new T.SphereGeometry(1, 9, 7),
    fine: new T.SphereGeometry(1, 18, 12),
    box: new T.BoxGeometry(),
    soft: new RoundedBoxGeometry(1, 1, 1, 1, 0.19),
    can: new T.CylinderGeometry(1, 1, 1, 18),
    ring: new T.TorusGeometry(1, 0.085, 5, 22),
    pot: new T.CylinderGeometry(1, 0.74, 1, 14),
  };
  const finishes = {
    vinyl: new T.MeshStandardMaterial({ roughness: 0.34 }),
    felt: new T.MeshStandardMaterial({ roughness: 0.98 }),
    metal: new T.MeshStandardMaterial({ roughness: 0.29, metalness: 0.43 }),
    light: new T.MeshBasicMaterial({ toneMapped: false }),
    jelly: new T.MeshStandardMaterial({ transparent: true, opacity: 0.78, roughness: 0.14, depthWrite: false }),
    shade: new T.MeshBasicMaterial({ transparent: true, opacity: 0.31, depthWrite: false }),
  };
  function part(p, type, c, x, y, z, w, h = w, d = w, finish = 'vinyl') {
    const o = joint(p, x, y, z);
    o.scale.set(w, h, d);
    parts.push({ o, type, c: new T.Color(c), finish });
    return o;
  }
  function bake() {
    for (const { type, finish } of parts)
      for (const kind of type === 'fine' ? ['fine', 'ball'] : [type]) {
        const key = kind + finish;
        if (batches.has(key)) continue;
        const n = parts.filter(
          (a) => a.finish === finish && (a.type === kind || (kind === 'ball' && a.type === 'fine')),
        ).length;
        const b = new T.InstancedMesh(shapes[kind], finishes[finish], n);
        b.count = 0;
        b.frustumCulled = false;
        b.instanceMatrix.setUsage(T.DynamicDrawUsage);
        root.add(b);
        batches.set(key, b);
      }
  }
  function draw(eye) {
    rigs.updateMatrixWorld(true);
    for (const b of batches.values()) b.count = 0;
    for (const { o, type, c, finish } of parts) {
      let p = o;
      while (p && p.visible) p = p.parent;
      if (p) continue;
      const m = o.matrixWorld,
        e = m.elements,
        far = (e[12] - eye.x) ** 2 + (e[14] - eye.z) ** 2 > 36;
      const b = batches.get((far && type === 'fine' ? 'ball' : type) + finish);
      b.setMatrixAt(b.count, m);
      b.setColorAt(b.count++, c);
    }
    for (const b of batches.values()) {
      b.visible = b.count > 0;
      if (b.visible) {
        b.instanceMatrix.needsUpdate = true;
        b.instanceColor.needsUpdate = true;
      }
    }
  }
  function dispose() {
    root.removeFromParent();
    for (const b of batches.values()) b.dispose();
    for (const resource of [...Object.values(shapes), ...Object.values(finishes)]) resource.dispose();
  }
  return { rigs, part, bake, draw, dispose };
}

export function toy(shop, name, variant, x, z, size, angle = 0, y = 0) {
  const { part, rigs } = shop,
    c = paints[name][variant],
    base = joint(rigs, x, y, z),
    body = joint(base, 0, 0.54),
    face = joint(body, 0, 0.02, 0.356);
  base.name = name;
  base.rotation.y = angle;
  base.scale.setScalar(size);
  const ball = (p, col, ...a) => part(p, 'ball', col, ...a),
    sides = [-1, 1],
    feet = [],
    hands = [],
    eyes = [],
    drops = [];
  const shade = part(base, 'ball', 0x180f27, 0.13, 0.022, 0.045, 0.55, 0.009, 0.32, 'shade');
  const gloss = name === 'Bloop' || name === 'Gummy' ? 'jelly' : 'vinyl';
  switch (name) {
    case 'Crumb':
      for (const [color, s, d] of [
        [c, 1, 0],
        [0xffe39b, 0.86, 0.038],
      ]) {
        part(body, 'soft', color, 0, -0.04, d, 0.78 * s, 0.73 * s, 0.39);
        ball(body, color, 0, 0.26, d, 0.47 * s, 0.26 * s, 0.222);
      }
      face.position.z = 0.256;
      break;
    case 'Pixel':
      part(body, 'soft', c, 0, 0, 0, 0.92, 0.77, 0.68);
      part(body, 'soft', ink, 0, 0, 0.307, 0.8, 0.61, 0.15);
      face.position.z = 0.39;
      for (const i of sides) {
        part(body, 'can', ink, 0.12 * i, 0.46, 0, 0.017, 0.26, 0.017).rotation.z = -i * 0.58;
        ball(body, pink, 0.19 * i, 0.57, 0, 0.04);
      }
      for (let i = 0; i < 5; i++) part(body, 'box', ink, (i - 2) * 0.09, 0, -0.34, 0.033, 0.23, 0.012);
      break;
    case 'Fizz':
    case 'Sprout': {
      const soda = name === 'Fizz';
      part(body, soda ? 'can' : 'pot', c, 0, 0, 0, 0.36, 0.83, 0.36);
      for (const i of sides)
        part(
          body,
          'can',
          soda ? 0xbbd2db : 0xffbc7d,
          0,
          i * 0.4,
          0,
          i === 1 ? 0.39 : 0.34,
          0.066,
          i === 1 ? 0.39 : 0.34,
          'metal',
        );
      if (soda) {
        part(body, 'ring', ink, 0, 0.445, 0.05, 0.07, 0.116, 0.09).rotation.x = 1.57;
        part(body, 'can', white, 0, -0.25, 0, 0.365, 0.07, 0.365).rotation.z = 0.13;
        for (let i = 0; i < 4; i++) ball(body, white, 0.12 * Math.cos(i * 2), i * 0.12 - 0.2, -0.36, 0.035);
      } else
        for (let i = -2; i <= 2; i++)
          ball(body, i % 2 ? 0x16a16f : 0x86d83b, i * 0.125, 0.63, 0, 0.112, 0.3, 0.09).rotation.z = -i * 0.55;
      break;
    }
    case 'Mochi':
      part(body, 'soft', c, 0, 0, 0, 0.91, 0.77, 0.74, 'felt');
      face.position.z = 0.38;
      break;
    case 'Gummy':
      ball(body, c, 0, -0.16, 0, 0.38, 0.44, 0.33, gloss);
      ball(body, c, 0, 0.28, 0.06, 0.43, 0.36, 0.38, gloss);
      ball(body, c, 0, 0.16, 0.34, 0.35, 0.17, 0.22);
      face.position.set(0, 0.34, 0.435);
      ball(body, c, 0, -0.29, -0.4, 0.18, 0.14, 0.42).rotation.x = 0.28;
      for (let j = 0; j < 5; j++) ball(body, 0xffae32, 0, 0.55 - j * 0.2, -0.16 - j * 0.08, 0.09, 0.15, 0.13);
      break;
    case 'Orbit':
      part(body, 'fine', c, 0, 0, 0, 0.43);
      part(body, 'ring', 0xffc855, 0, 0, 0, 0.67, 0.67, 0.67).rotation.set(1.26, 0.28, 0.1);
      ball(body, white, 0.54, 0.22, 0.32, 0.09);
      face.position.z = 0.43;
      break;
    case 'Noodle':
      for (let i = 0; i < 4; i++) ball(body, c, 0.08 * Math.sin(i * 2), -0.31 + i * 0.19, 0, 0.23);
      ball(body, c, 0, 0.46, 0, 0.37);
      face.position.y = 0.46;
      part(body, 'ring', ink, 0, 0.49, 0, 0.39, 0.43, 0.39);
      for (const i of sides) ball(body, 0x7854d9, 0.39 * i, 0.46, 0, 0.117, 0.18, 0.15);
      break;
    case 'Claw':
      ball(body, c, 0, -0.035, 0, 0.48, 0.29, 0.34);
      face.position.y = 0.105;
      for (const i of sides)
        for (let j = -1; j <= 1; j++)
          ball(body, ink, i * 0.39, -0.29, j * 0.2, 0.055, 0.21, 0.062).rotation.z = i * 0.69;
      break;
    case 'Puff':
      for (const i of sides) ball(body, c, i * 0.32, -0.04, 0, 0.27, 0.28, 0.29, 'felt');
      for (let j = 0; j < 8; j++)
        drops.push(part(body, 'ball', 0x70d9ff, j * 0.11 - 0.38, 0, 0.06, 0.013, 0.08, 0.013, 'light'));
      ball(body, c, 0, 0.08, 0, 0.39, 0.41, 0.37, 'felt');
      break;
    case 'Wobble':
      ball(body, c, 0, -0.12, 0, 0.41, 0.31, 0.43);
      part(body, 'fine', c, 0, 0.245, 0.07, 0.366);
      ball(body, 0xff731d, 0, 0.16, 0.424, 0.19, 0.075, 0.151);
      face.position.set(0, 0.31, 0.412);
      ball(body, c, 0, -0.055, -0.365, 0.142, 0.137, 0.235).rotation.x = 0.55;
      for (const i of sides) {
        ball(body, c, 0.346 * i, -0.08, 0, 0.126, 0.176, 0.246);
        for (const j of sides) ball(body, ink, 0.246 * i, -0.454, 0.13 * j, 0.065, 0.085, 0.085);
      }
      break;
    default:
      part(body, 'fine', c, 0, 0, 0, 0.46, 0.47, 0.4, gloss);
      for (const i of [-1, 0, 1]) ball(body, c, i * 0.27, -0.31, 0, 0.19, 0.16, 0.25, gloss);
      face.position.z = 0.395;
  }
  for (const i of sides) {
    const eye = joint(face, i * 0.14, 0, 0);
    eyes.push(eye);
    ball(eye, name === 'Pixel' ? mint : ink, 0, 0, 0, 0.049, 0.078, 0.039, name === 'Pixel' ? 'light' : 'vinyl');
    if (name !== 'Pixel') ball(eye, white, -0.013, 0.029, 0.032, 0.015);
    ball(face, pink, i * 0.212, -0.076, -0.027, 0.05, 0.025, 0.024);
    const foot = ball(body, name === 'Wobble' ? 0xd43665 : ink, i * 0.185, -0.424, 0.046, 0.139, 0.115, 0.196);
    feet.push(foot);
    const hand = joint(body, i * 0.405, -0.115, 0.05);
    hands.push(hand);
    ball(hand, name === 'Pixel' ? ink : c, 0, 0, 0, 0.115, 0.127, 0.126);
    if (name === 'Claw')
      for (const j of sides) ball(hand, c, j * 0.081, 0, 0.12, 0.061, 0.085, 0.135).rotation.y = j * 0.22;
    if (['Orbit', 'Puff', 'Wobble'].includes(name)) hand.visible = false;
    if (['Orbit', 'Puff', 'Claw'].includes(name)) foot.visible = false;
  }
  if (name !== 'Wobble') ball(face, name === 'Pixel' ? mint : ink, 0, -0.093, 0.017, 0.042, 0.022, 0.02);
  // A collectible enamel badge, also readable on the back of a player.
  if (['Crumb', 'Pixel', 'Mochi', 'Fizz', 'Sprout'].includes(name))
    ball(
      body,
      [0xffc83d, 0x65ffd4, 0xff6495][variant],
      0.16,
      -0.12,
      name === 'Crumb' ? -0.208 : -0.336,
      0.069,
      0.069,
      0.036,
      'metal',
    );
  const arms = hands.map((h, i) =>
    h.visible ? ball(body, name === 'Pixel' ? ink : c, 0, 0, 0, 0.072, 0.16, 0.072) : null,
  );
  const up = new T.Vector3(0, 1, 0),
    delta = new T.Vector3();
  function connectArms() {
    arms.forEach((arm, i) => {
      if (!arm) return;
      arm.position.set(i ? 0.29 : -0.29, name === 'Noodle' ? 0.36 : 0, 0);
      delta.subVectors(hands[i].position, arm.position);
      arm.position.addScaledVector(delta, 0.5);
      arm.scale.y = delta.length() * 0.5 + 0.036;
      arm.quaternion.setFromUnitVectors(up, delta.normalize());
    });
  }
  return { connectArms, base, body, hands, eyes, feet, drops, shade, face, name, angle, size, y };
}
