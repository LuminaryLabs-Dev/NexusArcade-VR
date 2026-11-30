import {test} from 'node:test';
import assert from 'node:assert/strict';
import {consoleHit,firstVisible} from '../cabinet-console.mjs';
import {createArcadeFocusState,neutral} from '../Kits/Arcade/focus-state.mjs';
test('branded screen uses bounded interaction targets for every game',()=>{
 for(let i=0;i<15;i++){
  const y=129+55*(i-firstVisible(i,15))+25;
  assert.deepEqual(consoleHit(80/960,y/540,i,15),{action:'play',index:i});
  assert.deepEqual(consoleHit(550/960,454/540,i,15),{action:'play',index:i});
  assert.equal(consoleHit(550/960,350/540,i,15),null);
 }
 assert.deepEqual(consoleHit(80/960,210/540,0,15),{action:'select',index:1});
 assert.equal(consoleHit(80/960,180/540,0,15),null);
 assert.equal(consoleHit(NaN,0,0,15),null);
});
test('return and replay preserve the physical cabinet and release held input',()=>{
 const f=createArcadeFocusState(['NXA-000010','NXA-000011']);
 f.engage('NXA-000010',{selected:true,inRange:true,library:true});
 const a=f.play('NXA-000003');
 assert.equal(a.gameId,'NXA-000003');
 assert(f.ready(a.cabinetId,a.generation));
 f.route(neutral());f.route({...neutral(),a:true});
 assert(f.backToLibrary());
 assert.equal(f.snapshot().cabinetId,'NXA-000010');
 assert.deepEqual(f.snapshot().actions,neutral());
 const b=f.play('NXA-000004');
 assert(!f.ready(a.cabinetId,a.generation));
 assert(f.ready(b.cabinetId,b.generation));
 f.backToLibrary();f.release();
 assert.equal(f.snapshot().phase,'explore');
});
