// Both tiers retain the actual authored cabinet, UVs, screen and controls.
// LOD1 omits only fine, noninteractive hardware; no substitute silhouette or atlas.
export const cabinetLodDistance=4;
export const cabinetLodDwellMs=180;
const optionalPart=/^M(?:029|032|033|035)(?:[_. -]|$)/;
export function selectCabinetLod(distance,previous=0,engaged=false){
 if(engaged)return 0;
 return Number.isFinite(distance)?(distance<cabinetLodDistance?0:1):(previous===1?1:0);
}
export function markCabinetFineDetails(cabinet,originalName,protectedMeshes){
 cabinet.traverse(o=>{
  if(!o.isMesh)return;
  if(protectedMeshes.has(o)){delete o.userData.cabinetFineDetail;return;}
  for(let p=o;p&&p!==cabinet;p=p.parent){
   if(optionalPart.test(originalName(p))){o.userData.cabinetFineDetail=true;break;}
  }
 });
}
export function createCabinetLods(cabinet,mode='dynamic'){
 if(!['dynamic','reduced','full'].includes(mode))throw Error('Unknown cabinet LOD policy');
 const fine=[];let full=0,reduced=0;
 cabinet.traverse(o=>{
  if(!o.isMesh)return;
  for(let p=o;p;p=p.parent)if(!p.visible)return;
  const triangles=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
  full+=triangles;
  if(o.userData.cabinetFineDetail===true)fine.push(o);else reduced+=triangles;
 });
 let level=0,pending=null,since=0,initialized=false;
 function apply(target){for(const mesh of fine)mesh.visible=target===0;level=target;pending=null;}
 return {
  update(distance,engaged,forced,now=performance.now()){
   const explicit=forced===0||forced===1;
   const target=explicit?(engaged?0:forced):mode==='reduced'?1:mode==='full'?0:selectCabinetLod(distance,level,engaged);
   if(!explicit&&mode!=='dynamic'){if(!initialized||target!==level){initialized=true;apply(target);}return;}
   if(!initialized||engaged||explicit){initialized=true;apply(target);return;}
   if(target===level){pending=null;return;}
   if(pending!==target){pending=target;since=now;return;}
   if(now-since>=cabinetLodDwellMs)apply(target);
  },
  level:()=>level,
  triangles:()=>[full,reduced]
 };
}
