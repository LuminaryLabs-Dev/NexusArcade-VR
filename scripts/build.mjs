import {buildShowroom} from './build-showroom.mjs';
import {mkdir,writeFile,copyFile,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
export const REGISTRY_REF='bf8b7efc5edd536c978cfabe7fb4150b334a5621';
const REPO='LuminaryLabs-Dev/NexusArcade-Games';
const allowed=new Set([REPO,'LuminaryLabs-Publish/TheLongHaul']);
export function safePath(p){return typeof p==='string'&&p.length>0&&p.length<400&&!p.includes('\\')&&!p.includes('%')&&!p.includes('?')&&!p.includes('#')&&p.split('/').every(s=>s.length&&s!=='.'&&s!=='..'&&!/[\x00-\x1f]/.test(s))}
export function verified(bytes,record){return bytes.length===record.bytes&&createHash('sha256').update(bytes).digest('hex')===record.sha256}
function raw(repo,ref,p){if(!allowed.has(repo)||!(/^[a-f0-9]{40}$/.test(ref))||!safePath(p))throw Error('Rejected source '+repo+'/'+p);return 'https://raw.githubusercontent.com/'+repo+'/'+ref+'/'+p.split('/').map(encodeURIComponent).join('/')}
async function get(url){let last;for(let i=0;i<3;i++){try{let r=await fetch(url,{signal:AbortSignal.timeout(30000),redirect:'error'});if(!r.ok)throw Error(r.status+' '+url);return Buffer.from(await r.arrayBuffer())}catch(e){last=e;await new Promise(r=>setTimeout(r,250*(i+1)))}}throw last}
const readJSON=async (repo,ref,path)=>JSON.parse((await get(raw(repo,ref,path))).toString('utf8'));
export async function build({packageOnly=false}={}){
 // Gate even package-only Pages deployments without changing the Actions workflow.
 execFileSync(process.execPath,['--test','Tests/m05-atmosphere-E.test.mjs','Tests/m05-urban-density.test.mjs','Tests/m05-facade-policy.test.mjs','Tests/m05-roof-kit.test.mjs','Tests/m05-hero-massing.test.mjs','Tests/m05-modern-city.test.mjs','Tests/skyline-layout.test.mjs','Tests/m05-grate.test.mjs','Tests/m05-visual-policy.test.mjs','Tests/web-cabinet-asset.test.mjs','Tests/web-triangle-budget.test.mjs','Tests/realtime-locomotion.test.mjs','Tests/cabinet-lod.test.mjs','Tests/m04-foliage-budget.test.mjs','Tests/m04-stability.test.mjs','Tests/m04-infinite-sky.test.mjs','Tests/m04-sky-cache.test.mjs','Tests/m04-policy.test.mjs','Tests/rooftop-release.test.mjs'],{stdio:'inherit',timeout:120000});
 const index=await readJSON(REPO,REGISTRY_REF,'registry/index.json');
 if(index.schemaVersion!==1||!Array.isArray(index.games)||!index.games.length||index.games.length>100)throw Error('Invalid registry');
 const dist=resolve('dist');await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});for(const f of ['package-player-35eca0668c42.mjs','package-player-ca0a5c2af82c.mjs','package-player.lock.json','index.html','arcade-host.mjs','live-library.mjs','native-session.mjs','switchyard-cover.mjs','game-worker.mjs','switchyard-controls.mjs'])await copyFile(f,resolve(dist,f));
 const games=[];let total=0;const ids=new Set();
 for(const g of index.games){
  if(!/^NXA-\d{6}$/.test(g.id)||ids.has(g.id)||g.manifestPath!=='registry/games/'+g.id+'.json')throw Error('Invalid registry entry '+g.id);ids.add(g.id);
  const m=await readJSON(REPO,REGISTRY_REF,g.manifestPath);
  if(m.schemaVersion!==1||m.id!==g.id||m.slug!==g.slug||m.version!==g.version||!safePath(m.entry)||!allowed.has(m.source?.repository)||!/^[a-f0-9]{40}$/.test(m.source?.ref)||!(m.source.basePath==='.'||safePath(m.source.basePath))||!Array.isArray(m.files)||!m.files.length)throw Error('Invalid manifest '+g.id);
  if(m.source.repository===REPO&&m.source.basePath!=='games/'+g.slug+'/build')throw Error('Unexpected source root');
  if(m.source.repository!==REPO&&(g.slug!=='the-long-haul'||m.source.basePath!=='.'))throw Error('Unexpected external source');
  const paths=new Set();for(const f of m.files){if(!safePath(f.path)||paths.has(f.path)||!Number.isSafeInteger(f.bytes)||f.bytes<0||f.bytes>25_000_000||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error('Invalid file '+g.id);paths.add(f.path);total+=f.bytes}if(!paths.has(m.entry)||total>150_000_000)throw Error('Invalid entry or size budget');
  // The fixed showroom bindings only need their original art. Players install from the live registry.
  const covers=m.files.filter(file=>/^cover\.(png|webp|jpe?g)$/.test(file.path));
  await Promise.all(covers.map(async f=>{const p=(m.source.basePath==='.'?'':m.source.basePath+'/')+f.path;const b=await get(raw(m.source.repository,m.source.ref,p));if(!verified(b,f))throw Error('Integrity failure '+g.id+'/'+f.path);const dest=resolve(dist,'games',g.id,f.path);await mkdir(dirname(dest),{recursive:true});await writeFile(dest,b)}));
  games.push({id:g.id,title:g.title,slug:g.slug,version:g.version,genre:g.genre??'Arcade',controls:g.controls,offlineReady:m.offlineReady,source:m.source,entry:m.entry});console.log('Verified',g.id,g.title,m.files.length,'files');
 }
 await writeFile(resolve(dist,'catalog.json'),JSON.stringify({schemaVersion:1,registryRef:REGISTRY_REF,games},null,2)+'\n');await writeFile(resolve(dist,'.nojekyll'),'');console.log('Prepared',games.length,'cabinet bindings; game downloads are on demand');await buildShowroom(dist,{packageOnly});
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1]??'')).href)await build({packageOnly:process.argv.includes('--package-only')});
