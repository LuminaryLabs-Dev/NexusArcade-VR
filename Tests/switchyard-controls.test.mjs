import {test} from 'node:test';
import assert from 'node:assert/strict';
import {keyboardActions, joystickActions, zeroActions} from '../Project/Scenes/scene-contract.mjs';
import {connectYardMenu, playYard, yardMenu} from '../switchyard-controls.mjs';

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

test('spatial Switchyard uses the game menu between runs and the lever layout during play',()=>{
 const {win}=fixture(),events=[];
 const view={cabinet:true,targets:[],render(){events.push(this.cabinet?'levers':'sign')}};
 assert.equal(connectYardMenu(win,()=>{}),null);
 win.switchyard.renderer=view;
 const menu=connectYardMenu(win,(type,key)=>{if(type==='keydown'){
  events.push(key);if(key==='Enter')win.switchyard.sim.state='PLAYING';
 }});
 const neutral=zeroActions(),down={...neutral,y:1};
 assert.equal(view.cabinet,false);
 assert(menu(down,neutral));assert(menu(down,down));
 assert(menu({...neutral,a:true},neutral));
 assert.equal(view.cabinet,true);
 assert.equal(menu(neutral,neutral),false);
 assert.deepEqual(events,['sign','ArrowDown','Enter','levers']);
 win.switchyard.sim.state='PAUSED';
 assert(menu(neutral,neutral));assert.equal(view.cabinet,false);
 view.settings=true;
 assert(menu({...neutral,b:true},neutral));assert.equal(events.at(-1),'Escape');
 view.settings=false;
 for(const state of ['TUTORIAL','GAME_OVER','WAVE_CLEAR','VICTORY']){
  win.switchyard.sim.state=state;
  assert.equal(menu(neutral,neutral),state!=='TUTORIAL');
  assert.equal(view.cabinet,state==='TUTORIAL');
 }
});
