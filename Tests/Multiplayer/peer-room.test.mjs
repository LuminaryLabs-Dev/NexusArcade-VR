import test from 'node:test';import assert from 'node:assert/strict';import {EventEmitter} from 'node:events';
import {createPeerRoomGateway} from '@luminarylabs/nexus-shared-multiplayer/peer-room';
import {createSharedClient} from '@luminarylabs/nexus-shared-multiplayer/client';
import {prefabs,sceneObjects,authorizeAcquire,authorizePatch,authorizeSpawn,anchors} from './arcade-profile.mjs';
function network(){const peers=new Map();class Link extends EventEmitter{constructor(peer,label){super();this.peer=peer;this.label=label;this.open=false;}send(data){if(!this.open)throw Error('closed');const payload=structuredClone(data);queueMicrotask(()=>{if(this.other.open)this.other.emit('data',payload)});}close(){if(this.open){this.open=false;this.emit('close');}if(this.other?.open){this.other.open=false;this.other.emit('close');}}}class Peer extends EventEmitter{constructor(id){super();this.id=id;this.open=false;this.links=[];queueMicrotask(()=>{if(this.destroyed)return;if(peers.has(id)){this.emit('error',Object.assign(Error('ID occupied'),{type:'unavailable-id'}));return;}peers.set(id,this);this.open=true;this.emit('open',id);});}connect(id,opts){const a=new Link(id,opts.label),b=new Link(this.id,opts.label);a.other=b;b.other=a;this.links.push(a);queueMicrotask(()=>{const target=peers.get(id);if(!target){a.emit('error',Error('unavailable'));return;}target.links.push(b);a.open=b.open=true;target.emit('connection',b);if(a.open){a.emit('open');b.emit('open');}});return a;}destroy(){if(this.destroyed)return;this.destroyed=true;if(peers.get(this.id)===this)peers.delete(this.id);this.links.forEach(l=>l.close());this.open=false;this.emit('close');}}return {Peer,peers};}
const configuration={applicationId:'arcade',buildId:'r02-test',sceneId:'showroom',sceneHash:'cad-hash',capacity:16};
const directoryOptions={prefabs,sceneObjects,authorizeAcquire,authorizePatch,authorizeSpawn};
function make(Peer,i,config=configuration){const peerId='guest-'+i;const gateway=createPeerRoomGateway({Peer,configuration:config,peerId,directoryOptions,timeoutMs:500});const client=createSharedClient({configuration:config,endpoint:'https://room.invalid/',peerId,fetcher:gateway.fetcher});return {gateway,client};}
async function cleanup(peers){await Promise.allSettled(peers.map(x=>x.client.leave()));peers.forEach(x=>x.gateway.close());}
test('17 simultaneous PeerJS gateway clients claim exactly two numbered rooms and one host per room',async()=>{const {Peer,peers}=network(),clients=Array.from({length:17},(_,i)=>make(Peer,i));try{await Promise.all(clients.map(x=>x.client.join()));const groups=clients.reduce((m,x)=>m.set(x.client.state().room.index,(m.get(x.client.state().room.index)??0)+1),new Map());assert.deepEqual([...groups].sort((a,b)=>a[0]-b[0]),[[1,16],[2,1]]);assert.equal(clients.filter(x=>x.gateway.state().host).length,2);assert.equal([...peers.keys()].filter(k=>k.startsWith('arcade-r02-test-')).length,2);const [a,b]=clients.filter(x=>x.client.state().room.index===1).map(x=>x.client);await Promise.all([a.refresh(),b.refresh()]);for(const c of [a,b])await c.command('object.spawn',{id:'avatar:'+c.playerId(),prefabId:'arcade-avatar',values:{position:anchors['NXA-000003']}});const outcomes=await Promise.allSettled([a.command('object.acquire',{objectId:'cabinet:NXA-000003'}),b.command('object.acquire',{objectId:'cabinet:NXA-000003'})]);assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);await Promise.all(clients.filter(x=>x.client.state().room.index===1).map(x=>x.client.refresh()));assert(clients.filter(x=>x.client.state().room.index===1).every(x=>x.client.state().room.count===16));}finally{await cleanup(clients);}});
test('peer coordinator loss fences existing client, does not silently create a replacement room',async()=>{const {Peer}=network(),a=make(Peer,1),b=make(Peer,2);try{await a.client.join();await b.client.join();assert(a.gateway.state().host);a.gateway.close();await assert.rejects(b.client.refresh(),/ROOM_COORDINATOR_LOST/);assert(b.gateway.state().failed);}finally{await cleanup([a,b]);}});
test('separate build IDs never share room membership',async()=>{const {Peer}=network(),a=make(Peer,1),b=make(Peer,2,{...configuration,buildId:'other-build'});try{await Promise.all([a.client.join(),b.client.join()]);assert.notEqual(a.client.state().room.id,b.client.state().room.id);assert.equal(a.client.state().room.count,1);assert.equal(b.client.state().room.count,1);}finally{await cleanup([a,b]);}});
test('unknown signaling failures fail closed rather than incrementing rooms',async()=>{class Peer extends EventEmitter{constructor(id){super();queueMicrotask(()=>this.emit('error',Object.assign(Error('network unavailable'),{type:'network'})));}destroy(){}}const a=make(Peer,1);try{await assert.rejects(a.client.join(),/network unavailable/);assert.equal(a.gateway.state().index,1);}finally{await cleanup([a]);}});

test('player profile and tracked poses replicate, change and leave with their owner', async () => {
 const {createArcadeMultiplayer}=await import('./arcade-profile.mjs');
 const {Peer}=network(), a=make(Peer,1), b=make(Peer,2);
 const player={displayName:'Sky',character:'Gummy',color:2};
 const adapter=createArcadeMultiplayer(a.client,{spawnPosition:[0,0,4],player});
 try{
  await adapter.start();await b.client.join();
  const read=async()=> (await b.client.refresh()).objects.find(o=>o.owner===a.client.playerId()&&o.prefabId==='arcade-avatar')?.values;
  const initial=await read();
  for(const [key,value] of Object.entries(player))assert.equal(initial[key],value);
  const next={character:'Orbit',color:1,displayName:'River',xr:true,playing:true,celebrating:true,headRotation:[0,1,0,0],leftHandPosition:[.4,1,3],rightHandPosition:[-.3,1,3]};
  await adapter.pose(next);
  const changed=await read();
  for(const [key,value] of Object.entries(next))assert.deepEqual(changed[key],value);
  await assert.rejects(adapter.pose({color:3}));
  await adapter.leave();assert.equal(await read(),undefined);
 }finally{await cleanup([b,a]);}
});
