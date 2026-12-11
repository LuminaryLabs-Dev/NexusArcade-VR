// Direction-space procedural caches. Cube face order: +X, -X, +Y, -Y, +Z, -Z.
// No latitude/longitude projection, image fetch, or per-frame regeneration.
function faceVector(face,u,v){switch(face){case 0:return [1,-v,-u];case 1:return [-1,-v,u];case 2:return [u,1,v];case 3:return [u,-1,-v];case 4:return [u,-v,1];case 5:return [-u,-v,-1];default:throw Error('Invalid cube face');}}

function faceDirection(face,u,v){const a=faceVector(face,u,v),l=Math.hypot(...a);return a.map(x=>x/l);}

function projectFace(face,x,y,z){switch(face){case 0:return [x,-z,-y];case 1:return [-x,z,-y];case 2:return [y,x,z];case 3:return [-y,x,-z];case 4:return [z,x,-y];case 5:return [-z,-x,-y];default:throw Error('Invalid cube face');}}

function random32(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}

function lattice(x,y,z){let h=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return ((h^(h>>>16))>>>0)/4294967295;}

function noise3(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const mix=(a,b,t)=>a+(b-a)*t;return mix(mix(mix(lattice(i,j,k),lattice(i+1,j,k),u),mix(lattice(i,j+1,k),lattice(i+1,j+1,k),u),v),mix(mix(lattice(i,j,k+1),lattice(i+1,j,k+1),u),mix(lattice(i,j+1,k+1),lattice(i+1,j+1,k+1),u),v),w);}

function makeStarCatalog(count=12000,seed=0x4d04cafe){const rnd=random32(seed),stars=[];for(let i=0;i<count;i++){const y=2*rnd()-1,a=2*Math.PI*rnd(),r=Math.sqrt(Math.max(0,1-y*y)),m=rnd(),t=rnd();stars.push({x:r*Math.cos(a),y,z:r*Math.sin(a),radius:.0012+.0018*m*m,brightness:.12+.88*m*m*m,color:[.78+.22*t,.85+.15*(1-Math.abs(t-.5)*2),1-.26*t]});}return stars;}

function rgbaFaces(size){return Array.from({length:6},()=>{const d=new Uint8ClampedArray(size*size*4);for(let i=3;i<d.length;i+=4)d[i]=255;return d;});}

function rasterStars(size,stars){const faces=rgbaFaces(size);for(const s of stars){for(let f=0;f<6;f++){const [m,a,b]=projectFace(f,s.x,s.y,s.z);if(m<.55)continue;const u=a/m,v=b/m;const spread=s.radius*3.2; // conservative bound for gnomonic projection, including cube seams
 if(Math.abs(u)>1+spread||Math.abs(v)>1+spread)continue;
 const cx=(u+1)*size*.5-.5,cy=(v+1)*size*.5-.5,extent=Math.ceil(spread*size*.5)+1;
 for(let j=Math.max(0,Math.floor(cy)-extent);j<=Math.min(size-1,Math.ceil(cy)+extent);j++)for(let i=Math.max(0,Math.floor(cx)-extent);i<=Math.min(size-1,Math.ceil(cx)+extent);i++){
  const d=faceDirection(f,2*(i+.5)/size-1,2*(j+.5)/size-1);const dx=d[0]-s.x,dy=d[1]-s.y,dz=d[2]-s.z;const q=(dx*dx+dy*dy+dz*dz)/(s.radius*s.radius);if(q>4)continue;const intensity=255*s.brightness*Math.exp(-q*2);const p=4*(j*size+i);
  for(let c=0;c<3;c++)faces[f][p+c]=Math.min(255,faces[f][p+c]+intensity*s.color[c]);
 }
}}return faces;}

function rasterNoise(size){const faces=rgbaFaces(size);for(let f=0;f<6;f++)for(let j=0;j<size;j++)for(let i=0;i<size;i++){const [x,y,z]=faceDirection(f,2*(i+.5)/size-1,2*(j+.5)/size-1);const n=.60*noise3(x*8+17,y*8+31,z*8+13)+.27*noise3(x*19-7,y*19+4,z*19+21)+.13*noise3(x*43+11,y*43-15,z*43+8);const broad=noise3(x*4+53,y*4-19,z*4+29),fine=noise3(x*21-8,y*21+7,z*21+5);const band=Math.exp(-Math.pow((x*.54+y*.79+z*.29)/.16,2));const p=4*(j*size+i);faces[f][p]=255*n;faces[f][p+1]=255*band*(.28+.72*broad)*(.6+.4*fine);faces[f][p+2]=255*broad;}return faces;}

export {faceDirection,projectFace,makeStarCatalog,rasterStars,rasterNoise};
export const STAR_FACE_SIZE=1024, NOISE_FACE_SIZE=128;
// Runtime can discard the raw arrays after creating the cube textures.
export function createSkyData(starFaceSize=STAR_FACE_SIZE,noiseFaceSize=NOISE_FACE_SIZE){
 if(![512,1024].includes(starFaceSize)||noiseFaceSize!==NOISE_FACE_SIZE)throw new RangeError('Unsupported sky cache dimensions');
 return Object.freeze({stars:rasterStars(starFaceSize,makeStarCatalog()),noise:rasterNoise(noiseFaceSize)});
}
let cache;
export function getSkyData(){return cache??=createSkyData();}
