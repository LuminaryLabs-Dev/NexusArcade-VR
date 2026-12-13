import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLiveMarquee} from '../Providers/Browser/live-marquee.mjs';

function fixture(){
  const labels=[], disposed=[];
  const context={
    fillRect(){},strokeRect(){},measureText(text){return {width:text.length*55}},
    fillText(text){labels.push(text)}
  };
  class CanvasTexture {
    constructor(canvas){this.image=canvas}
    dispose(){disposed.push('map')}
  }
  class MeshBasicMaterial {
    constructor({map}){this.map=map}
    dispose(){disposed.push('material')}
  }
  const sign=createLiveMarquee({CanvasTexture,MeshBasicMaterial,SRGBColorSpace:'srgb'},
    ()=>({getContext:()=>context}));
  return {sign,labels,disposed};
}

test('only the playing cabinet changes and the original material survives reuse',()=>{
  const {sign,labels,disposed}=fixture();
  const original=Object.freeze({name:'authored'}),first={material:original},second={material:original};
  sign.sync(first,null);
  assert.equal(first.material,original);
  sign.sync(first,'Switchyard');
  const live=first.material;
  assert.notEqual(live,original);
  assert.equal(live.map.flipY,false);
  assert.equal(second.material,original);
  const draws=labels.length;
  for(let i=0;i<90;i++)sign.sync(first,'Switchyard');
  assert.equal(labels.length,draws);
  sign.sync(second,'Arboria: Planet of Roots');
  assert.equal(first.material,original);
  assert.equal(second.material,live);
  assert.equal(labels.at(-1),'Arboria: Planet of Roots');
  sign.sync(second,null);
  assert.equal(second.material,original);
  assert.equal(sign.current(),null);
  sign.sync(first,'Bag Check');
  sign.dispose();sign.dispose();
  assert.deepEqual(disposed,['map','material']);
  assert.equal(first.material,original);
});

test('switching titles redraws once and cleanup respects replacement artwork',()=>{
  const {sign,labels}=fixture(),panel={material:{}};
  sign.sync(panel,'First');
  sign.sync(panel,'Second');
  assert.equal(labels.at(-1),'Second');
  const replacement={};
  panel.material=replacement;
  sign.restore();
  assert.equal(panel.material,replacement);
  sign.sync(null,'Invalid panel');
  assert.equal(sign.current(),null);
});
