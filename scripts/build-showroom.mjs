import {mkdir,readFile,writeFile,copyFile,symlink,mkdtemp,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {engineRef,showroomHash,showroomBytes,compressedHash,compressedBytes,validateBindings} from '../Project/Scenes/scene-contract.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const json=async p=>JSON.parse(await readFile(p,'utf8'));
function run(file,args,cwd){return execFileSync(file,args,{cwd,encoding:'utf8',timeout:300000,maxBuffer:20*1024*1024,stdio:['ignore','pipe','pipe']})}
export async function buildShowroom(dist=resolve('dist')){
 const packed=await readFile('Assets/Showroom/Exports/showroom-LOD1.glb.gz');if(packed.length!==compressedBytes||sha(packed)!==compressedHash)throw Error('Wrong compressed showroom bytes');const source=gunzipSync(packed);if(source.length!==showroomBytes||sha(source)!==showroomHash)throw Error('Wrong original GLB bytes');
 const layout=await json('Project/Scenes/showroom-layout.json'),bindings=await json('Project/Scenes/showroom-bindings.json'),catalog=await json(join(dist,'catalog.json'));validateBindings(layout,bindings,catalog);
 const temp=await mkdtemp(join(tmpdir(),'nexusarcade-r05-'));try{
  const engine=join(temp,'NexusEngine');await mkdir(engine);run('git',['init','-q'],engine);run('git',['remote','add','origin','https://github.com/LuminaryLabs-Dev/NexusEngine.git'],engine);run('git',['fetch','--depth=1','--no-tags','origin',engineRef],engine);run('git',['checkout','--detach','FETCH_HEAD'],engine);if(run('git',['rev-parse','HEAD'],engine).trim()!==engineRef)throw Error('NexusEngine source ref mismatch');
  const metadata=await json(join(engine,'package.json'));if(metadata.name!=='nexusengine'||metadata.version!=='0.0.4'||metadata.devDependencies?.three!=='0.186.1')throw Error('Unexpected engine package');
  await writeFile(join(temp,'package.json'),JSON.stringify({name:'nexusarcade-r05-build',private:true,type:'module',dependencies:{three:'0.186.1',esbuild:'0.25.12'}}));
  run('npm',['install','--ignore-scripts','--no-audit','--no-fund','--package-lock=false'],temp);await symlink(engine,join(temp,'node_modules','nexusengine'),'dir');
  const esbuild=await import(pathToFileURL(join(temp,'node_modules','esbuild','lib','main.js')).href);const build=esbuild.build??esbuild.default.build;
  await mkdir(join(dist,'assets'),{recursive:true});await writeFile(join(dist,'assets','showroom-LOD1.glb.gz'),packed);
  for(const file of ['showroom-layout.json','showroom-bindings.json'])await copyFile(join('Project/Scenes',file),join(dist,file));await copyFile('showroom.html',join(dist,'showroom.html'));await copyFile('cabinet.html',join(dist,'cabinet.html'));
  const result=await build({entryPoints:[resolve('Providers/Browser/showroom.mjs')],outfile:join(dist,'showroom.js'),bundle:true,format:'esm',platform:'browser',target:['es2022'],minify:true,legalComments:'eof',nodePaths:[join(temp,'node_modules')],metafile:true,logLevel:'warning'});
  const inputs=Object.keys(result.metafile.inputs),relative=inputs.map(x=>x.replaceAll('\\','/'));for(const p of ['src/engine.js','scene-kit/index.js','asset-kit/index.js','action-locomotion-kit/index.js','focus-kit.mjs'])if(!relative.some(x=>x.endsWith(p)))throw Error('Missing engine/application code in bundle: '+p);
  const bytes=await readFile(join(dist,'showroom.js'));await writeFile(join(dist,'showroom-build.json'),JSON.stringify({schemaVersion:1,engineRef,engineVersion:metadata.version,renderer:'three@0.186.1',bundler:'esbuild@0.25.12',assetSha256:showroomHash,assetBytes:source.length,bundleSha256:sha(bytes),bundleBytes:bytes.length,cabinets:15,scope:'actual pinned source bundle; headset and native OpenXR not qualified'},null,2)+'\n');
  console.log('R05 showroom built with actual NexusEngine',engineRef,'bundle bytes',bytes.length,'source modules',inputs.length);
 }catch(e){if(e.stderr)console.error(String(e.stderr).slice(-12000));throw e}finally{await rm(temp,{recursive:true,force:true})}
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1]??'')).href)await buildShowroom();
