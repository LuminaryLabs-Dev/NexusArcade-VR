import * as T from 'three';
import {WEB_TRIANGLE_TARGET,WEB_TRIANGLE_LIMIT,meshTriangleCost,selectWebSubmissions} from '../../Project/Scenes/web-triangle-budget.mjs';
// Visibility changes are scoped to a single flat render and restored even if rendering fails.
export function createWebTriangleGovernor(scene,categoryOf){
 const meshes=[],frustum=new T.Frustum(),matrix=new T.Matrix4(),eye=new T.Vector3(),center=new T.Vector3(),sphere=new T.Sphere();
 let evidence=null;
 scene.traverse(o=>{if(o.isMesh)meshes.push({id:meshes.length,object:o,category:categoryOf(o)});});
 function isVisible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
 function render(renderer,camera,draw,auxiliary=0){
  if(!Number.isSafeInteger(auxiliary)||auxiliary<0||auxiliary>1)throw Error('Invalid auxiliary triangle budget');
  scene.updateMatrixWorld(true);camera.updateWorldMatrix(true,false);
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(matrix,camera.coordinateSystem,camera.reversedDepth);
  camera.getWorldPosition(eye);
  const entries=[],hidden=[],byCategory={};let frustumHidden=0;
  try{
   for(const entry of meshes){
    const o=entry.object;if(!isVisible(o)||!camera.layers.test(o.layers))continue;
    if(o.frustumCulled&&!frustum.intersectsObject(o)){frustumHidden++;continue;}
    const cost=meshTriangleCost(o);
    const category=entry.category,required=o.children.length>0||!['city','foliage','decoration'].includes(category);
    const priority=category==='city'?(o.userData.budgetPriority??2):category==='foliage'?3:4;
    entries.push({...entry,cost,required,priority,distance:0});
    byCategory[category]=(byCategory[category]??0)+cost;
   }
   // A transmission pass can repeat opaque submissions. No transmission materials are
   // expected in this compatibility scene; reserve a conservative multiplier if introduced.
   const transmission=entries.some(e=>[e.object.material].flat().some(m=>m?.visible!==false&&m?.transmission>0));
   if(transmission)for(const e of entries)e.cost*=3;
   const needsRanking=entries.reduce((sum,e)=>sum+e.cost,0)>WEB_TRIANGLE_TARGET-auxiliary;
   if(needsRanking)for(const e of entries){if(e.required)continue;const o=e.object;if(o.boundingSphere)sphere.copy(o.boundingSphere);else{if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();sphere.copy(o.geometry.boundingSphere);}center.copy(sphere.center).applyMatrix4(o.matrixWorld);e.distance=center.distanceToSquared(eye);}
   const plan=selectWebSubmissions(entries,WEB_TRIANGLE_TARGET-auxiliary,WEB_TRIANGLE_LIMIT-auxiliary);
   evidence={target:WEB_TRIANGLE_TARGET,limit:WEB_TRIANGLE_LIMIT,mandatory:plan.mandatory,requested:plan.requested,submitted:plan.submitted+auxiliary,omitted:plan.omitted,auxiliary,byCategory,frustumHidden,distanceRanked:needsRanking,ok:plan.ok,transmission};
   if(!plan.ok)throw Error('Required web geometry exceeds '+WEB_TRIANGLE_LIMIT+' triangles: '+plan.mandatory);
   for(const e of entries)if(!plan.chosen.has(e.id)){e.object.visible=false;hidden.push(e.object);}
   renderer.info.reset();draw();
   const actual=renderer.info.render.triangles+auxiliary;
   evidence={...evidence,actual};
   if(actual>WEB_TRIANGLE_LIMIT)throw Error('Web triangle ceiling exceeded: '+actual+' (budget '+plan.submitted+')');
  }finally{for(const o of hidden)o.visible=true;}
 }
 return {render,evidence:()=>evidence};
}
