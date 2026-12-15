import {cabinetPresentation,cabinetFit,cabinetPoint} from '../arcade-host.mjs';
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

test('presentation comes from the mounted package and preserves older controls',()=>{
 assert.equal(cabinetPresentation(undefined,false),'host');
 assert.equal(cabinetPresentation(undefined,true),'board');
 assert.equal(cabinetPresentation('spatial',true),'spatial');
 assert.equal(cabinetPresentation('spatial',false),'spatial');
 assert.equal(cabinetPresentation('host',true),'host');
 assert.equal(cabinetPresentation('unknown',false),'host');
});

test('ray hits follow the captured canvas with both letterboxing and pillarboxing',()=>{
 const W=1920,H=1080,rect={left:17,top:23,width:600,height:400};
 for(const [w,h] of [[960,540],[960,720],[1000,250]]){
  const fit=cabinetFit(W,H,w,h);
  const hit=(u,v)=>cabinetPoint(u,v,W,H,fit,rect);
  assert.deepEqual(hit(.5,.5),{clientX:317,clientY:223});
  assert.deepEqual(hit((fit.x+.25*fit.w)/W,(fit.y+.75*fit.h)/H),{clientX:167,clientY:323});
  if(fit.x>0){assert.equal(hit(0,.5),null);assert.equal(hit(1,.5),null)}
  if(fit.y>0){assert.equal(hit(.5,0),null);assert.equal(hit(.5,1),null)}
  assert.equal(hit(NaN,0),null);
  assert.equal(cabinetPoint(0,0,W,H,fit,{...rect,height:0}),null);
 }
});
