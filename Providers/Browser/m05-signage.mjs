import * as T from 'three';
import {genreSign,signPlacement} from '../../Project/Scenes/m05-visual-policy.mjs';
export function createGenreSignage(parent,cabinets,dynamic){
 const group=new T.Group();group.name='M05 Neon Genre Beacons';group.userData.triangleCategory='signage';parent.add(group);
 const cellW=384,cellH=192,cols=4,rows=Math.ceil(cabinets.length/cols),canvas=document.createElement('canvas');canvas.width=cellW*cols;canvas.height=cellH*rows;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Sign atlas canvas unavailable');
 const pos=[],uv=[],ix=[],backings=new T.InstancedMesh(new T.BoxGeometry(1.055,.55,.06),new T.MeshStandardMaterial({color:0x101c26,metalness:.42,roughness:.45}),cabinets.length),posts=new T.InstancedMesh(new T.BoxGeometry(.065,.45,.065),new T.MeshStandardMaterial({color:0x526675,metalness:.6,roughness:.38}),cabinets.length);
 const cursor=new T.Object3D(),records=[];
 for(let i=0;i<cabinets.length;i++){
  const c=cabinets[i],s=genreSign(c),p=signPlacement(c),col=i%cols,row=Math.floor(i/cols),x=col*cellW,y=row*cellH;
  records.push({...s,position:[p.x,p.y,p.z]});
  ctx.save();ctx.translate(x,y);ctx.fillStyle='#08121d';ctx.fillRect(0,0,cellW,cellH);
  const grad=ctx.createLinearGradient(0,0,cellW,cellH);grad.addColorStop(0,'#162838');grad.addColorStop(1,'#08121d');ctx.fillStyle=grad;ctx.fillRect(5,5,cellW-10,cellH-10);
  ctx.lineWidth=3;ctx.strokeStyle=s.color;ctx.shadowColor=s.color;ctx.shadowBlur=10;ctx.strokeRect(9,9,cellW-18,cellH-18);ctx.shadowBlur=0;
  ctx.fillStyle=s.color;ctx.fillRect(18,19,6,154);ctx.fillRect(cellW-24,19,6,154);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 15px system-ui,sans-serif';ctx.fillStyle='#b8ceda';ctx.fillText('NEXUS / ARCADE',cellW/2,32);
  let font=45;do{ctx.font='900 '+font+'px system-ui,sans-serif';if(ctx.measureText(s.genre).width<=cellW-54)break;font-=2;}while(font>22);
  ctx.fillStyle=s.color;ctx.shadowColor=s.color;ctx.shadowBlur=12;ctx.fillText(s.genre,cellW/2,82);ctx.shadowBlur=0;
  ctx.font='650 18px system-ui,sans-serif';ctx.fillStyle='#e6f1f7';ctx.fillText(String(s.title).toUpperCase(),cellW/2,122,cellW-60);
  ctx.strokeStyle=s.color;ctx.lineWidth=4;ctx.lineCap='round';for(const dx of [-18,0,18]){ctx.beginPath();ctx.moveTo(cellW/2+dx-6,150);ctx.lineTo(cellW/2+dx,157);ctx.lineTo(cellW/2+dx+6,150);ctx.stroke();}
  ctx.restore();
  const sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),w=1.02,h=.515;
  for(const side of [1,-1]){
   const b=pos.length/3,quad=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],u0=(x+4)/canvas.width,u1=(x+cellW-4)/canvas.width,v0=1-(y+cellH-4)/canvas.height,v1=1-(y+4)/canvas.height;
   for(const [lx,ly] of quad){const xx=lx*side,zz=.033*side;pos.push(p.x+xx*cy+zz*sy,p.y+ly,p.z-xx*sy+zz*cy);}
   uv.push(u0,v0,u1,v0,u1,v1,u0,v1);ix.push(b,b+1,b+2,b,b+2,b+3);
  }
  cursor.position.set(p.x,p.y,p.z);cursor.rotation.set(0,p.yaw,0);cursor.updateMatrix();backings.setMatrixAt(i,cursor.matrix);
  cursor.position.y=p.y-.49;cursor.updateMatrix();posts.setMatrixAt(i,cursor.matrix);
 }
 backings.name='M05 sign backplates';posts.name='M05 sign mounts';for(const m of [backings,posts]){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();group.add(m);dynamic.add(m);}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=false;
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(ix);geometry.computeBoundingSphere();
 const material=new T.ShaderMaterial({uniforms:{atlas:{value:map},uClock:{value:0},uGSignGain:{value:1}},toneMapped:false,side:T.FrontSide,
 vertexShader:'varying vec2 vSignUV;varying vec3 vSignPos;void main(){vSignUV=uv;vSignPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform sampler2D atlas;uniform float uClock,uGSignGain;varying vec2 vSignUV;varying vec3 vSignPos;void main(){vec3 c=texture2D(atlas,vSignUV).rgb;float pulse=.93+.07*sin(uClock*.95+floor(vSignPos.x*1.3)+floor(vSignPos.z*.7));float line=exp(-abs(fract(vSignUV.y*4.)-fract(uClock*.09+vSignPos.x*.02))*35.);gl_FragColor=vec4(c*(pulse+.10*line)*uGSignGain,1.);\n#include <colorspace_fragment>\n}'});
 const faces=new T.Mesh(geometry,material);faces.name='M05 shared double-face neon atlas';group.add(faces);dynamic.add(faces);
 return {update(t,gain=1){material.uniforms.uClock.value=t;material.uniforms.uGSignGain.value=gain;},evidence(){return {count:records.length,records,triangles:cabinets.length*28,atlas:[canvas.width,canvas.height],draws:3};},dispose(){geometry.dispose();material.dispose();map.dispose();for(const m of [backings,posts]){m.dispose();m.geometry.dispose();m.material.dispose();}}};
}
