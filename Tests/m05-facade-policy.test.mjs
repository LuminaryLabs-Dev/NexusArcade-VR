import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FACADE_SYSTEMS,facadeSystemFor,facadeRecipeC,facadeWindowGain,facadeTextureBudget,refineHeroFacade} from '../Project/Scenes/m05-facade-policy.mjs';
import {HERO_IDS,buildHeroArchitecture,meshBounds} from '../Project/Scenes/m05-hero-massing.mjs';
import {buildings} from '../Project/Scenes/skyline-architecture-data.mjs';
import {skylineBuildings} from '../Project/Scenes/skyline-layout.mjs';
const eps=1e-6,close=(a,b)=>Math.abs(a-b)<eps;
const assets=()=>skylineBuildings.map(({id})=>{const a=buildHeroArchitecture(id,buildings[id])??buildings[id];return {id,original:a,...refineHeroFacade(a,id)};});
test('eight coherent facade systems cover every landmark and distinguish use and glazing',()=>{
 assert.equal(Object.keys(FACADE_SYSTEMS).length,8);
 assert.equal(new Set(Object.values(FACADE_SYSTEMS).map(s=>s.glass)).size,8);
 assert.deepEqual([...new Set(Object.values(FACADE_SYSTEMS).map(s=>s.use))].sort(),['hotel','office','residential','retail']);
 const families=new Set();
 for(const {id,architecture:a} of assets()){const r=facadeRecipeC(id,a.profile[1],a.datums);families.add(r.key);assert.equal(r.key,facadeSystemFor(id,a.profile[1]));assert(r.stories>=3&&r.bays>=3&&r.bays<=12);assert.equal(r.windows.length,r.stories*r.bays);}
 assert.equal(families.size,8);
});
test('deterministic suite groups share occupancy, temperature and light intensity; shutters vary independently',()=>{
 let windows=0,lit=0,suites=0,blind=0;const uses={};
 for(const {id,architecture:a} of assets()){
  const r=facadeRecipeC(id,a.profile[1],a.datums);assert.deepEqual(r,facadeRecipeC(id,a.profile[1],a.datums));
  const groups=new Map();for(const w of r.windows){assert(w.blind>=0&&w.blind<=.80&&w.level>=.46&&w.level<=.94);const signature=[w.lit,w.warm,w.level];if(groups.has(w.suite))assert.deepEqual(signature,groups.get(w.suite));else groups.set(w.suite,signature);if(w.blind>0)blind++;}
  assert.equal(groups.size,r.suites);windows+=r.windows.length;lit+=r.litCount;suites+=r.suites;
  const u=uses[r.style.use]??={lit:0,total:0};u.lit+=r.litCount;u.total+=r.windows.length;
 }
 assert(windows>=1100&&suites<windows&&suites>500);assert(lit/windows>.18&&lit/windows<.46);assert(blind/windows>.18&&blind/windows<.50);
 assert(uses.hotel.lit/uses.hotel.total>uses.office.lit/uses.office.total);
 console.log('M05-05C facade cells',JSON.stringify({windows,lit,suites,blind,uses}));
});
test('C modifies only hero wall UVs and shallow near-tier geometry; B roof sockets and all parcel bounds remain exact',()=>{
 let added=0,remapped=0,offsets=0,heroCount=0;
 for(const {id,original,architecture:a,extraTriangles,remappedFaces} of assets()){
  if(!original.hero){assert.equal(a,original);assert.equal(extraTriangles,0);continue;}
  heroCount++;assert.equal(a.hero,original.hero);assert.deepEqual([a.datums[0],a.datums[1],a.datums[3]],[original.datums[0],original.datums[1],original.datums[3]]);
  assert(extraTriangles>0&&extraTriangles<=360);assert(remappedFaces>=24);
  for(const tier of ['near','middle','far']){
   const g=a.geometry[tier],old=original.geometry[tier];assert.deepEqual(meshBounds(g),meshBounds(old));assert.deepEqual(g[0].slice(0,old[0].length),old[0]);assert.deepEqual(g[1].slice(0,old[1].length),old[1]);assert.deepEqual(g[4].slice(0,old[4].length),old[4]);
   assert(g[2].every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert.equal(g[4].length/3-old[4].length/3,tier==='near'?extraTriangles:0);
   assert(g[4].length/3<=({near:2500,middle:900,far:500})[tier]);
   for(let k=0;k<a.hero.parts.length;k++){const part=a.hero.parts[k];if(part.role!=='facade'&&part.role!=='podium')continue;for(let i=0;i<8;i++){const idx=(k*48+i*4)*2;if(g[2][idx]>12/1024+eps)offsets++;assert(close(g[2][idx+1],(16+part.y0*990/a.datums[3])/1024));}}
   const [p,n,u,c,ix]=g;assert(p.length===n.length&&p.length===c.length&&u.length===p.length/3*2);
   for(let i=old[4].length;i<ix.length;i+=3){const ia=ix[i]*3,ib=ix[i+1]*3,ic=ix[i+2]*3,x=[0,1,2].map(k=>p[ib+k]-p[ia+k]),y=[0,1,2].map(k=>p[ic+k]-p[ia+k]),cr=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];assert(Math.hypot(...cr)>1e-8);assert(cr.reduce((v,c,k)=>v+c*n[ia+k],0)>0);}
  }
  added+=extraTriangles;remapped+=remappedFaces;
 }
 assert.equal(heroCount,HERO_IDS.length);assert(added>=1800&&added<=4320);assert(remapped>300&&offsets>100);console.log('M05-05C geometry',JSON.stringify({heroCount,added,remapped,offsets}));
});
test('daylight suppresses interior emission monotonically; same map allocation and dimensions as B',()=>{
 assert(close(facadeWindowGain(0),1));assert(close(facadeWindowGain(1),.008));
 for(let i=0;i<100;i++)assert(facadeWindowGain(i/100)>=facadeWindowGain((i+1)/100)-eps);
 for(const size of [512,768]){const b=facadeTextureBudget(size);assert.equal(b.maps,104);assert.equal(b.size,size);assert.equal(b.auxSize,256);assert.equal(b.districtSize,384);assert(b.bytes<(size===512?65:109)*1e6);}
});
test('runtime keeps A/B comparison paths and single-pass opaque materials, daylight control and QA-only evidence',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),r=read('Providers/Browser/m05-facade-render.mjs'),b=read('Providers/Browser/skyline-basin.mjs'),roof=read('Providers/Browser/rooftop-art.mjs'),m=read('Providers/Browser/m04-runtime.mjs'),s=read('Providers/Browser/showroom.mjs');
 assert(r.includes('totalEmissiveRadiance*=facadeNight')&&r.includes('facadeGlazing=1.-smoothstep')&&r.includes('roughnessMap'));assert(!/new T\.(PointLight|SpotLight|WebGLRenderTarget|CubeCamera)/.test(r));
 assert(b.includes('refineHeroFacade(architecture,p.id)')&&b.includes('setRoofEquipmentTier(m,m.level)')&&b.includes('facadeTextures.size'));assert(roof.includes("get('facades')!=='0'"));assert(m.includes('!m.userData.facadeC'));assert(s.indexOf('window.showroomQA.facadeProof')>s.lastIndexOf('if(roofQA){'));
});
