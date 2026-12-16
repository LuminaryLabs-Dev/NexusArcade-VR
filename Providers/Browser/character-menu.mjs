import * as T from 'three';
import { paints } from './arcade-toys.mjs';
import { roster, makePlayer, identity, savePlayer } from './player-avatar.mjs';

export function characterMenu(player, resetInput) {
  const button = document.createElement('button');
  button.textContent = 'CHARACTER';
  button.id = 'character';
  document.querySelector('#xr').before(button);
  const dialog = document.createElement('dialog');
  dialog.id = 'wardrobe';
  dialog.setAttribute('aria-labelledby', 'avatarHeading');
  dialog.innerHTML = `<style>
 #wardrobe{font:14px system-ui;background:#101b28;color:#fff5dc;border:1px solid #546374;border-radius:18px;padding:22px;width:min(465px,85vw);max-height:84dvh;box-shadow:0 24px 90px #010612aa}
 #wardrobe::backdrop{background:#081423b8}
 #wardrobe h2{font:700 22px system-ui;margin:0}
 #wardrobe header{position:static;display:flex;align-items:center;justify-content:space-between;pointer-events:auto;letter-spacing:0}
 #wardrobe .models{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:14px 0}
 #wardrobe button{background:#1d2c3c;border:1px solid #425267;color:#fff6dd;cursor:pointer;border-radius:8px;min-height:36px;font-size:14px;padding:6px 9px}
 #wardrobe button[aria-pressed=true]{background:#224344;color:#86ffe5;border-color:#6ef5d2}
 #wardrobe canvas{display:block;width:100%;height:min(26dvh,225px);background:radial-gradient(ellipse at center,#325571,#172839 72%);border-radius:12px;margin:12px 0}
 #wardrobe .row{display:flex;align-items:center;gap:10px}
 #wardrobe input{width:100%;min-width:0;padding:10px;background:#091320;border:1px solid #546374;color:white;border-radius:7px;font:inherit}
 #wardrobe .paint button{border-radius:50%;width:36px;border:3px solid #101b28}
 #wardrobe .paint button[aria-pressed=true]{outline:2px solid white}
 #wardrobe #saveAvatar{background:#ffcc72;color:#15202e;font-weight:bold;margin-left:auto;padding:8px 18px}
 </style>
 <header><h2 id="avatarHeading">Choose your character</h2><button aria-label="Close">✕</button></header>
 <canvas aria-label="Character preview"></canvas>
 <div class="row"><strong></strong><div class="row paint" style="margin-left:auto"></div></div>
 <div class="models"></div>
 <div class="row"><label for="playerName">Name</label><input id="playerName" maxlength="20" autocomplete="off"><button id="saveAvatar">Save</button></div>
 <output role="status"></output>`;
  document.body.append(dialog);
  const el = (s) => dialog.querySelector(s);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(31, 1, 0.1, 10);
  cam.position.set(0, 0.86, 3.45);
  cam.lookAt(0, 0.67, 0);
  const key = new T.DirectionalLight(0xffecd2, 2.5);
  key.position.set(3, 5, 4);
  scene.add(key, new T.HemisphereLight(0xfffaff, 0xb6dfff, 2));
  const canvas = el('canvas'),
    input = el('input');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let preview, renderer, frame, draft, start;
  function draw(now) {
    if (!dialog.open) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w && h) {
      if (canvas.width !== w * 2 || canvas.height !== h * 2) {
        renderer.setSize(w * 2, h * 2, false);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
      }
      preview.update(
        { position: [0, 0, 0], rotation: [0, 0, 0, 1] },
        cam.position,
        reduced.matches ? 0 : Math.max(0, now - start) * 0.00085,
      );
      renderer.render(scene, cam);
    }
    if (!reduced.matches) frame = requestAnimationFrame(draw);
  }
  function select(character, color) {
    draft = { character, color };
    for (const b of el('.models').children) b.setAttribute('aria-pressed', b.textContent === character);
    el('strong').textContent = character;
    for (const [i, b] of Array.from(el('.paint').children).entries()) {
      const hex = '#' + paints[character][i].toString(16).padStart(6, '0');
      b.style.backgroundColor = hex;
      b.setAttribute('aria-pressed', i === color);
      b.setAttribute('aria-label', character + ' color ' + (i + 1));
    }
    preview?.dispose();
    preview = makePlayer(scene, draft, true);
    start = performance.now();
    cancelAnimationFrame(frame);
    draw(start);
  }
  for (const name of roster) {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => select(name, draft.color);
    el('.models').append(b);
  }
  paints.Bloop.forEach((_, i) => {
    const b = document.createElement('button');
    b.onclick = () => select(draft.character, i);
    el('.paint').append(b);
  });
  button.onclick = () => {
    resetInput();
    input.value = player.displayName;
    el('output').textContent = '';
    dialog.showModal();
    renderer ??= new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    select(player.character, player.color);
  };
  el('header button').onclick = () => dialog.close();
  el('#saveAvatar').onclick = () => {
    Object.assign(player, identity({ ...draft, displayName: input.value }));
    if (savePlayer(player)) dialog.close();
    else el('output').textContent = 'Applied for this visit. Browser storage is unavailable.';
  };
  dialog.onclose = () => {
    cancelAnimationFrame(frame);
    preview?.dispose();
    preview = null;
    resetInput();
  };
  return { button, dialog };
}
