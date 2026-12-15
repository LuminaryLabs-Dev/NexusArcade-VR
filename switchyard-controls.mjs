// Legacy releases need a cabinet mirror for menus drawn outside the canvas.
const menus = {
  TITLE: ['btn-play-standard', 'Start shift'],
  WAVE_CLEAR: ['btn-next-wave', 'Next wave'],
  GAME_OVER: ['btn-retry-run', 'Retry shift'],
  VICTORY: ['btn-vic-endless', 'Endless yard'],
  PAUSED: ['btn-resume', 'Resume']
};

function canPlayEndless(win) {
  const button = win.document.getElementById('btn-play-endless');
  return button && !button.disabled && win.switchyard.storage?.memoryData.endlessUnlocked;
}

export function yardMenu(win, confirm, alternate = false) {
  const menu = menus[win.switchyard?.sim.state];
  if (!menu) return false;
  if (confirm) win.document.getElementById(menu[0])?.click();
  else if (alternate && win.switchyard.sim.state === 'TITLE' && canPlayEndless(win)) {
    win.document.getElementById('btn-play-endless').click();
  }
  return true;
}

export function yardKeys({ x, y, a, b, yButton }) {
  const keys = new Set();
  if (Math.abs(x) > Math.abs(y)) {
    if (Math.abs(x) > .3) keys.add(x < 0 ? 'KeyA' : 'KeyC');
  } else if (Math.abs(y) > .3) keys.add(y < 0 ? 'KeyB' : 'KeyW');
  if (a) keys.add('Digit1');
  if (b) keys.add('Digit2');
  if (yButton) keys.add('KeyE');
  return keys;
}

// Use the game's own action buttons so each press follows its normal UI and audio path.
const buttons = {
  KeyA: 'sw-a', KeyB: 'sw-b', KeyC: 'sw-c', KeyW: 'turbo-whistle',
  Digit1: 'sig-n', Digit2: 'sig-s', KeyE: 'emergency-brake'
};

export function playYard(win, input, previous) {
  const held = yardKeys(previous);
  for (const action of yardKeys(input)) {
    if (!held.has(action)) win.document.getElementById('btn-' + buttons[action])?.click();
  }
}

// The first spatial Switchyard release has two in-world layouts. Its compact
// cabinet layout labels the levers but reserves a blank plaque for legacy menus.
// Use the game's complete interactive plaque at rest and cabinet bindings in play.
export function connectYardMenu(win,send) {
  const view=win.switchyard?.renderer;
  if(!view?.cabinet||!Array.isArray(view.targets)||typeof view.render!=='function')return null;
  function sync() {
    const play=!view.settings&&['PLAYING','TUTORIAL'].includes(win.switchyard.sim.state);
    if(view.cabinet!==play){
      view.cabinet=play;
      view.render();
    }
    return !play;
  }
  sync();
  const press=code=>{send('keydown',code);send('keyup',code)};
  const direction=i=>Math.abs(i.x)>Math.abs(i.y)?i.x:i.y;
  return (input,previous)=>{
    if(!sync())return false;
    const axis=direction(input);
    if(Math.abs(axis)>.3&&Math.abs(direction(previous))<=.3)press(axis<0?'ArrowUp':'ArrowDown');
    if(input.a&&!previous.a)press('Enter');
    else if(input.b&&!previous.b){
      if(view.settings)press('Escape');
      else yardMenu(win,false,true);
    }
    sync();
    return true;
  };
}

export function paintYard(ctx, width, height, win, brakeLabel = 'Y / E') {
  const sim = win.switchyard?.sim;
  if (!sim) return;
  const menu = menus[sim.state];
  ctx.save();
  ctx.scale(width / 960, height / 540);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#081321ee';
  ctx.fillRect(0, 24, 960, 35);
  ctx.fillRect(0, 494, 960, 46);
  ctx.fillStyle = '#e2f2ff';
  ctx.font = 'bold 21px system-ui';
  const goal = win.document.getElementById('express-contract')?.textContent || '';
  ctx.fillText(`Wave ${sim.currentWave}   ·   ${sim.lives} lives   ·   ${sim.score} pts     ${goal}`, 480, 42, 920);
  const braking = sim.trains?.some(t => !t.isRemoved && t.isBraking);
  const help = sim.state === 'TITLE' && canPlayEndless(win)
    ? 'B / Right Shift  ·  Play Endless Yard'
    : '← A   ↑ B   → C   ↓ Turbo     A / Enter: North    B / Shift: South    ' + brakeLabel + ': Brake';
  ctx.fillStyle = braking ? '#ffc258' : '#e2f2ff';
  ctx.fillText(braking ? 'BRAKING   ·   ' + brakeLabel + ' to release' : help, 480, 517, 918);
  if (menu) {
    ctx.fillStyle = '#071424ed';
    ctx.fillRect(230, 204, 500, 132);
    ctx.fillStyle = '#ffc258';
    ctx.font = 'bold 32px system-ui';
    ctx.fillText(sim.state === 'TITLE' ? 'SWITCHYARD' : sim.state.replaceAll('_', ' '), 480, 245);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui';
    ctx.fillText('A / Enter  ·  ' + menu[1], 480, 299);
  }
  ctx.restore();
}
