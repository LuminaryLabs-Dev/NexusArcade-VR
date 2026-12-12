import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HERO_IDS,MASSING_LIMITS,buildHeroArchitecture,heroRanking,meshBounds,chooseHeroLod} from '../Project/Scenes/m05-hero-massing.mjs';
import {skylineBuildings} from '../Project/Scenes/skyline-layout.mjs';
import {buildings} from '../Project/Scenes/skyline-architecture-data.mjs';
const eps=1e-6,close=(a,b)=>Math.abs(a-b)<eps,assets=()=>HERO_IDS.map(id=>buildHeroArchitecture(id,buildings[id]));
test('eight-position projected-height audit selects the twelve most prominent of 25 landmarks',()=>{
 const r=heroRanking(skylineBuildings,buildings);assert.deepEqual(r.slice(0,12).map(x=>x.id),HERO_IDS);assert.equal(r.length,25);assert(r.every((x,i)=>x.score>0&&Number.isFinite(x.score)&&(!i||x.score<=r[i-1].score)));
});
test('near, middle and far geometry retain ground footprint and height, valid winding and bounded budgets',()=>{
 const totals={near:0,middle:0,far:0};
 for(const a of assets()){
  const h=a.hero,original=meshBounds(buildings[h.id].geometry.near);
  assert(h.height>original.size[1]*1.25,h.id);assert(h.height<=95);assert(h.stories>=6&&h.stories<=20);assert(a.datums[1]>=3.1&&a.datums[1]<=3.85);
  for(const [tier,g] of Object.entries(a.geometry)){
   const [p,n,u,c,ix]=g,b=meshBounds(g),count=p.length/3;
   assert.equal(p.length,n.length);assert.equal(p.length,c.length);assert.equal(u.length,count*2);
   assert(p.every(Number.isFinite)&&n.every(Number.isFinite)&&u.every(x=>Number.isFinite(x)&&x>=-eps&&x<=1+eps));
   assert.equal(b.min[1],0);assert(close(b.max[1],h.height));assert(ix.length%3===0&&ix.length/3<=MASSING_LIMITS[tier]);assert(ix.every(i=>Number.isSafeInteger(i)&&i>=0&&i<count));
   for(const k of [0,2])assert(close(b.min[k],original.min[k])&&close(b.max[k],original.max[k]),h.id+' footprint');
   for(let k=0;k<n.length;k+=3)assert(close(Math.hypot(n[k],n[k+1],n[k+2]),1));
   for(let k=0;k<ix.length;k+=3){
    const ia=ix[k]*3,ib=ix[k+1]*3,ic=ix[k+2]*3,x=[0,1,2].map(j=>p[ib+j]-p[ia+j]),y=[0,1,2].map(j=>p[ic+j]-p[ia+j]),cross=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
    assert(Math.hypot(...cross)>eps,h.id+' degenerate triangle');assert(cross.reduce((v,x,j)=>v+x*n[ia+j],0)>0,h.id+' winding');
   }
   totals[tier]+=ix.length/3;
  }
  const counts=['near','middle','far'].map(t=>a.geometry[t][4].length/3);assert(counts[0]>counts[1]&&counts[1]>counts[2],h.id);
 }
 assert(totals.near<8000&&totals.middle<5000&&totals.far<3000);console.log('M05-05A geometry totals',JSON.stringify(totals));
});
test('all architectural masses are grounded and supported and carry exposed roof sockets',()=>{
 const families=new Set();
 for(const a of assets()){
  const h=a.hero;families.add(h.family);assert(h.parts.length>=4);assert(h.roofPads.length>0,h.id+' roof sockets');assert(h.parts.some(p=>p.y0===0));
  for(const p of h.parts){assert(p.w>0&&p.d>0&&p.y1>p.y0&&p.taper>0&&p.taper<=1);
   if(p.y0!==0)assert(h.parts.some(q=>q!==p&&q.y0<p.y0+eps&&q.y1>=p.y0-eps&&Math.abs(q.x-p.x)<(q.w*q.taper+p.w)/2&&Math.abs(q.z-p.z)<(q.d*q.taper+p.d)/2),h.id+' unsupported '+p.name);
  }
  for(const p of h.roofPads){
   assert(p.w>=.8&&p.d>=.8&&p.y>0&&p.y<=h.height+eps);
   const q=h.parts.find(x=>x.name===p.name&&close(x.y1,p.y));assert(q);
   const w=q.w*q.taper,d=q.d*q.taper,dx=Math.abs(p.x-q.x)+p.w/2,dz=Math.abs(p.z-q.z)+p.d/2;
   assert(dx<=w/2+eps&&dz<=d/2+eps&&dx+dz<=w/2+d/2-Math.min(w,d)*q.ch+eps);
   assert(!h.parts.some(q=>q.y0<p.y+.002&&q.y1>p.y+.001&&Math.abs(q.x-p.x)<(q.w+p.w)/2+.14&&Math.abs(q.z-p.z)<(q.d+p.d)/2+.14));
  }
 }
 assert.equal(families.size,12);assert.equal(buildHeroArchitecture('black-glass-slab',buildings['black-glass-slab']),null);
});
test('three projected coverage tiers retain hysteresis',()=>{
 const trace=[.20,.32,.37,.31,.67,.69,.64,.59,.57,.28,.26].reduce((a,c)=>[...a,chooseHeroLod(a.at(-1)??'far',c)],[]);
 assert.deepEqual(trace,['far','far','middle','middle','middle','near','near','near','middle','middle','far']);
});
test('runtime retains original parcel clearance and exposes isolated proof only through roofQA',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const b=read('Providers/Browser/skyline-basin.mjs'),r=read('Providers/Browser/rooftop-art.mjs'),s=read('Providers/Browser/showroom.mjs');
 assert(b.includes('meshBounds(architectureData[m.p.id].geometry.near)'));assert(b.includes('buildHeroArchitecture(p.id,sourceArchitecture)'));assert(b.includes('chooseHeroLod(m.level,m.coverage)'));
 assert(r.includes("get('massing')!=='0'"));assert(s.includes('window.showroomQA.heroProof'));assert(s.includes('if(proofScene)renderer.render(proofScene,renderCamera);else if(webGovernor&&!session)'));
});
