import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const runtime=read('Providers/Browser/m04-runtime.mjs'),art=read('Providers/Browser/rooftop-art.mjs'),build=read('scripts/build-showroom.mjs');
test('M04 uses one clip-space triangle and exits before legacy dome construction',()=>{
 const start=art.indexOf('function sky(g,m04,dynamic){'),end=art.indexOf('function planters',start),sky=art.slice(start,end);
 assert(start>=0&&end>start);
 assert.match(sky,/\[-1,-1,0,3,-1,0,-1,3,0\]/);
 assert.match(sky,/screen\.frustumCulled=false;screen\.renderOrder=-10000/);
 assert.match(sky,/g\.add\(screen\);dynamic\.add\(screen\);return m;/);
 assert(sky.indexOf('return m;')<sky.indexOf('new T.SphereGeometry'));
 assert.match(art,/sky\(g,m04,dynamic\)/);
});
test('infinite rays are translation-independent and use the current eye projection',()=>{
 const vertex=runtime.match(/vertexShader:`([\s\S]*?)`,fragmentShader:/)?.[1];
 assert(vertex);
 assert.match(vertex,/\(position\.x\+projectionMatrix\[2\]\[0\]\)\/projectionMatrix\[0\]\[0\]/);
 assert.match(vertex,/\(position\.y\+projectionMatrix\[2\]\[1\]\)\/projectionMatrix\[1\]\[1\]/);
 for(let column=0;column<3;column++)assert(vertex.includes('dot(viewMatrix['+column+'].xyz,viewRay)'));
 assert(!/inverse\(|transpose\(/.test(vertex),'Avoid driver-sensitive matrix builtins');
 assert.match(vertex,/gl_Position=vec4\(position\.xy,1\.,1\.\)/);
 assert.match(vertex,/projectionMatrix\[3\]\[3\]<0\.5/);
 assert(!/modelMatrix|modelViewMatrix|cameraPosition|\buv\b/.test(vertex));
 assert.match(runtime,/side:T\.FrontSide,depthTest:true,depthWrite:false,depthFunc:T\.LessEqualDepth/);
});
test('the deployed root versions its bundle by content hash',()=>{
 assert.match(build,/html\.split\(entry\)\.length!==2/);
 assert.match(build,/html\.replace\(entry,'src="\.\/showroom\.js\?v='\+sha\(bytes\)\.slice\(0,16\)/);
});
