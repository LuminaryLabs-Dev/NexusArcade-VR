// One local player owns a single panel. Never mutate the shared glTF material
// or the artwork also used by the library and the other cabinets.
export function createLiveMarquee({CanvasTexture,MeshBasicMaterial,SRGBColorSpace},makeCanvas=()=>document.createElement('canvas')){
  let mesh=null, original=null, title='', material=null, ctx;
  function restore(){
    if(mesh && mesh.material===material)mesh.material=original;
    mesh=null; original=null; title='';
  }
  function draw(label){
    if(!material){
      const canvas=makeCanvas();
      canvas.width=1024; canvas.height=180;
      ctx=canvas.getContext('2d',{alpha:false});
      const map=new CanvasTexture(canvas);
      map.colorSpace=SRGBColorSpace;
      map.flipY=false;
      material=new MeshBasicMaterial({map,toneMapped:false});
    }
    ctx.fillStyle='#07192a';ctx.fillRect(0,0,1024,180);
    ctx.strokeStyle='#35ecc4';ctx.lineWidth=5;ctx.strokeRect(6,6,1012,168);
    ctx.fillStyle='#35ecc4';
    for(const x of [32,820])ctx.fillRect(x,139,172,4);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 26px sans-serif';
    ctx.fillText('N E X U S   A R C A D E    /    N O W   P L A Y I N G',512,142,568);
    ctx.fillStyle='#f7fffe';ctx.font='900 94px sans-serif';
    const size=Math.min(94,Math.floor(94*942/Math.max(1,ctx.measureText(label).width)));
    ctx.font='900 '+Math.max(52,size)+'px sans-serif';
    ctx.fillText(label,512,74,942);
    material.map.needsUpdate=true;
  }
  function sync(panel,playingTitle){
    if(!panel||!playingTitle){if(mesh)restore();return}
    if(mesh===panel&&title===playingTitle)return;
    restore();
    draw(playingTitle);
    original=panel.material;mesh=panel;title=playingTitle;
    panel.material=material;
  }
  function dispose(){
    restore();
    material?.map.dispose();material?.dispose();
    material=null;ctx=null;
  }
  return {sync,restore,dispose,current:()=>title||null};
}
