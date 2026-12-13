import {windowSuiteState} from '../../Project/Scenes/m05-living-policy.mjs';
// Reuse C's emission atlas. One fixed CPU copy of all potential lit windows;
// dirty rectangles only. No new GPU textures, canvases or per-frame painting.
export function livingWindows(id,recipe,emission,rectangles){
 const ctx=emission.ctx,texture=emission.tex,n=texture.image.width,template=ctx.getImageData(0,0,n,n),groups=new Map();
 for(const r of rectangles){let g=groups.get(r.suite);if(!g){g={suite:r.suite,initial:r.lit,rects:[],on:null};groups.set(r.suite,g);}g.rects.push(r);}
 let changes=0,uploads=0,lit=0,key=0;
 function update(time){
  let dirty=false;lit=0;key=2166136261;
  for(const g of groups.values()){
   const on=windowSuiteState(id,g.suite,recipe.style.use,g.initial,time);
   key=Math.imul(key^(on?1:0),16777619);
   if(on)lit+=g.rects.length;
   if(on===g.on)continue;
   // Initial template is all occupied. Only clear initially dark suites.
   if(g.on!==null||!on){
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#000000';
    for(const r of g.rects){if(on)ctx.putImageData(template,0,0,r.x,r.y,r.w,r.h);else ctx.fillRect(r.x,r.y,r.w,r.h);}
    ctx.restore();dirty=true;
   }
   if(g.on!==null)changes=Math.min(Number.MAX_SAFE_INTEGER,changes+1);g.on=on;
  }
  if(dirty){texture.needsUpdate=true;uploads=Math.min(Number.MAX_SAFE_INTEGER,uploads+1);}
 }
 update(0);
 return {id,update,evidence:()=>({id,suites:groups.size,windows:rectangles.length,occupied:lit,key:key>>>0,changes,uploads,templateBytes:template.data.byteLength}),dispose(){groups.clear();}};
}
