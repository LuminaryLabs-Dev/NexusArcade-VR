import {mkdir,readFile,writeFile,copyFile,symlink,mkdtemp,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {engineRef,showroomHash,validateBindings} from '../Project/Scenes/scene-contract.mjs';
import {readShowroomData,readShowroomAsset,sha} from './showroom-source.mjs';
import {buildWebShowroom} from './build-web-showroom.mjs';
import {writeRoofKit} from './export-roof-kit.mjs';
const json=async p=>JSON.parse(await readFile(p,'utf8'));
function run(file,args,cwd){return execFileSync(file,args,{cwd,encoding:'utf8',timeout:300000,maxBuffer:20*1024*1024,stdio:['ignore','pipe','pipe']})}
export async function buildShowroom(dist=resolve('dist'),{packageOnly=false}={}){
 await writeRoofKit(dist);
 const {packed,source}=readShowroomAsset();
 const {layout,bindings}=readShowroomData();
 if(!packageOnly)validateBindings(layout,bindings,await json(join(dist,'catalog.json')));
 const temp=await mkdtemp(join(tmpdir(),'nexusarcade-r06-'));try{
  const lock=await json('Project/Composition/source-lock.json');const kitsRef=lock.kits.ref;if(!/^[a-f0-9]{40}$/.test(kitsRef))throw Error('Invalid Kits ref');const kits=join(temp,'NexusEngine-Kits');await mkdir(kits);run('git',['init','-q'],kits);run('git',['remote','add','origin','https://github.com/LuminaryLabs-Dev/NexusEngine-Kits.git'],kits);run('git',['fetch','--depth=1','--no-tags','origin',kitsRef],kits);run('git',['checkout','--detach','FETCH_HEAD'],kits);if(run('git',['rev-parse','HEAD'],kits).trim()!==kitsRef)throw Error('Kits source mismatch');
  const engine=join(temp,'NexusEngine');await mkdir(engine);run('git',['init','-q'],engine);run('git',['remote','add','origin','https://github.com/LuminaryLabs-Dev/NexusEngine.git'],engine);run('git',['fetch','--depth=1','--no-tags','origin',engineRef],engine);run('git',['checkout','--detach','FETCH_HEAD'],engine);if(run('git',['rev-parse','HEAD'],engine).trim()!==engineRef)throw Error('NexusEngine source ref mismatch');
  const metadata=await json(join(engine,'package.json'));if(metadata.name!=='nexusengine'||metadata.version!=='0.0.4'||metadata.devDependencies?.three!=='0.186.1')throw Error('Unexpected engine package');
  await writeFile(join(temp,'package.json'),JSON.stringify({name:'nexusarcade-r05-build',private:true,type:'module',dependencies:{three:'0.186.1',esbuild:'0.25.12',peerjs:'1.5.5',meshoptimizer:'0.25.0'}}));
  run('npm',['install','--ignore-scripts','--no-audit','--no-fund','--package-lock=false'],temp);await symlink(engine,join(temp,'node_modules','nexusengine'),'dir');await mkdir(join(temp,'node_modules','@luminarylabs'),{recursive:true});await symlink(join(kits,'extensions','shared-multiplayer'),join(temp,'node_modules','@luminarylabs','nexus-shared-multiplayer'),'dir');
  const config=await json('Project/Multiplayer/room-config.json');const buildId=run('git',['rev-parse','HEAD'],process.cwd()).trim();const endpoint=process.env.NEXUS_ROOM_ENDPOINT??config.endpoint;await writeFile(join(dist,'multiplayer-config.json'),JSON.stringify({...config,buildId,endpoint: endpoint||null,enabled:true}));
  if(!packageOnly){const testRoot=join(temp,'tests');await mkdir(testRoot);for(const f of ['shared.test.mjs','peer-room.test.mjs'])await copyFile(join('Tests/Multiplayer',f),join(testRoot,f));await copyFile('Kits/Multiplayer/arcade-profile.mjs',join(testRoot,'arcade-profile.mjs'));console.log(run(process.execPath,['--test','tests/shared.test.mjs','tests/peer-room.test.mjs'],temp));}
  const esbuild=await import(pathToFileURL(join(temp,'node_modules','esbuild','lib','main.js')).href);const build=esbuild.build??esbuild.default.build;
  await mkdir(join(dist,'assets'),{recursive:true});await copyFile('Assets/Brand/luminary-bulb.png',join(dist,'assets','luminary-bulb.png'));await copyFile('cabinet-console.mjs',join(dist,'cabinet-console.mjs'));await writeFile(join(dist,'assets','showroom-LOD1.glb.gz'),packed);
  for(const file of ['Nexus-Arcade-Hold.mp4','nexus-title.png']) await copyFile(join('Assets','Brand',file),join(dist,'assets',file));
  const {MeshoptSimplifier}=await import(pathToFileURL(join(temp,'node_modules','meshoptimizer','meshopt_simplifier.module.js')).href);await MeshoptSimplifier.ready;
  const web=buildWebShowroom(source,MeshoptSimplifier);await writeFile(join(dist,'assets','showroom-web.glb.gz'),web.packed);await writeFile(join(dist,'showroom-web-model.json'),JSON.stringify(web.manifest,null,2)+'\n');
  console.log('WEB CABINET ASSET',JSON.stringify({before:web.manifest.before,after:web.manifest.after,changed:web.manifest.changed,geometric:web.manifest.geometric,glass:web.manifest.glass,bytes:web.manifest.compressedBytes}));
  const environmentHashes=await json('Assets/ProductionSource/M03/asset-hashes.json');
  const environmentDir=join(dist,'assets','m03');await mkdir(environmentDir,{recursive:true});
  for(const file of ['botanical-0.glb.gz','botanical-1.glb.gz','botanical-2.glb.gz','botanical-3.glb.gz','bench.glb.gz']){const bytes=await readFile(join('Assets','Environment','M03',file)),expected=environmentHashes[file];if(!expected||bytes.length!==expected.bytes||sha(bytes)!==expected.sha256)throw Error('M03 asset integrity: '+file);await writeFile(join(environmentDir,file),bytes);}
  const m04Manifest=await json('Assets/ProductionSource/M04/asset-manifest.json');const m04Dir=join(dist,'assets','m04');await mkdir(m04Dir,{recursive:true});for(const [file,expected] of Object.entries(m04Manifest.files)){if(!['elevator.glb.gz','skyline.glb.gz','night-sky.webp'].includes(file))throw Error('Unexpected M04 asset '+file);const bytes=await readFile(join('Assets','Environment','M04',file));if(bytes.length!==expected.bytes||sha(bytes)!==expected.sha256)throw Error('M04 asset integrity '+file);await writeFile(join(m04Dir,file),bytes);}
  await writeFile(join(dist,'showroom-layout.json'),JSON.stringify(layout));await writeFile(join(dist,'showroom-bindings.json'),JSON.stringify(bindings));await copyFile('showroom.html',join(dist,'showroom.html'));await copyFile('cabinet.html',join(dist,'cabinet.html'));
  const result=await build({entryPoints:[resolve('Providers/Browser/showroom.mjs')],outfile:join(dist,'showroom.js'),bundle:true,format:'esm',platform:'browser',target:['es2022'],minify:true,legalComments:'eof',loader:{'.glsl':'text'},nodePaths:[join(temp,'node_modules')],metafile:true,logLevel:'warning'});
  const inputs=Object.keys(result.metafile.inputs);
  if(!packageOnly){await mkdir(resolve('.validation'),{recursive:true});await build({entryPoints:[resolve('Tests/Multiplayer/network-proof-entry.mjs')],outfile:resolve('.validation/network-proof.js'),bundle:true,format:'esm',platform:'browser',target:['es2022'],nodePaths:[join(temp,'node_modules')],logLevel:'warning'});
  const relative=inputs.map(x=>x.replaceAll('\\','/'));for(const p of ['src/engine.js','scene-kit/index.js','asset-kit/index.js','action-locomotion-kit/index.js','focus-kit.mjs','extensions/shared-multiplayer/index.js','extensions/shared-multiplayer/peer-room.mjs','core-domains/network/index.js'])if(!relative.some(x=>x.endsWith(p)))throw Error('Missing engine/application code in bundle: '+p);}
  const bytes=await readFile(join(dist,'showroom.js'));
  // The generated root must request the exact new bundle after each deployment.
  const html=await readFile('index.html','utf8'),entry='src="./showroom.js"';
  if(html.split(entry).length!==2)throw Error('Expected one showroom script entry');
  await writeFile(join(dist,'index.html'),html.replace(entry,'src="./showroom.js?v='+sha(bytes).slice(0,16)+'"'));
  await writeFile(join(dist,'showroom-build.json'),JSON.stringify({schemaVersion:1,engineRef,kitsRef,buildId,peerjsVersion:'1.5.5',engineVersion:metadata.version,renderer:'three@0.186.1',bundler:'esbuild@0.25.12',assetSha256:showroomHash,assetBytes:source.length,webAssetSha256:web.manifest.sha256,webAssetBytes:web.manifest.bytes,bundleSha256:sha(bytes),bundleBytes:bytes.length,cabinets:15,scope:'actual pinned source bundle; headset and native OpenXR not qualified'},null,2)+'\n');
  console.log('R07 showroom built with actual NexusEngine',engineRef,'bundle bytes',bytes.length,'source modules',inputs.length);
 }catch(e){if(e.stderr)console.error(String(e.stderr).slice(-12000));throw e}finally{await rm(temp,{recursive:true,force:true})}
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1]??'')).href)await buildShowroom();
