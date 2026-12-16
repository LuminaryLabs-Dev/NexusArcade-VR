import * as T from 'three';
import { paints, makeWorkshop, toy } from './arcade-toys.mjs';
import { poseAt } from '../../Project/Scenes/regular-poses.mjs';

export const roster = Object.keys(paints);
const key = 'nexus-arcade.avatar.v1';
export function identity(input) {
  const character = roster.includes(input?.character) ? input.character : 'Bloop';
  const color = input?.color;
  const displayName =
    typeof input?.displayName === 'string'
      ? input.displayName
          .replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, '')
          .trim()
          .slice(0, 20)
      : '';
  return {
    character,
    color: Number.isInteger(color) && color >= 0 && color < paints[character].length ? color : 0,
    displayName: displayName || 'Player',
  };
}
export function loadPlayer() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {}
  if (!saved) saved = { displayName: 'Player ' + Math.floor(1000 + Math.random() * 9000) };
  return identity(saved);
}
export function savePlayer(value) {
  try {
    localStorage.setItem(key, JSON.stringify(identity(value)));
    return true;
  } catch {
    return false;
  }
}

function nameplate(scene, name) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 52px system-ui';
  const width = Math.min(504, ctx.measureText(name).width + 64);
  ctx.fillStyle = 'rgba(11,19,33,.89)';
  ctx.beginPath();
  ctx.roundRect((512 - width) / 2, 6, width, 84, 40);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff4d6';
  ctx.fillText(name, 256, 46, width - 36);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const plate = new T.Mesh(
    new T.PlaneGeometry(1.65, 0.31),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
  );
  scene.add(plate);
  return plate;
}

const halfTurn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
export function makePlayer(scene, profile, preview = false) {
  const info = identity(profile);
  const shop = makeWorkshop(scene);
  const size = preview ? 1 : 1.14;
  const rig = toy(shop, info.character, info.color, 0, 0, size);
  const { base, body, hands, feet, eyes } = rig;
  for (const drop of rig.drops) drop.visible = false;
  const plate = preview ? null : nameplate(scene, info.displayName);
  const look = new T.Euler(0, 0, 0, 'YXZ'),
    q = new T.Quaternion(),
    v = new T.Vector3();
  let last,
    moving = 0;
  shop.bake();
  function update(state, eye, t) {
    const dt = Math.min(0.1, Math.max(0, t - (last ?? t)));
    const tracked = state.xr && state.headPosition?.some(Boolean);
    const [x, , z] = tracked ? state.headPosition : state.position;
    const y = state.position[1];
    const speed = dt ? Math.hypot(x - base.position.x, z - base.position.z) / dt : 0;
    moving += (Math.min(1, speed * 0.55) - moving) * (1 - Math.exp(-13 * dt));
    last = t;
    base.position.set(x, y, z);
    look.setFromQuaternion(q.fromArray(state.headRotation ?? state.rotation), 'YXZ');
    base.rotation.y = preview ? t : look.y + Math.PI;
    const win = state.celebrating,
      play = state.playing;
    const stride = Math.sin(t * 10),
      hop = win ? 0.24 * Math.abs(Math.sin(t * 7)) : 0.06 * moving * Math.abs(stride);
    const [tilt, roll, open, length] = poseAt(info.character, t * 0.7);
    body.rotation.set(
      tilt - look.x * 0.65 + (play ? 0.12 : 0),
      0,
      roll - look.z * 0.6 + (win ? 0.18 * Math.sin(t * 12) : 0),
    );
    body.scale.y = length + 0.015 * Math.sin(t * 3);
    body.position.y =
      0.54 + hop + (tracked ? T.MathUtils.clamp((state.headPosition[1] - y - 1.55) / size, -0.27, 0.36) : 0);
    eyes.forEach((o) => (o.scale.y = t % 4.2 > 4.06 ? 0.1 : open));
    body.updateWorldMatrix(true, false);
    // The model faces +Z. Its positive X hand is the viewer's left.
    hands.forEach((hand, i) => {
      const sign = i ? 1 : -1,
        side = i ? 'leftHand' : 'rightHand',
        p = state[side + 'Position'];
      const visible = state.xr && p?.some(Boolean);
      hand.visible = !!visible || !['Orbit', 'Puff', 'Wobble'].includes(info.character);
      hand.quaternion.identity();
      if (visible) {
        hand.position.copy(body.worldToLocal(v.fromArray(p)));
        const rot = state[side + 'Rotation'];
        if (rot)
          hand.quaternion
            .copy(body.getWorldQuaternion(q).invert())
            .multiply(q.fromArray(rot))
            .multiply(halfTurn);
      } else if (win) hand.position.set(sign * 0.45, 0.47 + hop, 0.12);
      else if (play) hand.position.set(sign * 0.225, 0.34 + 0.05 * Math.sin(t * 12 + 3 * i), 0.49);
      else hand.position.set(sign * 0.405, -0.115, 0.05 - sign * stride * moving * 0.19);
      feet[i].rotation.x = sign * stride * moving * 0.64;
      feet[i].position.z = 0.046 + sign * stride * moving * 0.16;
    });
    rig.connectArms();
    if (plate) {
      plate.position.copy(base.position);
      plate.position.y += size * (body.position.y + 1.12);
      plate.lookAt(eye);
      const show = Math.hypot(eye.x - base.position.x, eye.z - base.position.z) > 0.42;
      base.visible = plate.visible = show;
    }
    shop.draw(eye);
  }
  function dispose() {
    shop.dispose();
    if (plate) {
      plate.removeFromParent();
      plate.material.map.dispose();
      plate.material.dispose();
      plate.geometry.dispose();
    }
  }
  return { info, update, dispose };
}
