import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sceneHint,aim} from '../native-session.mjs';
import {consoleHit,firstVisible} from '../cabinet-console.mjs';

test('all 23 library rows can be selected, including every native scene',()=>{
  for(let i=0;i<23;i++){
    const y=129+55*(i-firstVisible(i,23))+25;
    assert.deepEqual(consoleHit(80/960,y/540,i,23),{action:'play',index:i});
  }
});

test('the hint follows the authored actions',()=>{
  assert.match(sceneHint({id:'NXA-000026'}),/Aim/);
  assert.match(sceneHint({controls:['Space / Jump: hop']}),/jump/);
  assert.doesNotMatch(sceneHint({controls:['WASD / arrows: roll']}),/jump/);
});

test('each cabinet aims in its own canvas coordinates and claims only on press',()=>{
  const clicks=[];
  const canvas={getBoundingClientRect:()=>({left:100,top:80,width:900,height:400}),dispatchEvent:e=>clicks.push(e)};
  const make=()=>({document:{querySelector:()=>canvas},MouseEvent:class {constructor(t,data){Object.assign(this,data)}}});
  const a=make(),b=make();
  aim(a,{x:0,y:0},false);
  a.arcadeCursor.time-=100;
  aim(a,{x:1,y:-1},false);
  assert.equal(clicks.length,0);
  aim(a,{x:0,y:0},true);
  assert.ok(clicks[0].clientX>550 && clicks[0].clientY<280);
  aim(b,{x:0,y:0},true);
  assert.equal(clicks[1].clientX,550);
  assert.equal(clicks[1].clientY,280);
});
