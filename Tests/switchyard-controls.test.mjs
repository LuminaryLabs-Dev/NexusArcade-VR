import {test} from 'node:test';
import assert from 'node:assert/strict';
import {keyboardActions, joystickActions, zeroActions} from '../Project/Scenes/scene-contract.mjs';
import {playYard, yardMenu} from '../switchyard-controls.mjs';

function fixture() {
  const clicks = [];
  const win = {
    switchyard: {sim: {state: 'TITLE'}, storage: {memoryData: {endlessUnlocked: false}}},
    document: {getElementById: id => ({click: () => clicks.push(id), disabled: false})}
  };
  return {win, clicks};
}

test('E and left Y brake once per press, leaving left X for cabinet exit', () => {
  const {win, clicks} = fixture();
  const left = button => joystickActions([{handedness:'left', gamepad:{
    axes:[0,0,0,0], buttons:Array.from({length:6}, (_, i) => ({pressed:i===button}))
  }}]);
  const brake = keyboardActions(new Set(['KeyE']));
  assert.deepEqual(left(5).actions,brake);
  assert.equal(left(5).release,false);
  assert.equal(left(4).release,true);
  assert.equal(left(4).actions.yButton,false);
  playYard(win,brake,zeroActions());
  playYard(win,brake,brake);
  playYard(win,zeroActions(),brake);
  playYard(win,left(5).actions,zeroActions());
  assert.deepEqual(clicks,['btn-emergency-brake','btn-emergency-brake']);
});

test('title respects saved Endless progress and ignores alternate on retry', () => {
  const {win, clicks} = fixture();
  assert.equal(yardMenu(win,false,true),true);
  assert.deepEqual(clicks,[]);
  win.switchyard.storage.memoryData.endlessUnlocked=true;
  yardMenu(win,false,true);
  yardMenu(win,true,true);
  win.switchyard.sim.state='GAME_OVER';
  yardMenu(win,false,true);
  yardMenu(win,true);
  assert.deepEqual(clicks,['btn-play-endless','btn-play-standard','btn-retry-run']);
});

test('stick and face buttons use the original controls directly', () => {
  const {win, clicks} = fixture();
  for (const code of ['KeyA','KeyW','KeyD','KeyS','Enter','ShiftRight']) {
    playYard(win,keyboardActions(new Set([code])),zeroActions());
  }
  assert.deepEqual(clicks,['btn-sw-a','btn-sw-b','btn-sw-c','btn-turbo-whistle','btn-sig-n','btn-sig-s']);
});
